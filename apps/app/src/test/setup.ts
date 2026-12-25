import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';

// Sebagian tes (mis. aturan ESLint) berjalan di environment node tanpa DOM.
if (typeof window !== 'undefined') {
  const { cleanup, configure } = await import('@testing-library/react');
  await import('@/i18n');

  // Halaman dimuat belakangan (lazy), jadi render pertamanya bisa lewat dari 1 detik bawaan saat
  // komputer sibuk. Yang benar-benar tidak pernah muncul tetap gagal, hanya lebih lambat.
  configure({ asyncUtilTimeout: 4_000 });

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

  // jsdom tidak menggulir apa pun, jadi fungsinya tidak ada.
  Element.prototype.scrollIntoView = () => undefined;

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
