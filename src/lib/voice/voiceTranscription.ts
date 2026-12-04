export interface TranscriptionResult {
  text: string;
  language?: string;
  duration: number;
  segments?: TranscriptionSegment[];
}

export interface TranscriptionSegment {
  start: number;
  end: number;
  text: string;
}

export interface WhisperModel {
  name: string;
  size: string;
  /** Hugging Face model id; weights are downloaded once and cached locally. */
  url: string;
  languages: string[];
}

export const WHISPER_MODELS: WhisperModel[] = [
  {
    name: 'tiny',
    size: '~40 MB',
    url: 'Xenova/whisper-tiny',
    languages: ['en', 'ru', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko'],
  },
  {
    name: 'base',
    size: '~80 MB',
    url: 'Xenova/whisper-base',
    languages: ['en', 'ru', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko'],
  },
  {
    name: 'small',
    size: '~250 MB',
    url: 'Xenova/whisper-small',
    languages: ['en', 'ru', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko'],
  },
];

export interface WhisperModelProgress {
  loaded: number;
  total: number;
  percentage: number;
}

/** Cache Storage bucket Transformers.js uses for downloaded model files. */
export const WHISPER_CACHE_NAME = 'transformers-cache';

const TARGET_SAMPLE_RATE = 16000;

type ProgressInfo = {
  status: string;
  loaded?: number;
  total?: number;
  progress?: number;
};

type AsrPipeline = (
  audio: Float32Array,
  options?: Record<string, unknown>,
) => Promise<{ text?: string } | Array<{ text?: string }>>;

export function getWhisperModelId(modelName: string): string {
  const model = WHISPER_MODELS.find((m) => m.name === modelName);
  if (!model) throw new Error(`Unknown Whisper model: ${modelName}`);
  return model.url;
}

function modelRequestMatches(url: string, modelId: string): boolean {
  return url.includes(`/${modelId}/`);
}

/**
 * True once the model's ONNX weights are in Cache Storage. The config and
 * tokenizer files are tiny, so requiring an `.onnx` entry avoids reporting a
 * half-downloaded model as ready.
 */
export async function isWhisperModelCached(modelName: string): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  try {
    const modelId = getWhisperModelId(modelName);
    const cache = await caches.open(WHISPER_CACHE_NAME);
    const keys = await cache.keys();
    return keys.some((request) => modelRequestMatches(request.url, modelId) && request.url.endsWith('.onnx'));
  } catch {
    return false;
  }
}

export async function getWhisperModelCacheSize(modelName: string): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  try {
    const modelId = getWhisperModelId(modelName);
    const cache = await caches.open(WHISPER_CACHE_NAME);
    const requests = (await cache.keys()).filter((request) => modelRequestMatches(request.url, modelId));
    let size = 0;
    for (const request of requests) {
      const response = await cache.match(request);
      if (response) size += (await response.blob()).size;
    }
    return size;
  } catch {
    return 0;
  }
}

export async function deleteWhisperModelCache(modelName: string): Promise<void> {
  if (typeof caches === 'undefined') return;
  const modelId = getWhisperModelId(modelName);
  const cache = await caches.open(WHISPER_CACHE_NAME);
  const requests = (await cache.keys()).filter((request) => modelRequestMatches(request.url, modelId));
  await Promise.all(requests.map((request) => cache.delete(request)));
}

function resampleLinear(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  const ratio = fromRate / toRate;
  const length = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const position = i * ratio;
    const index = Math.floor(position);
    const next = Math.min(index + 1, input.length - 1);
    const fraction = position - index;
    output[i] = input[index] * (1 - fraction) + input[next] * fraction;
  }
  return output;
}

function toMonoPcm(buffer: AudioBuffer): Float32Array {
  const channels = buffer.numberOfChannels;
  const mono = new Float32Array(buffer.length);
  for (let channel = 0; channel < channels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) mono[i] += data[i] / channels;
  }
  return buffer.sampleRate === TARGET_SAMPLE_RATE
    ? mono
    : resampleLinear(mono, buffer.sampleRate, TARGET_SAMPLE_RATE);
}

async function decodeAudio(blob: Blob): Promise<Float32Array> {
  const AudioContextCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) throw new Error('Web Audio API is not available in this browser.');

  const bytes = await blob.arrayBuffer();
  // Request 16 kHz up front: decodeAudioData resamples to the context rate, so
  // the model receives the sample rate it expects.
  const context = new AudioContextCtor({ sampleRate: TARGET_SAMPLE_RATE });
  try {
    const audioBuffer = await context.decodeAudioData(bytes);
    return toMonoPcm(audioBuffer);
  } finally {
    void context.close?.();
  }
}

class WhisperTranscriber {
  private transcriber: AsrPipeline | null = null;
  private loadedModel: string | null = null;
  private pending: { name: string; promise: Promise<AsrPipeline> } | null = null;
  private modelName = 'tiny';

  private async load(
    modelName: string,
    onProgress?: (progress: WhisperModelProgress) => void,
  ): Promise<AsrPipeline> {
    // Loaded lazily so the ~1 MB runtime is only pulled in when transcription
    // is actually used (or preloaded), not on app boot.
    const { pipeline, env } = await import('@huggingface/transformers');

    // The app ships no model binaries. With local models enabled, every model
    // file would be requested from `/models/*`, where the dev server answers
    // index.html and WebAssembly.compile then fails on its HTML payload. Weights
    // come from the Hub and are kept in Cache Storage, so once downloaded
    // inference runs fully on-device.
    env.allowLocalModels = false;
    env.allowRemoteModels = true;
    env.useBrowserCache = true;

    const modelId = getWhisperModelId(modelName);
    let lastPercentage = 0;

    const asr = await pipeline('automatic-speech-recognition', modelId, {
      dtype: 'q8',
      progress_callback: (info: ProgressInfo) => {
        if (!onProgress) return;
        if (info.status === 'progress_total' && typeof info.progress === 'number') {
          const percentage = Math.max(0, Math.min(100, Math.round(info.progress)));
          lastPercentage = percentage;
          onProgress({ loaded: info.loaded ?? 0, total: info.total ?? 0, percentage });
          return;
        }
        if (info.status === 'progress' && info.total) {
          const percentage = Math.min(99, Math.round(((info.loaded ?? 0) / info.total) * 100));
          if (percentage > lastPercentage) {
            lastPercentage = percentage;
            onProgress({ loaded: info.loaded ?? 0, total: info.total, percentage });
          }
        }
      },
    });

    this.transcriber = asr as unknown as AsrPipeline;
    this.loadedModel = modelName;
    return this.transcriber;
  }

  private async getPipeline(
    modelName: string,
    onProgress?: (progress: WhisperModelProgress) => void,
  ): Promise<AsrPipeline> {
    this.modelName = modelName;
    if (this.transcriber && this.loadedModel === modelName) return this.transcriber;
    if (this.pending?.name === modelName) return this.pending.promise;

    const promise = this.load(modelName, onProgress);
    this.pending = { name: modelName, promise };
    try {
      return await promise;
    } finally {
      if (this.pending?.promise === promise) this.pending = null;
    }
  }

  async initialize(modelName: string = 'tiny'): Promise<void> {
    await this.getPipeline(modelName);
  }

  async transcribe(
    audioBlob: Blob,
    options: { language?: string; model?: string; onProgress?: (progress: WhisperModelProgress) => void } = {},
  ): Promise<TranscriptionResult> {
    const { language = 'auto', model = 'tiny', onProgress } = options;

    // Local inference only: if the model cannot run, the error reaches the UI.
    // Falling back to a cloud-backed Web Speech recognizer would silently send
    // the audio off-device, which this app must not do.
    const asr = await this.getPipeline(model, onProgress);
    const audio = await decodeAudio(audioBlob);
    if (audio.length === 0) throw new Error('Voice message is empty or cannot be decoded.');

    const output = await asr(audio, {
      language: language === 'auto' ? undefined : language,
      task: 'transcribe',
      chunk_length_s: 30,
      stride_length_s: 5,
    });

    const text = (Array.isArray(output) ? output[0]?.text : output.text) ?? '';

    return {
      text: text.trim(),
      language,
      duration: Math.round((audio.length / TARGET_SAMPLE_RATE) * 1000),
    };
  }

  isReady(): boolean {
    return this.transcriber !== null;
  }

  getModel(): string {
    return this.modelName;
  }

  /**
   * Download and initialize a model in the background without blocking.
   * Call this early (e.g., on app start) to warm up the model.
   */
  async preload(
    modelName: string = 'tiny',
    onProgress?: (progress: WhisperModelProgress) => void,
  ): Promise<void> {
    try {
      await this.getPipeline(modelName, onProgress);
    } catch {
      // Preload failure is non-fatal; the next transcribe retries and reports
      // the error to the UI.
    }
  }
}

export const whisperTranscriber = new WhisperTranscriber();

export async function transcribeVoiceMessage(
  audioBlob: Blob,
  options?: { language?: string; model?: string; onProgress?: (progress: WhisperModelProgress) => void },
): Promise<TranscriptionResult> {
  return whisperTranscriber.transcribe(audioBlob, options);
}

export function isTranscriptionAvailable(): boolean {
  return typeof WebAssembly !== 'undefined' && typeof fetch !== 'undefined';
}

/**
 * Preload the Whisper model in the background.
 * Call this early (e.g., on app start) to warm up the model.
 */
export async function preloadWhisperModel(
  modelName: string = 'tiny',
  onProgress?: (progress: WhisperModelProgress) => void,
): Promise<void> {
  return whisperTranscriber.preload(modelName, onProgress);
}
