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
  url: string;
  languages: string[];
}

export const WHISPER_MODELS: WhisperModel[] = [
  {
    name: 'tiny',
    size: '39 MB',
    url: '/models/whisper-tiny.wasm',
    languages: ['en', 'ru', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko'],
  },
  {
    name: 'base',
    size: '74 MB',
    url: '/models/whisper-base.wasm',
    languages: ['en', 'ru', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko'],
  },
  {
    name: 'small',
    size: '244 MB',
    url: '/models/whisper-small.wasm',
    languages: ['en', 'ru', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko'],
  },
];

class WhisperTranscriber {
  private module: WebAssembly.Module | null = null;
  private instance: WebAssembly.Instance | null = null;
  private memory: WebAssembly.Memory | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;
  private modelName = 'tiny';

  async initialize(modelName: string = 'tiny'): Promise<void> {
    if (this.isInitialized && this.modelName === modelName) return;
    if (this.initPromise) return this.initPromise;

    this.modelName = modelName;
    this.initPromise = this.loadModel(modelName);
    return this.initPromise;
  }

  private async loadModel(modelName: string): Promise<void> {
    try {
      const modelUrl = `/models/whisper-${modelName}.wasm`;
      const response = await fetch(modelUrl);
      if (!response.ok) {
        throw new Error(`Failed to load Whisper model: ${response.statusText}`);
      }
      const wasmBytes = await response.arrayBuffer();
      this.module = await WebAssembly.compile(wasmBytes);

      this.memory = new WebAssembly.Memory({ initial: 256, maximum: 1024 });

      const imports = {
        env: {
          memory: this.memory,
          abort: (_msg: number, _file: number, _line: number, _column: number) => {
            throw new Error('Whisper WASM abort');
          },
        },
      };

      this.instance = await WebAssembly.instantiate(this.module, imports);
      this.isInitialized = true;
    } catch (error) {
      console.warn('Whisper WASM not available, falling back to Web Speech API:', error);
      this.isInitialized = false;
      throw error;
    }
  }

  async transcribe(audioBlob: Blob, options: { language?: string; model?: string } = {}): Promise<TranscriptionResult> {
    const { language = 'auto', model = 'tiny' } = options;

    await this.initialize(model);

    if (!this.isInitialized || !this.instance) {
      return this.fallbackTranscribe(audioBlob, language);
    }

    try {
      const arrayBuffer = await audioBlob.arrayBuffer();
      const audioData = new Float32Array(arrayBuffer.byteLength / 4);
      new Uint8Array(audioData.buffer).set(new Uint8Array(arrayBuffer));

      const inputPtr = this.allocateAudio(audioData);
      const resultPtr = this.runTranscription(inputPtr, audioData.length, language);
      const result = this.readResult(resultPtr);
      this.freeMemory(inputPtr);
      this.freeMemory(resultPtr);

      return result;
    } catch (error) {
      console.warn('Whisper transcription failed, falling back:', error);
      return this.fallbackTranscribe(audioBlob, language);
    }
  }

  private allocateAudio(audioData: Float32Array): number {
    if (!this.memory || !this.instance) throw new Error('WASM not initialized');
    const malloc = this.instance.exports.malloc as (size: number) => number;
    const ptr = malloc(audioData.byteLength);
    const memoryView = new Uint8Array(this.memory.buffer);
    memoryView.set(new Uint8Array(audioData.buffer), ptr);
    return ptr;
  }

  private runTranscription(audioPtr: number, audioLen: number, language: string): number {
    if (!this.instance) throw new Error('WASM not initialized');
    const transcribe = this.instance.exports.transcribe as (audioPtr: number, audioLen: number, langPtr: number) => number;
    const malloc = this.instance.exports.malloc as (size: number) => number;
    const langPtr = malloc(language.length + 1);
    const memoryView = new Uint8Array(this.memory!.buffer);
    for (let i = 0; i < language.length; i++) {
      memoryView[langPtr + i] = language.charCodeAt(i);
    }
    memoryView[langPtr + language.length] = 0;
    return transcribe(audioPtr, audioLen, langPtr);
  }

  private readResult(resultPtr: number): TranscriptionResult {
    if (!this.memory) throw new Error('WASM not initialized');
    const memoryView = new Uint8Array(this.memory.buffer);
    let ptr = resultPtr;
    const textLen = new DataView(this.memory.buffer).getUint32(ptr, true);
    ptr += 4;
    const text = new TextDecoder().decode(memoryView.slice(ptr, ptr + textLen));
    ptr += textLen;
    const langLen = new DataView(this.memory.buffer).getUint32(ptr, true);
    ptr += 4;
    const language = new TextDecoder().decode(memoryView.slice(ptr, ptr + langLen));
    ptr += langLen;
    const duration = new DataView(this.memory.buffer).getFloat64(ptr, true);
    return { text, language, duration };
  }

  private freeMemory(ptr: number): void {
    if (!this.instance) return;
    const free = this.instance.exports.free as (ptr: number) => void;
    free(ptr);
  }

  private async fallbackTranscribe(audioBlob: Blob, language: string): Promise<TranscriptionResult> {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      return this.webSpeechTranscribe(audioBlob, language);
    }

    return {
      text: '[Transcription not available - please enable microphone permissions]',
      language,
      duration: 0,
    };
  }

  private webSpeechTranscribe(audioBlob: Blob, language: string): Promise<TranscriptionResult> {
    return new Promise((resolve) => {
      const SpeechRecognition = (window as unknown as { SpeechRecognition: typeof SpeechRecognition; webkitSpeechRecognition: typeof SpeechRecognition }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition: typeof SpeechRecognition }).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'auto' ? 'en-US' : language;
      recognition.continuous = false;
      recognition.interimResults = false;

      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);

      let finalTranscript = '';

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        finalTranscript = transcript;
      };

      recognition.onend = () => {
        URL.revokeObjectURL(audioUrl);
        resolve({
          text: finalTranscript || '[No speech detected]',
          language,
          duration: audio.duration * 1000,
        });
      };

      recognition.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        resolve({
          text: '[Transcription failed]',
          language,
          duration: 0,
        });
      };

      audio.onloadeddata = () => {
        recognition.start();
      };

      audio.play().catch(() => {
        recognition.start();
      });
    });
  }

  isReady(): boolean {
    return this.isInitialized;
  }

  getModel(): string {
    return this.modelName;
  }
}

export const whisperTranscriber = new WhisperTranscriber();

export async function transcribeVoiceMessage(
  audioBlob: Blob,
  options?: { language?: string; model?: string }
): Promise<TranscriptionResult> {
  return whisperTranscriber.transcribe(audioBlob, options);
}

export function isTranscriptionAvailable(): boolean {
  return whisperTranscriber.isReady() ||
    'webkitSpeechRecognition' in window ||
    'SpeechRecognition' in window;
}