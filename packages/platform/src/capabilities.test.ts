import { describe, expect, it } from 'vitest';
import { capabilitiesFor, platformsWith } from './capabilities';

describe('platformsWith', () => {
  it('Wake Up hanya ada di Android', () => {
    expect(platformsWith('wakeUp')).toEqual(['android']);
  });

  it('Lazy Guard ada di Android dan Windows', () => {
    expect(platformsWith('appGuard')).toEqual(['android', 'desktop']);
  });
});

describe('capabilitiesFor', () => {
  it('web tidak punya kemampuan perangkat apa pun', () => {
    expect(capabilitiesFor('web')).toEqual({
      backgroundNotifications: false,
      appGuard: false,
      wakeUp: false,
      idleDetection: false,
      fileSystem: false,
    });
  });

  it('android punya Guard dan Wake Up, tanpa deteksi idle', () => {
    expect(capabilitiesFor('android')).toEqual({
      backgroundNotifications: true,
      appGuard: true,
      wakeUp: true,
      idleDetection: false,
      fileSystem: true,
    });
  });

  it('desktop punya Guard dan deteksi idle, tanpa Wake Up', () => {
    expect(capabilitiesFor('desktop')).toEqual({
      backgroundNotifications: true,
      appGuard: true,
      wakeUp: false,
      idleDetection: true,
      fileSystem: true,
    });
  });
});
