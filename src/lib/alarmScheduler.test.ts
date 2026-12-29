import { describe, expect, it } from 'vitest';
import type { Alarm } from '../types/alarm';
import {
  findDueAlarm,
  formatCountdown,
  formatRepeatDays,
  getNextAlarmOccurrence,
  getNextTriggerDate,
  makeTriggerKey,
} from './alarmScheduler';

const baseAlarm: Alarm = {
  id: 'a1',
  time: '07:09',
  label: 'Pagi',
  enabled: true,
  repeatDays: [],
  missionType: 'dance',
  missionTarget: 15,
  soundId: 'builtin:sunrise-chime',
  createdAt: 1,
};

describe('alarmScheduler', () => {
  it('computes next trigger today if time is still ahead, or tomorrow if passed', () => {
    const before = new Date(2026, 11, 29, 6, 30, 0);
    const triggerToday = getNextTriggerDate(baseAlarm, before);
    expect(triggerToday.getDate()).toBe(29);
    expect(triggerToday.getHours()).toBe(7);
    expect(triggerToday.getMinutes()).toBe(9);

    const after = new Date(2026, 11, 29, 7, 10, 0);
    const triggerTomorrow = getNextTriggerDate(baseAlarm, after);
    expect(triggerTomorrow.getDate()).toBe(30);
    expect(triggerTomorrow.getHours()).toBe(7);
    expect(triggerTomorrow.getMinutes()).toBe(9);
  });

  it('respects repeatDays across week boundaries', () => {
    // 2026-12-29 is Tuesday (day 2)
    const now = new Date(2026, 11, 29, 8, 0, 0);
    const mondayOnly: Alarm = { ...baseAlarm, repeatDays: [1] };
    const next = getNextTriggerDate(mondayOnly, now);
    expect(next.getDay()).toBe(1);
    expect(next.getDate()).toBe(4);
    expect(next.getMonth()).toBe(0);
    expect(next.getFullYear()).toBe(2027);
  });

  it('finds the closest enabled alarm across multiple alarms', () => {
    const now = new Date(2026, 11, 29, 6, 0, 0);
    const alarms: Alarm[] = [
      { ...baseAlarm, id: 'disabled', time: '06:05', enabled: false },
      { ...baseAlarm, id: 'later', time: '08:00', enabled: true },
      { ...baseAlarm, id: 'soonest', time: '06:45', enabled: true },
    ];
    const next = getNextAlarmOccurrence(alarms, now);
    expect(next?.alarm.id).toBe('soonest');
    expect(next?.remainingMs).toBe(45 * 60 * 1000);
  });

  it('triggers due alarm once per minute key and ignores already triggered keys', () => {
    const atDue = new Date(2026, 11, 29, 7, 9, 5);
    const triggered = new Set<string>();

    const due = findDueAlarm([baseAlarm], atDue, triggered);
    expect(due?.id).toBe('a1');

    triggered.add(makeTriggerKey('a1', atDue));
    expect(findDueAlarm([baseAlarm], atDue, triggered)).toBeNull();
  });

  it('formats countdown and repeat day labels cleanly in Bahasa Indonesia', () => {
    expect(formatCountdown(2 * 3600_000 + 15 * 60_000 + 5_000)).toBe('2j 15m 05d');
    expect(formatCountdown(26 * 3600_000 + 5 * 60_000)).toBe('1h 2j 05m');
    expect(formatRepeatDays([])).toBe('Sekali');
    expect(formatRepeatDays([0, 1, 2, 3, 4, 5, 6])).toBe('Setiap hari');
    expect(formatRepeatDays([1, 2, 3, 4, 5])).toBe('Hari kerja');
    expect(formatRepeatDays([0, 6])).toBe('Akhir pekan');
    expect(formatRepeatDays([1, 3, 5])).toBe('Sen, Rab, Jum');
  });
});
