import React, { useState, useRef, useCallback, useEffect, forwardRef, useImperativeHandle } from 'react';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';
import { TOUCH_TARGET } from '../lib/ui/designTokens';
import {
  IconX as X,
  IconSparkles as Sparkles,
  IconBrain as Brain,
  IconLoader2 as Loader2,
  IconCheck as Check,
  IconCopy as Copy,
  IconDownload as Download,
  IconMessage2 as Message2,
  IconWorld as Translate,
  IconFileText as FileText,
  IconScissors as Scissors,
  IconWand as MagicWand,
  IconSettings as Settings,
  IconShield as Shield,
  IconCloud as Cloud,
  IconDeviceDesktop as Desktop,
  IconInfoCircle as InfoCircle,
  IconChevronDown as ChevronDown,
  IconChevronUp as ChevronUp,
} from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { localLLM, LLMMessage, LocalLLMConfig, LOCAL_LLM_MODELS } from '../lib/ai/localLLM';

export interface AIAssistantHandle {
  summarize: (text: string) => Promise<string>;
  translate: (text: string, targetLang: string) => Promise<string>;
  generateReply: (context: string) => Promise<string[]>;
  ask: (question: string, context?: string) => Promise<string>;
  isReady: () => boolean;
}

export interface AIAssistantProps {
  onResult?: (action: string, result: string) => void;
  chatContext?: string;
  autoInitialize?: boolean;
}

const AI_ACTIONS = [
  { id: 'summarize', label: 'Summarize', icon: FileText, description: 'Create a concise summary' },
  { id: 'translate', label: 'Translate', icon: Translate, description: 'Translate to another language' },
  { id: 'reply', label: 'Quick Replies', icon: Message2, description: 'Generate reply suggestions' },
  { id: 'ask', label: 'Ask AI', icon: Brain, description: 'Ask anything about the conversation' },
];

const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ru', name: 'Русский' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'it', name: 'Italiano' },
  { code: 'pt', name: 'Português' },
  { code: 'zh', name: '中文' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
];

export const AIAssistant = forwardRef<AIAssistantHandle, AIAssistantProps>(
  ({ onResult, chatContext = '', autoInitialize = false }, ref) => {
    const { t } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const [isInitializing, setIsInitializing] = useState(false);
    const [initError, setInitError] = useState<string | null>(null);
    const [selectedModel, setSelectedModel] = useState<string>('llama-3.2-1b-q4');
    const [backend, setBackend] = useState<'wasm' | 'ollama' | 'auto'>('auto');
    const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
    const [useCloud, setUseCloud] = useState(false);
    const [cloudApiKey, setCloudApiKey] = useState('');
    const [cloudBaseUrl, setCloudBaseUrl] = useState('https://api.openai.com/v1');
    const [selectedAction, setSelectedAction] = useState<string | null>(null);
    const [inputText, setInputText] = useState('');
    const [targetLanguage, setTargetLanguage] = useState('en');
    const [result, setResult] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [streamingText, setStreamingText] = useState('');
    const [showSettings, setShowSettings] = useState(false);
    const [showPrivacyNotice, setShowPrivacyNotice] = useState(true);
    const abortControllerRef = useRef<AbortController | null>(null);

    useImperativeHandle(ref, () => ({
      summarize: handleSummarize,
      translate: handleTranslate,
      generateReply: handleGenerateReply,
      ask: handleAsk,
      isReady: () => isInitialized,
    }), []);

    useEffect(() => {
      if (autoInitialize) {
        handleInitialize();
      }
    }, [autoInitialize]);

    const handleInitialize = useCallback(async () => {
      setIsInitializing(true);
      setInitError(null);
      try {
        const config: LocalLLMConfig = {
          modelId: selectedModel,
          backend,
          ollamaUrl,
          nThreads: navigator.hardwareConcurrency || 4,
          contextSize: 4096,
        };
        await localLLM.initialize(config);
        setIsInitialized(true);
        setIsInitializing(false);
      } catch (error) {
        setInitError(error instanceof Error ? error.message : 'Failed to initialize AI');
        setIsInitializing(false);
      }
    }, [selectedModel, backend, ollamaUrl]);

    const buildMessages = useCallback((systemPrompt: string, userPrompt: string): LLMMessage[] => {
      const messages: LLMMessage[] = [
        { role: 'system', content: systemPrompt },
      ];
      if (chatContext) {
        messages.push({ role: 'system', content: `Conversation context:\n${chatContext}` });
      }
      messages.push({ role: 'user', content: userPrompt });
      return messages;
    }, [chatContext]);

    const handleStream = useCallback(async (messages: LLMMessage[]) => {
      setIsProcessing(true);
      setStreamingText('');
      abortControllerRef.current = new AbortController();

      try {
        for await (const token of localLLM.streamGenerate(messages, {
          temperature: 0.7,
          maxTokens: 1024,
        })) {
          if (abortControllerRef.current?.signal.aborted) break;
          setStreamingText((prev) => prev + token);
        }
        setResult(streamingText);
        onResult?.(selectedAction || 'ask', streamingText);
      } catch (error) {
        if (error instanceof Error && error.name !== 'AbortError') {
          setResult(`Error: ${error.message}`);
        }
      } finally {
        setIsProcessing(false);
        setStreamingText('');
      }
    }, [selectedAction, onResult]);

    const handleGenerate = useCallback(async (messages: LLMMessage[]) => {
      setIsProcessing(true);
      setStreamingText('');
      abortControllerRef.current = new AbortController();

      try {
        const response = await localLLM.generate(messages, {
          temperature: 0.7,
          maxTokens: 1024,
        });
        setResult(response.text);
        onResult?.(selectedAction || 'ask', response.text);
      } catch (error) {
        setResult(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      } finally {
        setIsProcessing(false);
        setStreamingText('');
      }
    }, [selectedAction, onResult]);

    const handleSummarize = useCallback(async (text: string) => {
      setSelectedAction('summarize');
      const messages = buildMessages(
        'You are a helpful assistant that creates concise summaries. Return only the summary, no extra commentary.',
        `Summarize the following text in 3-5 sentences:\n\n${text}`
      );
      await handleGenerate(messages);
      return result || '';
    }, [buildMessages, handleGenerate]);

    const handleTranslate = useCallback(async (text: string, targetLang: string) => {
      setSelectedAction('translate');
      const langName = SUPPORTED_LANGUAGES.find((l) => l.code === targetLang)?.name || targetLang;
      const messages = buildMessages(
        `You are a professional translator. Translate the following text to ${langName}. Return only the translation, no extra commentary.`,
        text
      );
      await handleGenerate(messages);
      return result || '';
    }, [buildMessages, handleGenerate]);

    const handleGenerateReply = useCallback(async (context: string) => {
      setSelectedAction('reply');
      const messages = buildMessages(
        'You are a helpful assistant that generates quick reply suggestions. Return 3-5 short, natural replies separated by newlines. Each reply should be under 160 characters.',
        `Based on this conversation context, suggest quick replies:\n\n${context}`
      );
      await handleGenerate(messages);
      return result?.split('\n').filter((r) => r.trim()).slice(0, 5) || [];
    }, [buildMessages, handleGenerate]);

    const handleAsk = useCallback(async (question: string, context?: string) => {
      setSelectedAction('ask');
      const messages = buildMessages(
        'You are a helpful AI assistant. Answer the question based on the provided context. Be concise and helpful.',
        context ? `Context:\n${context}\n\nQuestion: ${question}` : question
      );
      await handleGenerate(messages);
      return result || '';
    }, [buildMessages, handleGenerate]);

    const handleCancel = useCallback(() => {
      abortControllerRef.current?.abort();
      setIsProcessing(false);
      setStreamingText('');
    }, []);

    const handleCopy = useCallback(async () => {
      if (result) {
        await navigator.clipboard.writeText(result);
      }
    }, [result]);

    const handleDownload = useCallback(() => {
      if (result) {
        const blob = new Blob([result], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai_result_${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
      }
    }, [result]);

    const availableModels = LOCAL_LLM_MODELS;

    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--nova-surface-overlay)] backdrop-blur-sm" onClick={() => setIsOpen(false)}>
        <div className="w-full max-w-2xl max-h-[90vh] bg-[var(--nova-surface)]/98 backdrop-blur-xl border border-[var(--nova-border-color)] rounded-xl shadow-lg overflow-hidden animate-in slide-in-from-bottom-2 duration-200" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-color)]">
            <div className="flex items-center gap-3">
              <div className="${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)]/20 flex items-center justify-center shrink-0">
                {isInitialized ? (
                  <Brain className="w-5 h-5 text-[var(--nova-accent-color)]" />
                ) : (
                  <Loader2 className="w-5 h-5 text-[var(--nova-accent-color)] animate-spin" />
                )}
              </div>
              <div>
                <h3 className="font-semibold text-[var(--nova-text-primary)]">{t('aiAssistant.title')}</h3>
                <p className="text-xs text-[var(--nova-text-muted)]">
                  {isInitialized ? t('aiAssistant.ready') : t('aiAssistant.notReady')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 rounded-lg hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                aria-label={t('aiAssistant.settings')}
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                onClick={() => { setIsOpen(false); setResult(null); }}
                className="p-2 rounded-lg hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                aria-label={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showSettings && (
            <div className="p-4 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]/50 space-y-4 max-h-64 overflow-y-auto">
              <div>
                <label className="block text-xs text-[var(--nova-text-muted)] mb-2">{t('aiAssistant.model')}</label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  disabled={isInitialized}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-sm"
                >
                  {availableModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.size})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[var(--nova-text-muted)] mb-2">{t('aiAssistant.backend')}</label>
                <select
                  value={backend}
                  onChange={(e) => setBackend(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-sm"
                >
                  <option value="auto">{t('aiAssistant.backendAuto')}</option>
                  <option value="wasm">{t('aiAssistant.backendWasm')}</option>
                  <option value="ollama">{t('aiAssistant.backendOllama')}</option>
                </select>
              </div>
              {backend === 'ollama' && (
                <div>
                  <label className="block text-xs text-[var(--nova-text-muted)] mb-2">{t('aiAssistant.ollamaUrl')}</label>
                  <input
                    type="text"
                    value={ollamaUrl}
                    onChange={(e) => setOllamaUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-sm"
                    placeholder="http://localhost:11434"
                  />
                </div>
              )}
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCloud}
                    onChange={(e) => setUseCloud(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--nova-border-color)] text-[var(--nova-accent-color)] focus:ring-[var(--nova-accent-color)]"
                  />
                  <span className="text-[0.8125rem] text-[var(--nova-text-primary)]">{t('aiAssistant.useCloud')}</span>
                </label>
                {useCloud && <InfoCircle className="w-4 h-4 text-[var(--nova-text-muted)]" />}
              </div>
              {useCloud && (
                <>
                  <div>
                    <label className="block text-xs text-[var(--nova-text-muted)] mb-2">{t('aiAssistant.cloudApiKey')}</label>
                    <input
                      type="password"
                      value={cloudApiKey}
                      onChange={(e) => setCloudApiKey(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-sm"
                      placeholder="sk-..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--nova-text-muted)] mb-2">{t('aiAssistant.cloudBaseUrl')}</label>
                    <input
                      type="text"
                      value={cloudBaseUrl}
                      onChange={(e) => setCloudBaseUrl(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-sm"
                      placeholder="https://api.openai.com/v1"
                    />
                  </div>
                </>
              )}
              <div className="pt-2">
                <button
                  onClick={handleInitialize}
                  disabled={isInitializing}
                  className="w-full px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] hover:brightness-110 text-white text-sm disabled:opacity-50"
                >
                  {isInitializing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                      {t('aiAssistant.initializing')}
                    </>
                  ) : (
                    t('aiAssistant.initialize')
                  )}
                </button>
              </div>
              {initError && (
                <p className="text-red-400 text-sm">{initError}</p>
              )}
            </div>
          )}

          {!isInitialized && !showSettings && (
            <div className="p-4 border-b border-[var(--nova-border-color)] bg-amber-950/30 border-amber-500/30">
              <div className="flex items-center gap-2 text-amber-400 text-sm">
                <InfoCircle className="w-4 h-4 shrink-0" />
                <span>{t('aiAssistant.initRequired')}</span>
              </div>
            </div>
          )}

          {showPrivacyNotice && !isInitialized && (
            <div className="p-4 border-b border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]/50">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0 mt-0.5" />
                <div className="text-xs text-[var(--nova-text-secondary)]">
                  <p className="font-medium mb-1">{t('aiAssistant.privacyTitle')}</p>
                  <p>{t('aiAssistant.privacyText')}</p>
                </div>
              </div>
              <button
                onClick={() => setShowPrivacyNotice(false)}
                className="mt-3 px-3 py-1.5 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] text-xs"
              >
                {t('aiAssistant.gotIt')}
              </button>
            </div>
          )}

          <div className="p-4 space-y-4">
            {!selectedAction ? (
              <div>
                <p className="text-[var(--nova-text-secondary)] text-sm mb-3">{t('aiAssistant.chooseAction')}</p>
                <div className="grid grid-cols-2 gap-3">
                  {AI_ACTIONS.map((action) => (
                    <button
                      key={action.id}
                      onClick={() => {
                        setSelectedAction(action.id);
                        setInputText('');
                      }}
                      disabled={!isInitialized}
                      className={`p-4 rounded-xl border transition ${!isInitialized ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[var(--nova-overlay-medium)] border-[var(--nova-border-color)]'} text-left`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <action.icon className="w-5 h-5 text-[var(--nova-accent-color)]" />
                        <span className="font-medium text-[var(--nova-text-primary)]">{t(`aiAssistant.actions.${action.id}`)}</span>
                      </div>
                      <p className="nova-caption text-[var(--nova-text-muted)]">{t(`aiAssistant.actions.${action.id}Desc`)}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-[var(--nova-text-primary)]">
                    {t(`aiAssistant.actions.${selectedAction}`)}
                  </h4>
                  <button
                    onClick={() => { setSelectedAction(null); setResult(null); }}
                    className="p-1 rounded hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-muted)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {selectedAction === 'translate' && (
                  <select
                    value={targetLanguage}
                    onChange={(e) => setTargetLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] text-[var(--nova-text-primary)] text-sm"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>{lang.name}</option>
                    ))}
                  </select>
                )}

                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={t('aiAssistant.inputPlaceholder')}
                  rows={4}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border-color)] focus:border-[var(--nova-accent-color)] text-[var(--nova-text-primary)] text-sm resize-none"
                  disabled={isProcessing}
                />

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (!inputText.trim()) return;
                      if (selectedAction === 'summarize') handleSummarize(inputText);
                      else if (selectedAction === 'translate') handleTranslate(inputText, targetLanguage);
                      else if (selectedAction === 'reply') handleGenerateReply(inputText);
                      else if (selectedAction === 'ask') handleAsk(inputText, chatContext);
                    }}
                    disabled={isProcessing || !inputText.trim() || !isInitialized}
                    className="flex-1 px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] hover:brightness-110 text-white text-sm disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                        {t('aiAssistant.processing')}
                      </>
                    ) : (
                      t('aiAssistant.generate')
                    )}
                  </button>
                  {isProcessing && (
                    <button
                      onClick={handleCancel}
                      className="px-4 py-2 rounded-lg bg-red-950/50 border border-red-500/30 text-red-400 hover:bg-red-950/70 text-sm"
                    >
                      {t('aiAssistant.cancel')}
                    </button>
                  )}
                </div>
              </div>
            )}

            {result && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-[var(--nova-text-primary)]">{t('aiAssistant.result')}</h4>
                  <div className="flex gap-1">
                    <button
                      onClick={handleCopy}
                      className="p-2 rounded hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                      title={t('aiAssistant.copy')}
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleDownload}
                      className="p-2 rounded hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition"
                      title={t('aiAssistant.download')}
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="bg-[var(--nova-surface-raised)]/50 rounded-xl p-3 border border-[var(--nova-border-subtle)]">
                  <p className="text-[var(--nova-text-primary)] text-sm leading-relaxed whitespace-pre-wrap">{streamingText || result}</p>
                </div>
              </div>
            )}

            {!selectedAction && isInitialized && (
              <div className="pt-2 border-t border-[var(--nova-border-color)]">
                <p className="nova-caption text-[var(--nova-text-muted)] text-center">
                  {t('aiAssistant.poweredBy')} {localLLM.getCurrentModel()?.name || 'Local LLM'}
                  {localLLM.getConfig()?.backend === 'ollama' && <Cloud className="w-3 h-3 inline ml-1" />}
                  {localLLM.getConfig()?.backend === 'wasm' && <Desktop className="w-3 h-3 inline ml-1" />}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);

AIAssistant.displayName = 'AIAssistant';

export default AIAssistant;