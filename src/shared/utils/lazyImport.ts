/**
 * Lazy Import Utilities - Dynamic imports for heavy modules
 * 
 * These utilities help with code splitting by dynamically importing
 * heavy libraries only when needed.
 * 
 * @module shared/utils/lazyImport
 */

/**
 * Dynamically import a module with optional timeout and retry
 */
export async function lazyImportFn<T>(
  importFn: () => Promise<T>,
  options: {
    timeout?: number;
    retries?: number;
    retryDelay?: number;
  } = {}
): Promise<T> {
  const { timeout = 30000, retries = 2, retryDelay = 1000 } = options;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const result = await Promise.race([
        importFn(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Import timeout')), timeout)
        ),
      ]);
      return result;
    } catch (error) {
      if (attempt === retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, retryDelay * (attempt + 1)));
    }
  }
  throw new Error('Import failed after retries');
}

/**
 * Preload a module without blocking
 */
export function preloadModule(importFn: () => Promise<unknown>): void {
  // Fire and forget - don't await
  void importFn().catch(() => {
    // Silently ignore preload errors
  });
}

/**
 * Create a lazy-loaded component with dynamic import
 * 
 * @example
 * const HeavyComponent = createLazyComponent(() => import('./HeavyComponent'));
 */
export function createLazyComponent<T extends React.ComponentType<unknown>>(
  importFn: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(() =>
    importFn().then((module) => ({ default: module.default }))
  );
}

// React import for createLazyComponent
import React from 'react';