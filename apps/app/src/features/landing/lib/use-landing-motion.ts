import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Lenis from 'lenis';
import { useEffect, type RefObject } from 'react';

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

/**
 * Satu-satunya gerak yang berjalan sendiri: saat halaman dibuka, jarum menyapu dari tengah malam ke
 * jam sekarang sambil mengisi garis. `show` menggambar satu menit di hari itu.
 */
export function useSweep(
  scope: RefObject<HTMLElement | null>,
  target: number,
  show: (minute: number) => void,
) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const sweep = { minute: 0 };
        // Digambar sekarang juga, supaya letak akhirnya tidak berkedip sebelum sapuan dimulai.
        show(0);
        gsap.to(sweep, {
          minute: target,
          duration: 1.4,
          ease: 'power3.inOut',
          onUpdate: () => show(sweep.minute),
        });
        return () => show(target);
      });
      return () => mm.revert();
    },
    // Hanya sekali per kunjungan: jam yang maju sesudahnya cukup digeser React.
    { scope, dependencies: [] },
  );
}
