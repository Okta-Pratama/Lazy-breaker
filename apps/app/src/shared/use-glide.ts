import { useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Kapsul penanda yang meluncur ke pilihan aktif (tab, sidebar, menu bawah). Pilihan yang aktif diberi
 * `data-glide`; letak dan ukurannya ditulis ke pembungkus sebagai `--glide-x/y/w/h`, lalu CSS yang
 * menggerakkan. Ditulis langsung ke elemen, bukan lewat state, supaya tidak menggambar ulang menu.
 */
export function useGlide<T extends HTMLElement>(active: string | undefined): RefObject<T | null> {
  const root = useRef<T>(null);
  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    const place = () => {
      const target = box.querySelector<HTMLElement>('[data-glide]');
      box.toggleAttribute('data-glide-shown', target !== null);
      if (!target) return;
      box.style.setProperty('--glide-x', `${target.offsetLeft}px`);
      box.style.setProperty('--glide-y', `${target.offsetTop}px`);
      box.style.setProperty('--glide-w', `${target.offsetWidth}px`);
      box.style.setProperty('--glide-h', `${target.offsetHeight}px`);
    };
    place();
    // Baru boleh bergerak setelah letak pertamanya tergambar; kalau tidak, ia melesat dari pojok
    // setiap kali halaman dibuka.
    const frame = requestAnimationFrame(() => box.setAttribute('data-glide-ready', ''));
    // Lebar layar, bahasa, dan ukuran huruf mengubah letaknya.
    const watcher = new ResizeObserver(place);
    watcher.observe(box);
    for (const child of box.querySelectorAll('[data-glide-item]')) watcher.observe(child);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [active]);
  return root;
}
