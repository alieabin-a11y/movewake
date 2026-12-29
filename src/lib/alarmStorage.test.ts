import { beforeEach, describe, expect, it } from 'vitest';
import type { Alarm } from '../types/alarm';
import {
  ALARM_STORAGE_KEY,
  createAlarmRecord,
  loadAlarms,
  saveAlarms,
} from './alarmStorage';

describe('alarmStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('seeds a helpful default disabled/enabled starter alarm when storage is empty', () => {
    const alarms = loadAlarms();
    expect(alarms).toHaveLength(1);
    expect(alarms[0]?.time).toBe('06:30');
    expect(alarms[0]?.missionType).toBe('dance');
    expect(alarms[0]?.missionTarget).toBe(15);
  });

  it('persists and reloads valid alarms sorted by time', () => {
    const first = createAlarmRecord({
      time: '08:15',
      label: 'Kerja',
      repeatDays: [1, 2, 3, 4, 5],
      missionType: 'squat',
      missionTarget: 10,
      soundId: 'builtin:energetic-beat',
    });
    const second = createAlarmRecord({
      time: '05:45',
      label: 'Subuh & Lari',
      repeatDays: [],
      missionType: 'dance',
      missionTarget: 30,
      soundId: 'builtin:sunrise-chime',
    });

    saveAlarms([first, second]);
    const loaded = loadAlarms();

    expect(loaded).toHaveLength(2);
    expect(loaded[0]?.time).toBe('05:45');
    expect(loaded[1]?.time).toBe('08:15');
  });

  it('recovers safely when localStorage contains malformed JSON or invalid records', () => {
    window.localStorage.setItem(ALARM_STORAGE_KEY, '{not-json');
    expect(loadAlarms()).toHaveLength(1);

    const mixed: unknown[] = [
      { id: 'bad-1', time: '99:99' },
      {
        id: 'ok-1',
        time: '07:09',
        label: 'Bangun Pagi',
        enabled: true,
        repeatDays: [1, 3, 5, 99],
        missionType: 'jumping_jack',
        missionTarget: 15,
        soundId: 'builtin:classic-bell',
        createdAt: 1000,
      } satisfies Partial<Alarm>,
    ];
    window.localStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(mixed));

    const loaded = loadAlarms();
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.id).toBe('ok-1');
    expect(loaded[0]?.repeatDays).toEqual([1, 3, 5]);
  });
});
