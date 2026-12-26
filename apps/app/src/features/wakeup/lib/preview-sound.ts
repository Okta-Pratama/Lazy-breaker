import { toneLoop } from '@lazy-breaker/core';

let stopLast: (() => void) | null = null;

/** Memutar contoh suara alarm di browser atau komputer. `false` = tidak bisa diputar di sini. */
export function previewSound(sound: string, volumePercent: number, seconds = 3): boolean {
  stopLast?.();
  stopLast = null;
  if (typeof AudioContext === 'undefined') return false;
  const audio = new AudioContext();
  const samples = toneLoop(sound, audio.sampleRate);
  const buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
  buffer.getChannelData(0).set(samples);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const gain = audio.createGain();
  // Seperempat: cukup untuk mengenali suaranya tanpa mengagetkan orang yang memakai earphone.
  gain.gain.value = (volumePercent / 100) * 0.25;
  source.connect(gain).connect(audio.destination);
  const stop = () => {
    source.onended = null;
    void audio.close();
  };
  source.onended = stop;
  source.start();
  source.stop(audio.currentTime + seconds);
  stopLast = stop;
  return true;
}
