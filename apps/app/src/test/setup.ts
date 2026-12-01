import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';

// Sebagian tes (mis. aturan ESLint) berjalan di environment node tanpa DOM.
if (typeof window !== 'undefined') {
  const { cleanup } = await import('@testing-library/react');
  await import('@/i18n');

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  // jsdom tidak punya matchMedia; tema "sistem" dan sidebar membacanya.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string): Partial<MediaQueryList> => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });

  // Radix memakai ResizeObserver (tooltip, sheet); jsdom tidak menyediakannya.
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(globalThis, 'ResizeObserver', {
    writable: true,
    value: ResizeObserverStub,
  });
}
