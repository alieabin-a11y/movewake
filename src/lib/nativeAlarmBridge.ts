import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { Alarm } from '../types/alarm';
import { getNextTriggerDate } from './alarmScheduler';

export interface NativePermissionsStatus {
  exactAlarmGranted: boolean;
  cameraGranted: boolean;
  notificationGranted: boolean;
}

export interface MoveWakeAlarmPluginApi {
  scheduleAlarm(options: {
    id: string;
    triggerAtMillis: number;
    label: string;
    time: string;
  }): Promise<{ scheduled: boolean; exact: boolean }>;
  cancelAlarm(options: { id: string }): Promise<void>;
  stopRinging(): Promise<void>;
  getPendingTriggeredAlarm(): Promise<{ alarmId: string | null }>;
  checkPermissionsStatus(): Promise<NativePermissionsStatus>;
  requestAppPermissions(): Promise<void>;
  openExactAlarmSettings(): Promise<void>;
  addListener(
    eventName: 'alarmTriggered',
    listenerFunc: (data: { alarmId: string }) => void,
  ): Promise<PluginListenerHandle>;
}

const MoveWakeAlarmNative = registerPlugin<MoveWakeAlarmPluginApi>('MoveWakeAlarm');

export interface NativeAlarmBridgeDeps {
  isNative?: () => boolean;
  plugin?: MoveWakeAlarmPluginApi;
}

export function createNativeAlarmBridge(deps: NativeAlarmBridgeDeps = {}) {
  const isNativeFn =
    deps.isNative ??
    (() => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android');
  const plugin = deps.plugin ?? MoveWakeAlarmNative;
  const knownIds = new Set<string>();

  return {
    isNativeAndroid(): boolean {
      return isNativeFn();
    },

    async syncAlarms(alarms: readonly Alarm[], now = new Date()): Promise<void> {
      if (!isNativeFn()) return;

      const currentIds = new Set(alarms.map((a) => a.id));
      for (const oldId of knownIds) {
        if (!currentIds.has(oldId)) {
          await plugin.cancelAlarm({ id: oldId }).catch(() => undefined);
          knownIds.delete(oldId);
        }
      }

      for (const alarm of alarms) {
        knownIds.add(alarm.id);
        if (alarm.enabled) {
          const triggerDate = getNextTriggerDate(alarm, now);
          await plugin
            .scheduleAlarm({
              id: alarm.id,
              triggerAtMillis: triggerDate.getTime(),
              label: alarm.label,
              time: alarm.time,
            })
            .catch(() => undefined);
        } else {
          await plugin.cancelAlarm({ id: alarm.id }).catch(() => undefined);
        }
      }
    },

    async stopNativeRinging(): Promise<void> {
      if (!isNativeFn()) return;
      await plugin.stopRinging().catch(() => undefined);
    },

    async consumePendingTriggeredAlarmId(): Promise<string | null> {
      if (!isNativeFn()) return null;
      try {
        const res = await plugin.getPendingTriggeredAlarm();
        return res.alarmId || null;
      } catch {
        return null;
      }
    },

    async checkPermissions(): Promise<NativePermissionsStatus | null> {
      if (!isNativeFn()) return null;
      try {
        return await plugin.checkPermissionsStatus();
      } catch {
        return null;
      }
    },

    async requestAppPermissions(): Promise<void> {
      if (!isNativeFn()) return;
      await plugin.requestAppPermissions().catch(() => undefined);
    },

    async openExactAlarmSettings(): Promise<void> {
      if (!isNativeFn()) return;
      await plugin.openExactAlarmSettings().catch(() => undefined);
    },

    async subscribeTriggered(onTrigger: (alarmId: string) => void): Promise<() => void> {
      if (!isNativeFn()) return () => undefined;
      try {
        const handle = await plugin.addListener('alarmTriggered', (data) => {
          if (data?.alarmId) {
            onTrigger(data.alarmId);
          }
        });
        return () => {
          void handle.remove();
        };
      } catch {
        return () => undefined;
      }
    },
  };
}

export const nativeAlarmBridge = createNativeAlarmBridge();
