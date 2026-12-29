import { describe, expect, it, vi } from 'vitest';
import type { Alarm } from '../types/alarm';
import {
  createNativeAlarmBridge,
  type MoveWakeAlarmPluginApi,
} from './nativeAlarmBridge';

function createMockPlugin(): MoveWakeAlarmPluginApi {
  return {
    scheduleAlarm: vi.fn().mockResolvedValue({ scheduled: true, exact: true }),
    cancelAlarm: vi.fn().mockResolvedValue(undefined),
    stopRinging: vi.fn().mockResolvedValue(undefined),
    getPendingTriggeredAlarm: vi.fn().mockResolvedValue({ alarmId: 'alarm-1' }),
    checkPermissionsStatus: vi.fn().mockResolvedValue({
      exactAlarmGranted: true,
      cameraGranted: true,
      notificationGranted: true,
    }),
    requestAppPermissions: vi.fn().mockResolvedValue(undefined),
    openExactAlarmSettings: vi.fn().mockResolvedValue(undefined),
    addListener: vi.fn().mockResolvedValue({ remove: vi.fn().mockResolvedValue(undefined) }),
  };
}

const sampleAlarms: Alarm[] = [
  {
    id: 'alarm-1',
    time: '06:30',
    label: 'Pagi',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5],
    missionType: 'dance',
    missionTarget: 15,
    soundId: 'builtin:sunrise-chime',
    createdAt: 1,
  },
  {
    id: 'alarm-2',
    time: '08:00',
    label: 'Nonaktif',
    enabled: false,
    repeatDays: [],
    missionType: 'squat',
    missionTarget: 10,
    soundId: 'builtin:classic-bell',
    createdAt: 2,
  },
];

describe('nativeAlarmBridge', () => {
  it('safely no-ops when running in a standard web browser', async () => {
    const plugin = createMockPlugin();
    const bridge = createNativeAlarmBridge({ isNative: () => false, plugin });

    expect(bridge.isNativeAndroid()).toBe(false);
    await bridge.syncAlarms(sampleAlarms);
    await bridge.stopNativeRinging();
    expect(await bridge.consumePendingTriggeredAlarmId()).toBeNull();
    expect(await bridge.checkPermissions()).toBeNull();

    expect(plugin.scheduleAlarm).not.toHaveBeenCalled();
    expect(plugin.cancelAlarm).not.toHaveBeenCalled();
  });

  it('schedules enabled alarms, cancels disabled/deleted alarms, and consumes triggered alarm on Android native', async () => {
    const plugin = createMockPlugin();
    const bridge = createNativeAlarmBridge({ isNative: () => true, plugin });
    const now = new Date(2026, 11, 29, 6, 0, 0);

    await bridge.syncAlarms(sampleAlarms, now);
    expect(plugin.scheduleAlarm).toHaveBeenCalledTimes(1);
    expect(plugin.scheduleAlarm).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'alarm-1', time: '06:30', label: 'Pagi' }),
    );
    expect(plugin.cancelAlarm).toHaveBeenCalledWith({ id: 'alarm-2' });

    // Removing alarm-1 cancels it natively
    await bridge.syncAlarms([sampleAlarms[1]!], now);
    expect(plugin.cancelAlarm).toHaveBeenCalledWith({ id: 'alarm-1' });

    expect(await bridge.consumePendingTriggeredAlarmId()).toBe('alarm-1');
    await bridge.stopNativeRinging();
    expect(plugin.stopRinging).toHaveBeenCalledTimes(1);
  });
});
