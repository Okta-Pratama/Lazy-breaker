import { domAnimation, LazyMotion, m, MotionConfig, type Transition } from 'motion/react';
import type { ReactNode } from 'react';

/**
 * Motion untuk animasi mikro di dalam aplikasi. `LazyMotion` + `m.*` memuat fitur animasi DOM
 * saja (bundel lebih kecil), dan `reducedMotion="user"` mematikan gerak transform bila pengguna
 * memilih "kurangi animasi" di sistem.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Kurva tenang yang sama dengan landing (keluar cepat, berhenti lembut). */
const EASE_OUT: Transition['ease'] = [0.22, 1, 0.36, 1];

/** Isi halaman muncul halus saat berpindah rute (pendek supaya tidak terasa lambat). */
export function PageTransition({ id, children }: { id: string; children: ReactNode }) {
  return (
    <m.div
      key={id}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
    >
      {children}
    </m.div>
  );
}
