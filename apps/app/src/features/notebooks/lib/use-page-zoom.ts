import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

const MAX_ZOOM = 3;

/**
 * Perbesar dengan dua jari, atau Ctrl + roda (termasuk cubitan trackpad). Zoom bawaan dimatikan di
 * aplikasi Android, dan zoom browser akan ikut memperbesar tombol. Titik di antara jari tetap di
 * tempatnya.
 */
export function usePageZoom(scroller: RefObject<HTMLElement | null>): {
  zoom: number;
  /** Perbesar di tempat yang terakhir disentuh. */
  zoomTo: (zoom: number) => void;
} {
  const [zoom, setZoom] = useState(1);
  const current = useRef(1);
  const touched = useRef<{ x: number; y: number } | null>(null);
  const anchor = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  const zoomer = useRef<((next: number) => void) | null>(null);
  const zoomTo = useCallback((next: number) => zoomer.current?.(next), []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let pinch: { distance: number; zoom: number } | null = null;
    const apply = (next: number, clientX: number, clientY: number) => {
      const target = Math.min(MAX_ZOOM, Math.max(1, next));
      if (target === current.current) return;
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const ratio = target / current.current;
      anchor.current = {
        x,
        y,
        left: (el.scrollLeft + x) * ratio - x,
        top: (el.scrollTop + y) * ratio - y,
      };
      current.current = target;
      setZoom(target);
    };
    zoomer.current = (next) => {
      const rect = el.getBoundingClientRect();
      apply(next, touched.current?.x ?? rect.left, touched.current?.y ?? rect.top);
    };
    const pair = (e: TouchEvent) => {
      const [a, b] = [e.touches[0], e.touches[1]];
      return a && b
        ? {
            distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
            x: (a.clientX + b.clientX) / 2,
            y: (a.clientY + b.clientY) / 2,
          }
        : null;
    };
    const start = (e: TouchEvent) => {
      const two = pair(e);
      pinch = two ? { distance: two.distance, zoom: current.current } : null;
    };
    const move = (e: TouchEvent) => {
      const two = pair(e);
      if (!two || !pinch) return;
      e.preventDefault();
      apply((pinch.zoom * two.distance) / pinch.distance, two.x, two.y);
    };
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      apply(current.current * Math.exp(-e.deltaY / 200), e.clientX, e.clientY);
    };
    const down = (e: PointerEvent) => {
      touched.current = { x: e.clientX, y: e.clientY };
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('wheel', wheel);
    };
  }, [scroller]);

  useLayoutEffect(() => {
    const to = anchor.current;
    anchor.current = null;
    if (to) scroller.current?.scrollTo({ left: to.left, top: to.top, behavior: 'instant' });
  }, [zoom, scroller]);
  return { zoom, zoomTo };
}

/** Lebar dan tinggi elemen, diperbarui saat jendela atau papan ketik HP mengubahnya. */
export function useElementSize(ref: RefObject<HTMLElement | null>): {
  width: number;
  height: number;
} {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

/** Bagian layar yang tidak tertutup papan ketik; `position: fixed` biasa ikut tertutup. */
export function useVisibleArea(): { top: number; height: number } | null {
  const [area, setArea] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const read = () =>
      // Saat pengguna memperbesar lewat browser, tata letaknya dibiarkan.
      setArea(view.scale > 1.01 ? null : { top: view.offsetTop, height: view.height });
    read();
    view.addEventListener('resize', read);
    view.addEventListener('scroll', read);
    return () => {
      view.removeEventListener('resize', read);
      view.removeEventListener('scroll', read);
    };
  }, []);
  return area;
}

/** Pengaturan ukuran huruf Android memperbesar semua teks WebView; halaman buku melawannya. */
export function measureTextScale(): number {
  const probe = document.createElement('span');
  probe.textContent = 'HHHHHHHHHH';
  probe.style.cssText =
    'position:absolute;visibility:hidden;font:100px monospace;white-space:nowrap';
  document.body.append(probe);
  const shown = probe.getBoundingClientRect().width;
  probe.remove();
  const context = document.createElement('canvas').getContext('2d');
  if (!context || shown === 0) return 1;
  context.font = '100px monospace';
  const ratio = shown / context.measureText('HHHHHHHHHH').width;
  return Number.isFinite(ratio) && Math.abs(ratio - 1) > 0.02 ? ratio : 1;
}
