import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { useEffect, type RefObject } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const MOTION_OK = '(prefers-reduced-motion: no-preference)';
/** Tinggi header lengket, agar tautan #fitur/#unduh tidak tertutup header. */
const HEADER_OFFSET = -72;

/**
 * Gulir halus (Lenis) + animasi masuk & gulir (GSAP) untuk landing page saja.
 * Di dalam aplikasi tidak dipakai: gulir buatan bentrok dengan geser kartu, kanvas, dan reader.
 * Pengguna yang meminta "kurangi gerakan" mendapat halaman statis.
 */
export function useLandingMotion(scope: RefObject<HTMLElement | null>, language: string) {
  useEffect(() => {
    if (!window.matchMedia(MOTION_OK).matches) return;
    const lenis = new Lenis({ anchors: { offset: HEADER_OFFSET }, autoRaf: false });
    // Satu jam animasi: ScrollTrigger membaca posisi gulir Lenis, Lenis berdetak di ticker GSAP.
    lenis.on('scroll', () => ScrollTrigger.update());
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const ease = 'power3.out';

        // Judul hero: per baris naik dari balik "masker", lalu elemen hero lain menyusul.
        const title = scope.current?.querySelector('[data-hero-title]');
        const intro = gsap.timeline({ defaults: { ease } });
        if (title) {
          const split = SplitText.create(title, { type: 'lines', mask: 'lines' });
          intro.from(split.lines, { yPercent: 110, duration: 0.9, stagger: 0.08 });
        }
        intro
          .from('[data-hero-item]', { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.08 }, '-=0.5')
          .from(
            '[data-hero-phone]',
            { y: 48, autoAlpha: 0, rotate: 2, duration: 1, ease: 'expo.out' },
            '-=0.6',
          );

        // Cuplikan HP sedikit tertinggal saat hero digulir (parallax halus).
        gsap.to('[data-hero-phone]', {
          yPercent: -8,
          ease: 'none',
          scrollTrigger: {
            trigger: '[data-hero]',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });

        // Judul bagian & kartu muncul berurutan saat masuk layar.
        gsap.set('[data-reveal]', { y: 28, autoAlpha: 0 });
        ScrollTrigger.batch('[data-reveal]', {
          start: 'top 88%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, { y: 0, autoAlpha: 1, duration: 0.7, ease, stagger: 0.08 }),
        });
      });
      return () => mm.revert();
    },
    // Teks berubah saat bahasa diganti: pecah ulang baris judul.
    { scope, dependencies: [language], revertOnUpdate: true },
  );
}
