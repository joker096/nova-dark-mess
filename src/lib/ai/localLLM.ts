export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  onToken?: (token: string) => void;
}

export interface LLMResponse {
  text: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface LLMModel {
  id: string;
  name: string;
  size: string;
  url: string;
  quantization: string;
  contextLength: number;
  capabilities: string[];
}

export const LOCAL_LLM_MODELS: LLMModel[] = [
  {
    id: 'llama-3.2-1b-q4',
    name: 'Llama 3.2 1B (Q4_K_M)',
    size: '800 MB',
    url: '/models/llama-3.2-1b-q4_k_m.wasm',
    quantization: 'Q4_K_M',
    contextLength: 8192,
    capabilities: ['chat', 'summarize', 'translate', 'code'],
  },
  {
    id: 'llama-3.2-3b-q4',
    name: 'Llama 3.2 3B (Q4_K_M)',
    size: '2 GB',
    url: '/models/llama-3.2-3b-q4_k_m.wasm',
    quantization: 'Q4_K_M',
    contextLength: 8192,
    capabilities: ['chat', 'summarize', 'translate', 'code', 'reasoning'],
  },
  {
    id: 'phi-3-mini-q4',
    name: 'Phi-3 Mini (Q4_K_M)',
    size: '2.3 GB',
    url: '/models/phi-3-mini-q4_k_m.wasm',
    quantization: 'Q4_K_M',
    contextLength: 4096,
    capabilities: ['chat', 'summarize', 'translate', 'code'],
  },
  {
    id: 'gemma-2-2b-q4',
    name: 'Gemma 2 2B (Q4_K_M)',
    size: '1.5 GB',
    url: '/models/gemma-2-2b-q4_k_m.wasm',
    quantization: 'Q4_K_M',
    contextLength: 8192,
    capabilities: ['chat', 'summarize', 'translate'],
  },
];

export interface LocalLLMConfig {
  modelId: string;
  backend: 'wasm' | 'ollama' | 'auto';
  ollamaUrl?: string;
  nThreads?: number;
  nGpuLayers?: number;
  contextSize?: number;
}

class LocalLLMService {
  private config: LocalLLMConfig | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;
  private wasmModule: WebAssembly.Module | null = null;
  private wasmInstance: WebAssembly.Instance | null = null;
  private memory: WebAssembly.Memory | null = null;
  private currentModel: LLMModel | null = null;

  async initialize(config: LocalLLMConfig): Promise<void> {
    if (this.isInitialized && this.config?.modelId === config.modelId) return;
    if (this.initPromise) return this.initPromise;

    this.config = config;
    this.currentModel = LOCAL_LLM_MODELS.find((m) => m.id === config.modelId) || null;

    if (config.backend === 'ollama' || (config.backend === 'auto' && await this.checkOllama())) {
      this.initPromise = this.initOllama(config);
    } else {
      this.initPromise = this.initWasm(config);
    }

    return this.initPromise;
  }

  private async checkOllama(): Promise<boolean> {
    try {
      const url = this.config?.ollamaUrl || 'http://localhost:11434';
      const response = await fetch(`${url}/api/tags`, { method: 'GET' });
      return response.ok;
    } catch {
      return false;
    }
  }

  private async initOllama(config: LocalLLMConfig): Promise<void> {
    const url = config.ollamaUrl || 'http://localhost:11434';
    try {
      const response = await fetch(`${url}/api/show`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: config.modelId }),
      });
      if (!response.ok) {
        throw new Error('Model not found in Ollama');
      }
      this.isInitialized = true;
    } catch (error) {
      console.warn('Ollama initialization failed, falling back to WASM:', error);
      await this.initWasm(config);
    }
  }

  private async initWasm(config: LocalLLMConfig): Promise<void> {
    if (!this.currentModel) {
      throw new Error(`Model ${config.modelId} not found`);
    }

    try {
      const response = await fetch(this.currentModel.url);
      if (!response.ok) {
        throw new Error(`Failed to load model: ${response.statusText}`);
      }
      const wasmBytes = await response.arrayBuffer();
      this.wasmModule = await WebAssembly.compile(wasmBytes);

      this.memory = new WebAssembly.Memory({
        initial: 256,
        maximum: 4096,
      });

      const imports = {
        env: {
          memory: this.memory,
          abort: (_msg: number, _file: number, _line: number, _column: number) => {
            throw new Error('LLM WASM abort');
          },
        },
      };

      this.wasmInstance = await WebAssembly.instantiate(this.wasmModule, imports);
      this.isInitialized = true;
    } catch (error) {
      console.error('WASM LLM initialization failed:', error);
      throw error;
    }
  }

  async generate(messages: LLMMessage[], options: LLMOptions = {}): Promise<LLMResponse> {
    if (!this.isInitialized) {
      throw new Error('LLM not initialized');
    }

    if (this.config?.backend === 'ollama' || (this.config?.backend === 'auto' && await this.checkOllama())) {
      return this.generateOllama(messages, options);
    }

    return this.generateWasm(messages, options);
  }

  private async generateOllama(messages: LLMMessage[], options: LLMOptions): Promise<LLMResponse> {
    const url = this.config?.ollamaUrl || 'http://localhost:11434';
    const model = options.model || this.config?.modelId;

    const response = await fetch(`${url}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: options.stream || false,
        options: {
          temperature: options.temperature ?? 0.7,
          num_predict: options.maxTokens ?? 2048,
          num_ctx: this.config?.contextSize ?? 4096,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    if (options.stream && options.onToken) {
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter((l) => l.trim());
          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              if (data.message?.content) {
                options.onToken(data.message.content);
                fullText += data.message.content;
              }
            } catch {
              // Ignore parse errors
            }
          }
        }
      }

      return { text: fullText };
    }

    const data = await response.json();
    return {
      text: data.message?.content || '',
      usage: data.usage
        ? {
            promptTokens: data.usage.prompt_eval_count || 0,
            completionTokens: data.usage.eval_count || 0,
            totalTokens: (data.usage.prompt_eval_count || 0) + (data.usage.eval_count || 0),
          }
        : undefined,
    };
  }

  private async generateWasm(messages: LLMMessage[], options: LLMOptions): Promise<LLMResponse> {
    if (!this.wasmInstance || !this.memory) {
      throw new Error('WASM not initialized');
    }

    const prompt = this.formatMessages(messages);
    const promptPtr = this.allocateString(prompt);
    const resultPtr = this.runInference(promptPtr, options);
    const result = this.readString(resultPtr);
    this.freeMemory(promptPtr);
    this.freeMemory(resultPtr);

    return { text: result };
  }

  private formatMessages(messages: LLMMessage[]): string {
    return messages
      .map((m) => `${m.role === 'system' ? '<<SYS>>\n' : ''}${m.content}${m.role === 'system' ? '\n<</SYS>>' : ''}`)
      .join('\n\n');
  }

  private allocateString(str: string): number {
    if (!this.memory || !this.wasmInstance) throw new Error('WASM not initialized');
    const malloc = this.wasmInstance.exports.malloc as (size: number) => number;
    const encoder = new TextEncoder();
    const bytes = encoder.encode(str);
    const ptr = malloc(bytes.length + 1);
    const memoryView = new Uint8Array(this.memory.buffer);
    memoryView.set(bytes, ptr);
    memoryView[ptr + bytes.length] = 0;
    return ptr;
  }

  private runInference(promptPtr: number, options: LLMOptions): number {
    if (!this.wasmInstance) throw new Error('WASM not initialized');
    const generate = this.wasmInstance.exports.generate as (
      promptPtr: number,
      maxTokens: number,
      temperature: number,
      topP: number
    ) => number;
    return generate(
      promptPtr,
      options.maxTokens ?? 2048,
      options.temperature ?? 0.7,
      0.9
    );
  }

  private readString(ptr: number): string {
    if (!this.memory) throw new Error('WASM not initialized');
    const memoryView = new Uint8Array(this.memory.buffer);
    let end = ptr;
    while (memoryView[end] !== 0) end++;
    return new TextDecoder().decode(memoryView.slice(ptr, end));
  }

  private freeMemory(ptr: number): void {
    if (!this.wasmInstance) return;
    const free = this.wasmInstance.exports.free as (ptr: number) => void;
    free(ptr);
  }

  async *streamGenerate(messages: LLMMessage[], options: LLMOptions = {}): AsyncGenerator<string, void, unknown> {
    if (this.config?.backend === 'ollama' || (this.config?.backend === 'auto' && await this.checkOllama())) {
      yield* this.streamOllama(messages, options);
    } else {
      throw new Error('Streaming not supported for WASM backend yet');
    }
  }

  private async *streamOllama(messages: LLMMessage[], options: LLMOptions): AsyncGenerator<string, void, unknown> {
    const url = this.config?.ollamaUrl || 'http://localhost:11434';
    const model = options.model || this.config?.modelId;

    const response = await fetch(`${url}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        options: {
          temperature: options.temperature ?? 0.7,
          num_predict: options.maxTokens ?? 2048,
          num_ctx: this.config?.contextSize ?? 4096,
        },
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter((l) => l.trim());
      for (const line of lines) {
        try {
          const data = JSON.parse(line);
          if (data.message?.content) {
            yield data.message.content;
          }
        } catch {
          // Ignore parse errors
        }
      }
    }
  }

  isReady(): boolean {
    return this.isInitialized;
  }

  getCurrentModel(): LLMModel | null {
    return this.currentModel;
  }

  getConfig(): LocalLLMConfig | null {
    return this.config;
  }

  async listOllamaModels(): Promise<string[]> {
    const url = this.config?.ollamaUrl || 'http://localhost:11434';
    try {
      const response = await fetch(`${url}/api/tags`);
      if (!response.ok) return [];
      const data = await response.json();
      return data.models?.map((m: { name: string }) => m.name) || [];
    } catch {
      return [];
    }
  }
}

export const localLLM = new LocalLLMService();

export async function generateWithLLM(
  messages: LLMMessage[],
  options?: LLMOptions
): Promise<LLMResponse> {
  return localLLM.generate(messages, options);
}

export async function* streamWithLLM(
  messages: LLMMessage[],
  options?: LLMOptions
): AsyncGenerator<string, void, unknown> {
  yield* localLLM.streamGenerate(messages, options);
}