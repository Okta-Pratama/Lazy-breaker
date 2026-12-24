import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { minutesAt, STOPS, type Segment } from './day-line';

/**
 * Jam di hari contoh, ditentukan letak gulir. Disimpan di luar state React supaya menggulir hanya
 * merender ulang tulisan yang benar-benar berubah, bukan seluruh halaman.
 */
export interface DayClock {
  get: () => number;
  set: (minutes: number) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createDayClock(start: number = STOPS[0].at): DayClock {
  let current = start;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set(minutes) {
      if (minutes === current) return;
      current = minutes;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const DayClockContext = createContext<DayClock>(createDayClock());

/** `select` mengembalikan angka atau teks, jadi komponen hanya dirender saat hasilnya berganti. */
export function useDayTime<T extends string | number | boolean>(select: (minutes: number) => T): T {
  const clock = useContext(DayClockContext);
  return useSyncExternalStore(clock.subscribe, () => select(clock.get()));
}

/**
 * Menyetel jam menurut letak jarum di garis. Letaknya diukur dari layar, bukan dihitung dari tinggi
 * jendela, karena bilah alamat browser HP muncul dan hilang saat digulir.
 */
export function useDayScroll(
  track: RefObject<HTMLElement | null>,
  needle: RefObject<HTMLElement | null>,
): DayClock {
  const [clock] = useState(createDayClock);

  useEffect(() => {
    const line = track.current;
    const mark = needle.current;
    if (!line || !mark) return;
    let segments: Segment[] = [];
    let frame = 0;

    const read = () => {
      frame = 0;
      const y = mark.getBoundingClientRect().top - line.getBoundingClientRect().top;
      clock.set(minutesAt(segments, y));
    };
    const measure = () => {
      segments = Array.from(line.querySelectorAll<HTMLElement>('[data-from]'), (row) => ({
        top: row.offsetTop,
        bottom: row.offsetTop + row.offsetHeight,
        from: Number(row.dataset.from),
        to: Number(row.dataset.to),
      }));
      read();
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(read);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(line);
    window.addEventListener('scroll', schedule, { passive: true });
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
    };
  }, [clock, track, needle]);

  return clock;
}
