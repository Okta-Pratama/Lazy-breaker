import { useCallback, useEffect, useRef, useState } from 'react';

const HIDE_AFTER_MS = 3000;

/**
 * Toolbar reader muncul saat ada gerakan/ketukan lalu hilang sendiri setelah 3 detik
 * (paritas Insbook). Mode Zen menyembunyikannya terus sampai dibuka kuncinya.
 * `hold` (mis. menu toolbar terbuka) menahan toolbar tetap tampil.
 */
export function useAutoHide(zen: boolean, hold = false) {
  const [visible, setVisible] = useState(true);
  const visibleRef = useRef(true);
  const timer = useRef<number | undefined>(undefined);

  const setShown = useCallback((next: boolean) => {
    visibleRef.current = next;
    setVisible(next);
  }, []);

  const show = useCallback(() => {
    window.clearTimeout(timer.current);
    setShown(true);
    timer.current = window.setTimeout(() => setShown(false), HIDE_AFTER_MS);
  }, [setShown]);

  const toggle = useCallback(() => {
    if (!visibleRef.current) {
      show();
      return;
    }
    window.clearTimeout(timer.current);
    setShown(false);
  }, [show, setShown]);

  useEffect(() => {
    // Toolbar sudah terlihat saat reader dibuka; cukup mulai hitung mundurnya.
    timer.current = window.setTimeout(() => setShown(false), HIDE_AFTER_MS);
    return () => window.clearTimeout(timer.current);
  }, [setShown]);

  return { hidden: zen || (!visible && !hold), show, toggle };
}

/** Layar penuh lewat Fullscreen API web (WebView Android & WebView2 mendukungnya). */
export function useFullscreen() {
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement));

  useEffect(() => {
    const onChange = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      // Keluar dari reader juga keluar dari layar penuh.
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  const toggle = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    try {
      void document.documentElement.requestFullscreen().catch(() => undefined);
    } catch {
      // WebView lama tanpa Fullscreen API: tombol tidak melakukan apa-apa.
    }
  }, []);

  return { active, toggle };
}
