import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Lenis from 'lenis';
import { useEffect, type RefObject } from 'react';
import { DAY_MINUTES } from './day-line';

gsap.registerPlugin(useGSAP);

const MOTION_OK = '(prefers-reduced-motion: no-preference)';

/**
 * Gulir halus (Lenis) untuk landing page saja: di dalam aplikasi bentrok dengan geser kartu, kanvas,
 * dan reader. Tidak dipasang bila pengunjung meminta "kurangi gerakan".
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (!window.matchMedia(MOTION_OK).matches) return;
    // Jarak dari header diatur `scroll-mt-*` di tujuannya; Lenis ikut membacanya.
    const lenis = new Lenis({ anchors: true, autoRaf: true });
    return () => lenis.destroy();
  }, []);
}

/** Setengah lebar gelombang. Di HP dibatasi sebagian layar, supaya tidak separuh garis ikut terangkat. */
const WAVE_PX = 54;
const WAVE_SHARE = 0.07;
/** Seberapa panjang garis terdekat bertambah. */
const WAVE_RISE = 0.45;
/** Sesudah jari diangkat, angkanya masih terbaca sebentar. */
const TOUCH_LINGER_MS = 1200;

export interface DayRulerView {
  /** Menggambar jarum "sekarang" pada satu menit. */
  now: (minute: number) => void;
  /** Menggambar penanda di bawah kursor (0–1 dari lebar garis), atau null saat kursor pergi. */
  probe: (at: number | null, width: number) => void;
}

/**
 * Garis hari yang bergerak. Saat halaman dibuka, jarum menyapu dari tengah malam ke jam sekarang dan
 * garis di sekitarnya terangkat mengikutinya: satu-satunya gerak yang berjalan sendiri. Sesudah itu
 * gelombang yang sama mengikuti kursor atau jari. Bila pengunjung meminta "kurangi gerakan", jarum
 * langsung di tempatnya dan garisnya diam, tetapi penandanya tetap bisa dipakai.
 */
export function useDayRuler(
  scope: RefObject<HTMLElement | null>,
  target: number,
  view: DayRulerView,
) {
  useGSAP(
    () => {
      const box = scope.current;
      if (!box) return;
      const ticks = gsap.utils
        .toArray<HTMLElement>('[data-tick]', box)
        .map((el) => ({ el, at: Number(el.dataset.tick) / DAY_MINUTES }));
      const wave = { at: 0, rise: 0 };
      let held = false;
      const draw = () => {
        const width = box.clientWidth;
        const reach = Math.min(WAVE_PX, width * WAVE_SHARE);
        for (const { el, at } of ticks) {
          const gap = ((at - wave.at) * width) / reach;
          el.style.scale = `1 ${1 + WAVE_RISE * wave.rise * Math.exp(-gap * gap)}`;
        }
      };

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const sweep = { minute: 0, rise: 0 };
        // Digambar sekarang juga, supaya letak akhirnya tidak berkedip sebelum sapuan dimulai.
        view.now(0);
        gsap
          .timeline({
            onUpdate: () => {
              view.now(sweep.minute);
              // Kursor yang sudah di atas garis memegang gelombangnya.
              if (held) return;
              wave.at = sweep.minute / DAY_MINUTES;
              wave.rise = sweep.rise;
              draw();
            },
          })
          .to(sweep, { minute: target, duration: 1.4, ease: 'power3.inOut' }, 0)
          .to(sweep, { rise: 1, duration: 0.5, ease: 'power2.out' }, 0.2)
          .to(sweep, { rise: 0, duration: 0.7, ease: 'power2.inOut' }, 1);

        const glide = { duration: 0.4, ease: 'power3.out', onUpdate: draw };
        const moveTo = gsap.quickTo(wave, 'at', glide);
        const riseTo = gsap.quickTo(wave, 'rise', glide);
        const follow = (event: PointerEvent) => {
          const at = pointAt(box, event);
          // Baru masuk: gelombangnya tumbuh di tempat, bukan berlari dari ujung lain.
          if (held) moveTo(at);
          else moveTo(at, at);
          held = true;
          riseTo(1);
        };
        const calm = () => {
          held = false;
          riseTo(0);
        };
        box.addEventListener('pointerdown', follow);
        box.addEventListener('pointermove', follow);
        box.addEventListener('pointerleave', calm);
        box.addEventListener('pointercancel', calm);
        return () => {
          box.removeEventListener('pointerdown', follow);
          box.removeEventListener('pointermove', follow);
          box.removeEventListener('pointerleave', calm);
          box.removeEventListener('pointercancel', calm);
          view.now(target);
        };
      });

      let linger = 0;
      const mark = (event: PointerEvent) => {
        window.clearTimeout(linger);
        view.probe(pointAt(box, event), box.clientWidth);
      };
      const clear = (event: PointerEvent) => {
        linger = window.setTimeout(
          () => view.probe(null, box.clientWidth),
          event.pointerType === 'mouse' ? 0 : TOUCH_LINGER_MS,
        );
      };
      box.addEventListener('pointerdown', mark);
      box.addEventListener('pointermove', mark);
      box.addEventListener('pointerleave', clear);
      box.addEventListener('pointercancel', clear);
      return () => {
        window.clearTimeout(linger);
        box.removeEventListener('pointerdown', mark);
        box.removeEventListener('pointermove', mark);
        box.removeEventListener('pointerleave', clear);
        box.removeEventListener('pointercancel', clear);
        mm.revert();
      };
    },
    // Hanya sekali per kunjungan: jam yang maju sesudahnya cukup digeser React.
    { scope, dependencies: [] },
  );
}

function pointAt(box: HTMLElement, event: PointerEvent): number {
  const area = box.getBoundingClientRect();
  return area.width > 0 ? gsap.utils.clamp(0, 1, (event.clientX - area.left) / area.width) : 0;
}
