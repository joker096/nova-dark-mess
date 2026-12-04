/**
 * Централизованный обработчик ошибок для production.
 * Перехватывает window.onerror и unhandledrejection, логирует через logger
 * и отправляет в аналитику (если включена).
 */

import { logger } from './logger';

let errorHandlers: Array<(error: Error, context?: string) => void> = [];

/** Регистрирует дополнительный обработчик ошибок (например, отправка в аналитику). */
export function onError(handler: (error: Error, context?: string) => void): () => void {
  errorHandlers.push(handler);
  return () => {
    errorHandlers = errorHandlers.filter((h) => h !== handler);
  };
}

/** Вызывает все зарегистрированные обработчики. */
function dispatch(error: Error, context?: string): void {
  logger.error(error, { context });
  for (const h of errorHandlers) {
    try {
      h(error, context);
    } catch {
      // ignore handler errors to avoid recursion
    }
  }
}

/** Инициализирует глобальные обработчики ошибок. */
export function installGlobalErrorHandler(): () => void {
  const originalOnError = window.onerror;
  const originalUnhandledRejection = window.onunhandledrejection;

  window.onerror = (message, source, lineno, colno, error) => {
    const err = error ?? new Error(String(message));
    err.stack = `${err.stack}\n    at ${source}:${lineno}:${colno}`;
    dispatch(err, 'window.onerror');
    if (originalOnError) {
      return originalOnError.call(window, message, source, lineno, colno, error);
    }
    return false;
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const err = reason instanceof Error ? reason : new Error(String(reason));
    dispatch(err, 'unhandledrejection');
    if (originalUnhandledRejection) {
      originalUnhandledRejection.call(window, event);
    }
  });

  return () => {
    window.onerror = originalOnError;
    window.removeEventListener('unhandledrejection', originalUnhandledRejection as EventListener);
  };
}

export { dispatch };
