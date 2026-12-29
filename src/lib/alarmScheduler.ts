import type { Alarm } from '../types/alarm';

const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

export interface NextAlarmOccurrence {
  alarm: Alarm;
  triggerDate: Date;
  remainingMs: number;
}

export function parseAlarmTime(time: string): { hours: number; minutes: number } {
  const [hStr = '7', mStr = '0'] = time.split(':');
  return {
    hours: Number.parseInt(hStr, 10),
    minutes: Number.parseInt(mStr, 10),
  };
}

export function getNextTriggerDate(alarm: Alarm, now: Date): Date {
  const { hours, minutes } = parseAlarmTime(alarm.time);
  const candidate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0,
    0,
  );

  if (alarm.repeatDays.length === 0) {
    if (candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  }

  for (let offset = 0; offset <= 7; offset += 1) {
    const check = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      hours,
      minutes,
      0,
      0,
    );
    if (alarm.repeatDays.includes(check.getDay()) && check.getTime() > now.getTime()) {
      return check;
    }
  }

  candidate.setDate(candidate.getDate() + 7);
  return candidate;
}

export function getNextAlarmOccurrence(
  alarms: readonly Alarm[],
  now: Date,
): NextAlarmOccurrence | null {
  let closest: NextAlarmOccurrence | null = null;

  for (const alarm of alarms) {
    if (!alarm.enabled) continue;
    const triggerDate = getNextTriggerDate(alarm, now);
    const remainingMs = Math.max(0, triggerDate.getTime() - now.getTime());

    if (!closest || remainingMs < closest.remainingMs) {
      closest = { alarm, triggerDate, remainingMs };
    }
  }

  return closest;
}

export function makeTriggerKey(alarmId: string, now: Date): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${alarmId}@${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function findDueAlarm(
  alarms: readonly Alarm[],
  now: Date,
  triggeredKeys: ReadonlySet<string>,
): Alarm | null {
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const currentDay = now.getDay();

  for (const alarm of alarms) {
    if (!alarm.enabled) continue;
    if (alarm.time !== currentTime) continue;
    if (alarm.repeatDays.length > 0 && !alarm.repeatDays.includes(currentDay)) continue;

    const key = makeTriggerKey(alarm.id, now);
    if (triggeredKeys.has(key)) continue;

    return alarm;
  }

  return null;
}

export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}h ${hours}j ${String(minutes).padStart(2, '0')}m`;
  }
  if (hours > 0) {
    return `${hours}j ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}d`;
  }
  return `${minutes}m ${String(seconds).padStart(2, '0')}d`;
}

export function formatRepeatDays(repeatDays: readonly number[]): string {
  if (repeatDays.length === 0) return 'Sekali';
  const sorted = [...new Set(repeatDays)].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Setiap hari';
  if (sorted.length === 5 && sorted.every((d, i) => d === i + 1)) return 'Hari kerja';
  if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) return 'Akhir pekan';
  return sorted.map((day) => DAY_SHORT_ID[day] ?? '').filter(Boolean).join(', ');
}
