import {
  localTimeOf,
  tidyPlan,
  zonedDateTimeToInstant,
  type LocalNow,
  type SyncTableName,
} from '@lazy-breaker/core';
import { runUndoable } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { usePersonalTasks, type PersonalTasks } from '@/features/productivity';
import { useAddEvent, useScheduleContext } from '@/features/schedule';
import { notifyWakeChanged, useAddAlarm } from '@/features/wakeup';
import type { PlanRow } from './thread';

const TABLES: readonly SyncTableName[] = [
  'boards',
  'board_columns',
  'cards',
  'events',
  'wake_alarms',
];

export interface PlanStore {
  columns: PersonalTasks['columns'];
  /** Hari dan jam di zona waktu pengguna, saat dipanggil. */
  now: () => LocalNow & { clock: string };
  /** Simpan semuanya sekaligus, lalu kembalikan fungsi untuk mengurungkan semuanya. */
  save: (rows: readonly PlanRow[]) => Promise<() => Promise<void>>;
}

/** Tugas, jadwal, dan alarm dari percakapan disimpan lewat jalur yang sama dengan formulirnya. */
export function usePlans(): PlanStore | undefined {
  const { db } = useData();
  const timeZone = useScheduleContext()?.timeZone;
  const tasks = usePersonalTasks();
  const addEvent = useAddEvent();
  const addAlarm = useAddAlarm();
  return useMemo(() => {
    if (!timeZone || !tasks || !addEvent || !addAlarm) return undefined;

    const saveRow = async (row: PlanRow) => {
      const { kind, title, day, weekly, time, end } = { ...row, ...tidyPlan(row) };
      if (kind === 'task') {
        const due = day && zonedDateTimeToInstant(day, time ?? '23:59', timeZone).toISOString();
        await tasks.add({ title, dueAt: due }, row.columnId);
      } else if (time === null) throw new Error('jamnya belum ada');
      else if (kind === 'alarm') await addAlarm({ label: title, time, weekly, day });
      else if (day === null || end === null) throw new Error('waktunya belum lengkap');
      else await addEvent({ title, day, weekly, start: time, end });
    };

    return {
      columns: tasks.columns,
      now: () => {
        const { day, minutes } = localTimeOf(new Date(), timeZone);
        const pad = (n: number) => String(n).padStart(2, '0');
        return {
          today: day,
          minutes,
          clock: `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`,
        };
      },
      save: async (rows) => {
        const hasAlarm = rows.some((row) => row.kind === 'alarm');
        const undo = await runUndoable(db, TABLES, Date.now, () =>
          // Satu transaksi: kalau satu gagal, tidak ada yang tersimpan setengah-setengah.
          db.transaction('rw', [...TABLES.map((table) => db.rows(table)), db.outbox], async () => {
            // Tugas baru selalu ditaruh paling atas, jadi yang pertama disimpan terakhir.
            for (const row of [...rows].reverse()) await saveRow(row);
          }),
        );
        if (hasAlarm) notifyWakeChanged();
        return async () => {
          await undo();
          if (hasAlarm) notifyWakeChanged();
        };
      },
    };
  }, [addAlarm, addEvent, db, tasks, timeZone]);
}
