import { useReminderSync } from '../lib/use-reminders';

/** Tak terlihat; dipasang sekali di bawah rute terlindungi agar pengingat selalu sinkron. */
export function ReminderSync() {
  useReminderSync();
  return null;
}
