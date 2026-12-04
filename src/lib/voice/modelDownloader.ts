import {
  WHISPER_MODELS,
  type WhisperModel,
  preloadWhisperModel,
  isWhisperModelCached,
  getWhisperModelCacheSize,
  deleteWhisperModelCache,
} from './voiceTranscription';

const MODEL_CACHE_KEY = 'nova_whisper_model_';
const MODEL_VERSION_KEY = 'nova_whisper_version';

export interface ModelDownloadProgress {
  modelName: string;
  loaded: number;
  total: number;
  percentage: number;
  status: 'downloading' | 'verifying' | 'complete' | 'error';
  error?: string;
}

export async function isModelCached(modelName: string): Promise<boolean> {
  return isWhisperModelCached(modelName);
}

export async function getCachedModelSize(modelName: string): Promise<number> {
  return getWhisperModelCacheSize(modelName);
}

export async function downloadModel(
  modelName: string,
  onProgress?: (progress: ModelDownloadProgress) => void,
): Promise<void> {
  const model = WHISPER_MODELS.find((m) => m.name === modelName);
  if (!model) throw new Error(`Unknown model: ${modelName}`);

  onProgress?.({
    modelName,
    loaded: 0,
    total: 0,
    percentage: 0,
    status: 'downloading',
  });

  try {
    // Transformers.js fetches the model's config, tokenizer and quantized ONNX
    // weights from the Hub into Cache Storage. Subsequent loads are local.
    await preloadWhisperModel(modelName, (progress) => {
      onProgress?.({
        modelName,
        loaded: progress.loaded,
        total: progress.total,
        percentage: progress.percentage,
        status: progress.percentage >= 100 ? 'verifying' : 'downloading',
      });
    });

    localStorage.setItem(`${MODEL_CACHE_KEY}${modelName}`, '1');
    localStorage.setItem(`${MODEL_VERSION_KEY}${modelName}`, Date.now().toString());

    onProgress?.({
      modelName,
      loaded: 0,
      total: await getCachedModelSize(modelName),
      percentage: 100,
      status: 'complete',
    });
  } catch (error) {
    onProgress?.({
      modelName,
      loaded: 0,
      total: 0,
      percentage: 0,
      status: 'error',
      error: error instanceof Error ? error.message : 'Download failed',
    });
    throw error;
  }
}

export async function deleteModel(modelName: string): Promise<void> {
  try {
    await deleteWhisperModelCache(modelName);
    localStorage.removeItem(`${MODEL_VERSION_KEY}${modelName}`);
    localStorage.removeItem(`${MODEL_CACHE_KEY}${modelName}`);
  } catch {
    /* ignore */
  }
}

export async function getModelStatus(modelName: string): Promise<{
  isDownloaded: boolean;
  size: number;
  version?: string;
}> {
  const isDownloaded = await isModelCached(modelName);
  const size = isDownloaded ? await getCachedModelSize(modelName) : 0;
  const version = localStorage.getItem(`${MODEL_VERSION_KEY}${modelName}`);
  return { isDownloaded, size, version: version || undefined };
}

export async function getAllModelsStatus(): Promise<Map<string, { isDownloaded: boolean; size: number }>> {
  const statusMap = new Map<string, { isDownloaded: boolean; size: number }>();
  for (const model of WHISPER_MODELS) {
    const { isDownloaded, size } = await getModelStatus(model.name);
    statusMap.set(model.name, { isDownloaded, size });
  }
  return statusMap;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function getModelByName(name: string): WhisperModel | undefined {
  return WHISPER_MODELS.find((m) => m.name === name);
}
