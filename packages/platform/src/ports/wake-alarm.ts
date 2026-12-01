// Tipe di file ini diperjelas di Fase 8.
export interface WakePermissions {
  exactAlarm: boolean;
  fullScreenIntent: boolean;
  camera: boolean;
  notifications: boolean;
}

export interface ResolvedAlarm {
  alarmId: string;
  /** Waktu bunyi, ISO UTC (hasil resolveAlarmTimes di core). */
  at: string;
  challenge: string;
}

export interface WakeLogRecord {
  id: string;
  alarmId: string;
  at: string;
  result: string;
}

// Wake Up (Android saja)
export interface WakeAlarmPort {
  isSupported(): boolean;
  getPermissionStatus(): Promise<WakePermissions>; // exactAlarm, fullScreenIntent, camera, notifications
  openPermissionSettings(p: keyof WakePermissions): Promise<void>;
  /** Jadwalkan ulang SEMUA alarm untuk N hari ke depan (hasil resolveAlarmTimes di core). */
  replaceSchedule(items: ResolvedAlarm[]): Promise<void>;
  testRing(alarmId: string): Promise<void>;
  pullLogs(sinceIso: string): Promise<WakeLogRecord[]>;
}
