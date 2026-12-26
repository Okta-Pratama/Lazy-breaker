/**
 * Lima suara alarm bawaan dari rumus yang sama dengan `ToneSynth.kt`, supaya bisa didengarkan juga
 * dari web dan komputer. Bila rumus di sana berubah, ubah juga di sini.
 */
export const TONE_SOUNDS = [
  'builtin:loud_1',
  'builtin:loud_2',
  'builtin:loud_3',
  'builtin:loud_4',
  'builtin:loud_5',
] as const;

const TURN = 2 * Math.PI;

/** Fasenya diteruskan antarsampel, jadi frekuensi boleh berubah tanpa bunyi "klik". */
function oscillator(sampleRate: number): (frequency: number) => number {
  let phase = 0;
  return (frequency) => {
    const value = Math.sin(phase);
    phase = (phase + (TURN * frequency) / sampleRate) % TURN;
    return value;
  };
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value));
/** Gelombang kotak yang dihaluskan: lebih tajam terdengar daripada sinus. */
const square = (value: number) => clamp(value * 4);

/** Panjang satu putaran (detik) dan bentuk gelombangnya pada detik ke-`t`. */
function voice(sound: string, sampleRate: number): [number, (t: number) => number] {
  const a = oscillator(sampleRate);
  const b = oscillator(sampleRate);
  switch (sound) {
    // Bel cepat: ketukan yang meluruh, lalu jeda.
    case 'builtin:loud_2':
      return [
        0.2,
        (t) => {
          const v = a(880) * Math.exp(-t * 18) + 0.4 * b(1_760) * Math.exp(-t * 25);
          return t > 0.12 ? 0 : v;
        },
      ];
    // Klakson: dua nada bersamaan, lalu jeda.
    case 'builtin:loud_3':
      return [
        0.6,
        (t) => {
          const v = 0.45 * (square(a(220)) + square(b(277.18)));
          return t > 0.4 ? 0 : v;
        },
      ];
    // Alarm digital: empat bip, lalu jeda.
    case 'builtin:loud_4':
      return [
        1,
        (t) => {
          const v = 0.7 * square(a(2_000));
          return t < 0.6 && t % 0.15 < 0.08 ? v : 0;
        },
      ];
    // Nada naik.
    case 'builtin:loud_5':
      return [3, (t) => a(400 + 400 * t)];
    // Sirene: naik turun 600–1200 Hz.
    default:
      return [1, (t) => a(900 - 300 * Math.cos(TURN * t))];
  }
}

/** Satu putaran suara, nilainya -1 sampai 1; diulang terus oleh pemutarnya. */
export function toneLoop(sound: string, sampleRate: number): Float32Array {
  const [seconds, wave] = voice(sound, sampleRate);
  const length = Math.floor(seconds * sampleRate);
  const fade = sampleRate * 0.005;
  return Float32Array.from({ length }, (_, i) => {
    const edge = Math.min(1, Math.min(i, length - 1 - i) / fade);
    return clamp(wave(i / sampleRate)) * edge;
  });
}
