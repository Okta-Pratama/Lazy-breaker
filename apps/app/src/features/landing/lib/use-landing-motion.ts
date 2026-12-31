import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect, type RefObject } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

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

/** Lama matahari atau bulan naik ke tempatnya saat halaman dibuka. */
const RISE_SECONDS = 1.6;

/**
 * Saat halaman dibuka, matahari berjalan dari kaki langit ke jam sekarang. `draw` menerima menitnya.
 * Hanya sekali per kunjungan: jam yang maju sesudahnya cukup digeser React.
 */
export function useSunrise(
  scope: RefObject<HTMLElement | null>,
  { from, to, draw }: { from: number; to: number; draw: (minute: number) => void },
) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const sun = { minute: from };
        // Digambar sekarang juga, supaya letak akhirnya tidak berkedip sebelum geraknya dimulai.
        draw(from);
        gsap.to(sun, {
          minute: to,
          duration: RISE_SECONDS,
          ease: 'power2.out',
          onUpdate: () => draw(sun.minute),
        });
        return () => draw(to);
      });
      return () => mm.revert();
    },
    { scope, dependencies: [] },
  );
}

/** Jalan setapak muncul mengikuti gulir, seperti sedang dilewati. Tiap ruasnya bertanda `data-trail`. */
export function useTrail(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        for (const part of gsap.utils.toArray<SVGElement>('[data-trail]', scope.current)) {
          gsap.fromTo(
            part,
            // Sampingnya dilebihkan, supaya ujung garisnya tidak terpotong.
            { clipPath: 'inset(0px -12px 100% -12px)' },
            {
              clipPath: 'inset(0px -12px 0% -12px)',
              ease: 'none',
              scrollTrigger: { trigger: part, start: 'top 78%', end: 'bottom 78%', scrub: 0.4 },
            },
          );
        }
      });
      return () => mm.revert();
    },
    { scope },
  );
}
