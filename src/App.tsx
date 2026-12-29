import { useCallback, useEffect, useRef, useState } from 'react';
import type { Alarm, CustomAudioTrackMeta } from './types/alarm';
import { AlarmFlow } from './components/AlarmFlow';
import { AlarmFormModal } from './components/AlarmFormModal';
import { CameraCheckScreen } from './components/CameraCheckScreen';
import { Dashboard } from './components/Dashboard';
import { StandbyScreen } from './components/StandbyScreen';
import { TestAlarmModal } from './components/TestAlarmModal';
import { sharedAlarmAudioEngine } from './lib/alarmAudioEngine';
import { findDueAlarm, makeTriggerKey } from './lib/alarmScheduler';
import {
  createAlarmRecord,
  loadAlarms,
  saveAlarms,
  type AlarmDraft,
} from './lib/alarmStorage';
import { DEFAULT_SOUND_ID } from './lib/builtinSounds';
import { defaultCustomAudioStore } from './lib/customAudioStore';
import {
  nativeAlarmBridge,
  type NativePermissionsStatus,
} from './lib/nativeAlarmBridge';

type ActiveScreen = 'dashboard' | 'camera_check' | 'standby' | 'alarm_flow';

export function App() {
  const [alarms, setAlarms] = useState<Alarm[]>(() => loadAlarms());
  const [customTracks, setCustomTracks] = useState<CustomAudioTrackMeta[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());
  const [screen, setScreen] = useState<ActiveScreen>('dashboard');

  const [formOpen, setFormOpen] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<Alarm | null>(null);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [previewingSoundId, setPreviewingSoundId] = useState<string | null>(null);

  const [activeAlarm, setActiveAlarm] = useState<Alarm | null>(null);
  const [startInFallback, setStartInFallback] = useState(false);
  const [nativePerms, setNativePerms] = useState<NativePermissionsStatus | null>(null);

  const triggeredKeysRef = useRef<Set<string>>(new Set());
  const alarmsRef = useRef<Alarm[]>(alarms);
  useEffect(() => {
    alarmsRef.current = alarms;
  }, [alarms]);

  const refreshNativePermissions = useCallback(async () => {
    const status = await nativeAlarmBridge.checkPermissions();
    setNativePerms(status);
  }, []);

  const triggerAlarmById = useCallback((alarmId: string) => {
    const match = alarmsRef.current.find((item) => item.id === alarmId) ?? alarmsRef.current[0];
    if (!match) return;
    setFormOpen(false);
    setTestModalOpen(false);
    setPreviewingSoundId(null);
    setStartInFallback(false);
    setActiveAlarm(match);
    setScreen('alarm_flow');

    if (match.repeatDays.length === 0) {
      setAlarms((prev) =>
        saveAlarms(prev.map((item) => (item.id === match.id ? { ...item, enabled: false } : item))),
      );
    }
  }, []);

  useEffect(() => {
    void defaultCustomAudioStore
      .listTracks()
      .then((tracks) => setCustomTracks(tracks))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!nativeAlarmBridge.isNativeAndroid()) return;
    void nativeAlarmBridge.syncAlarms(alarms);
  }, [alarms]);

  useEffect(() => {
    if (!nativeAlarmBridge.isNativeAndroid()) return;

    void refreshNativePermissions();
    void nativeAlarmBridge.consumePendingTriggeredAlarmId().then((alarmId) => {
      if (alarmId) triggerAlarmById(alarmId);
    });

    let unsub: (() => void) | null = null;
    void nativeAlarmBridge.subscribeTriggered((alarmId) => {
      triggerAlarmById(alarmId);
    }).then((cleanup) => {
      unsub = cleanup;
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshNativePermissions();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      unsub?.();
    };
  }, [refreshNativePermissions, triggerAlarmById]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = new Date();
      setNow(current);

      if (screen === 'alarm_flow') return;
      const due = findDueAlarm(alarms, current, triggeredKeysRef.current);
      if (due) {
        triggeredKeysRef.current.add(makeTriggerKey(due.id, current));
        setFormOpen(false);
        setTestModalOpen(false);
        setPreviewingSoundId(null);
        setStartInFallback(false);
        setActiveAlarm(due);
        setScreen('alarm_flow');

        if (due.repeatDays.length === 0) {
          setAlarms((prev) =>
            saveAlarms(prev.map((item) => (item.id === due.id ? { ...item, enabled: false } : item))),
          );
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [alarms, screen]);

  const handleStopPreview = useCallback(() => {
    sharedAlarmAudioEngine.stop();
    setPreviewingSoundId(null);
  }, []);

  const handlePreviewSound = useCallback(async (soundId: string) => {
    setPreviewingSoundId(soundId);
    await sharedAlarmAudioEngine.previewSound(soundId, 4500, () => {
      setPreviewingSoundId((current) => (current === soundId ? null : current));
    });
  }, []);

  const handleUploadAudio = useCallback(async (file: File) => {
    const meta = await defaultCustomAudioStore.saveFile(file);
    setCustomTracks((prev) => [meta, ...prev]);
    return meta;
  }, []);

  const handleDeleteCustomAudio = useCallback(
    async (id: string) => {
      if (previewingSoundId === id) {
        handleStopPreview();
      }
      await defaultCustomAudioStore.deleteTrack(id);
      setCustomTracks((prev) => prev.filter((item) => item.id !== id));
      setAlarms((prev) =>
        saveAlarms(
          prev.map((alarm) =>
            alarm.soundId === id ? { ...alarm, soundId: DEFAULT_SOUND_ID } : alarm,
          ),
        ),
      );
    },
    [previewingSoundId, handleStopPreview],
  );

  const handleSaveAlarm = useCallback((draft: AlarmDraft, editingId: string | null) => {
    setAlarms((prev) => {
      const updated = editingId
        ? prev.map((alarm) =>
            alarm.id === editingId
              ? {
                  ...alarm,
                  time: draft.time,
                  label: draft.label.trim().slice(0, 48),
                  repeatDays: draft.repeatDays,
                  missionType: draft.missionType,
                  missionTarget: draft.missionTarget,
                  soundId: draft.soundId,
                  enabled: draft.enabled ?? alarm.enabled,
                }
              : alarm,
          )
        : [...prev, createAlarmRecord(draft)];
      return saveAlarms(updated);
    });
    setFormOpen(false);
    setEditingAlarm(null);
  }, []);

  const handleDeleteAlarm = useCallback((alarmId: string) => {
    setAlarms((prev) => saveAlarms(prev.filter((item) => item.id !== alarmId)));
    setFormOpen(false);
    setEditingAlarm(null);
  }, []);

  const handleToggleAlarm = useCallback((alarmId: string, enabled: boolean) => {
    void sharedAlarmAudioEngine.unlock();
    setAlarms((prev) =>
      saveAlarms(prev.map((item) => (item.id === alarmId ? { ...item, enabled } : item))),
    );
  }, []);

  const handleStartTestAlarm = useCallback((alarm: Alarm, fallback = false) => {
    void sharedAlarmAudioEngine.unlock();
    setTestModalOpen(false);
    setPreviewingSoundId(null);
    setStartInFallback(fallback);
    setActiveAlarm(alarm);
    setScreen('alarm_flow');
  }, []);

  const handleStartAlarmSound = useCallback(async (soundId: string) => {
    // Hand off from Android foreground service alarm sound to WebView AudioEngine for smart ducking.
    void nativeAlarmBridge.stopNativeRinging();
    try {
      await sharedAlarmAudioEngine.startAlarm(soundId);
    } catch {
      // Audio playback errors should never block the wakeup challenge UI.
    }
  }, []);

  const handleSetDucking = useCallback((active: boolean) => {
    sharedAlarmAudioEngine.setDucking(active);
  }, []);

  const handleStopAlarmSound = useCallback(() => {
    sharedAlarmAudioEngine.stop();
    void nativeAlarmBridge.stopNativeRinging();
  }, []);

  const handlePlayCelebration = useCallback(async () => {
    await sharedAlarmAudioEngine.playCelebrationChime();
  }, []);

  if (screen === 'alarm_flow' && activeAlarm) {
    return (
      <AlarmFlow
        alarm={activeAlarm}
        now={now}
        startInFallback={startInFallback}
        onStartAlarmSound={handleStartAlarmSound}
        onSetDucking={handleSetDucking}
        onStopAlarmSound={handleStopAlarmSound}
        onPlayCelebration={handlePlayCelebration}
        onDone={() => {
          setActiveAlarm(null);
          setStartInFallback(false);
          setScreen('dashboard');
        }}
      />
    );
  }

  if (screen === 'camera_check') {
    return (
      <CameraCheckScreen
        onBack={() => setScreen('dashboard')}
        onProceedToStandby={() => setScreen('standby')}
      />
    );
  }

  if (screen === 'standby') {
    return (
      <StandbyScreen
        alarms={alarms}
        now={now}
        onExit={() => setScreen('dashboard')}
        onOpenCameraCheck={() => setScreen('camera_check')}
        onUnlockAudio={() => sharedAlarmAudioEngine.unlock()}
      />
    );
  }

  return (
    <>
      <Dashboard
        alarms={alarms}
        customTracks={customTracks}
        now={now}
        nativePermissions={nativePerms}
        onRequestNativePermissions={async () => {
          await nativeAlarmBridge.requestAppPermissions();
          window.setTimeout(() => void refreshNativePermissions(), 600);
        }}
        onOpenExactAlarmSettings={() => void nativeAlarmBridge.openExactAlarmSettings()}
        onAddAlarm={() => {
          setEditingAlarm(null);
          setFormOpen(true);
        }}
        onEditAlarm={(alarm) => {
          setEditingAlarm(alarm);
          setFormOpen(true);
        }}
        onToggleAlarm={handleToggleAlarm}
        onOpenCameraCheck={() => setScreen('camera_check')}
        onOpenStandby={() => {
          void sharedAlarmAudioEngine.unlock();
          setScreen('standby');
        }}
        onOpenTestModal={() => {
          void sharedAlarmAudioEngine.unlock();
          setTestModalOpen(true);
        }}
      />

      <AlarmFormModal
        open={formOpen}
        editingAlarm={editingAlarm}
        customTracks={customTracks}
        previewingSoundId={previewingSoundId}
        onClose={() => {
          setFormOpen(false);
          setEditingAlarm(null);
        }}
        onSave={handleSaveAlarm}
        onDelete={handleDeleteAlarm}
        onUploadAudio={handleUploadAudio}
        onDeleteCustomAudio={handleDeleteCustomAudio}
        onPreviewSound={handlePreviewSound}
        onStopPreview={handleStopPreview}
      />

      <TestAlarmModal
        open={testModalOpen}
        alarms={alarms}
        onClose={() => setTestModalOpen(false)}
        onStartTestAlarm={handleStartTestAlarm}
      />
    </>
  );
}
