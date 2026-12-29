import { useCallback, useEffect, useState } from 'react';
import { Camera, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { Alarm } from '../types/alarm';
import { formatMissionSummary, MISSION_META } from '../lib/missionMeta';
import { CameraMissionView } from './CameraMissionView';
import { EmergencyFallbackView } from './EmergencyFallbackView';
import { Button } from './ui/Button';
import { MissionDemoGuide } from './ui/MissionDemoGuide';
import { MoveWakeSun } from './ui/MoveWakeSun';

type FlowStage = 'ringing_prompt' | 'camera_mission' | 'emergency_fallback' | 'completed';

export interface AlarmFlowProps {
  alarm: Alarm;
  now: Date;
  startInFallback?: boolean;
  onStartAlarmSound: (soundId: string) => Promise<void>;
  onSetDucking: (active: boolean) => void;
  onStopAlarmSound: () => void;
  onPlayCelebration: () => Promise<void>;
  onDone: () => void;
}

export function AlarmFlow({
  alarm,
  now,
  startInFallback = false,
  onStartAlarmSound,
  onSetDucking,
  onStopAlarmSound,
  onPlayCelebration,
  onDone,
}: AlarmFlowProps) {
  const [stage, setStage] = useState<FlowStage>(
    startInFallback ? 'emergency_fallback' : 'ringing_prompt',
  );
  const [fallbackReason, setFallbackReason] = useState<string>(
    startInFallback ? 'Mode tes tantangan darurat non-kamera.' : '',
  );

  useEffect(() => {
    void onStartAlarmSound(alarm.soundId);
    return () => {
      onStopAlarmSound();
    };
  }, [alarm.soundId, onStartAlarmSound, onStopAlarmSound]);

  const handleComplete = useCallback(() => {
    onStopAlarmSound();
    void onPlayCelebration();
    setStage('completed');
  }, [onStopAlarmSound, onPlayCelebration]);

  const handleFallbackRequested = useCallback(
    (reason: string) => {
      onSetDucking(false);
      setFallbackReason(reason);
      setStage('emergency_fallback');
    },
    [onSetDucking],
  );

  const meta = MISSION_META[alarm.missionType];

  if (stage === 'ringing_prompt') {
    return (
      <div className="safe-top safe-bottom flex min-h-dvh flex-col items-center justify-between bg-[var(--mw-bg)] px-6 py-10 text-center text-[var(--mw-text-primary)]">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[var(--mw-sky)]">
            {alarm.label || 'Alarm MoveWake Berbunyi'}
          </p>
          <p className="tabular-nums text-6xl font-extrabold tracking-tight text-[var(--mw-text-primary)]">
            {alarm.time}
          </p>
        </div>

        <div className="flex max-w-sm flex-col items-center gap-5">
          <MoveWakeSun size={120} mood="wake" animate label="Matahari MoveWake membangunkanmu" />
          <h1 className="text-2xl leading-snug font-extrabold text-[var(--mw-sun-bright)]">
            {meta.promptHeadline}
          </h1>
          <p className="text-sm font-semibold text-[var(--mw-text-secondary)]">
            {meta.promptSubtext}
          </p>
          <p className="rounded-2xl border border-[var(--mw-border-subtle)] bg-[var(--mw-surface)] px-4 py-2 text-xs font-extrabold text-[var(--mw-sky)]">
            Misi: {formatMissionSummary(alarm.missionType, alarm.missionTarget)}
          </p>
          {(alarm.missionType === 'squat' || alarm.missionType === 'jumping_jack') && (
            <div className="w-full">
              <MissionDemoGuide missionType={alarm.missionType} />
            </div>
          )}
        </div>

        <div className="w-full max-w-sm space-y-2.5">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => setStage('camera_mission')}
          >
            <Camera className="h-5 w-5" aria-hidden="true" />
            <span>Mulai Tantangan Kamera</span>
          </Button>
          <Button
            variant="ghost"
            className="w-full text-xs"
            onClick={() =>
              handleFallbackRequested('Kamu memilih Mode Darurat tanpa kamera.')
            }
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>Kamera sedang tidak bisa dipakai?</span>
          </Button>
        </div>
      </div>
    );
  }

  if (stage === 'camera_mission') {
    return (
      <CameraMissionView
        alarm={alarm}
        now={now}
        onActiveMotionChange={onSetDucking}
        onComplete={handleComplete}
        onFallbackRequested={handleFallbackRequested}
      />
    );
  }

  if (stage === 'emergency_fallback') {
    return (
      <EmergencyFallbackView
        reasonText={fallbackReason}
        onComplete={handleComplete}
        onRetryCamera={() => setStage('camera_mission')}
      />
    );
  }

  return (
    <div className="safe-top safe-bottom flex min-h-dvh flex-col items-center justify-center bg-[var(--mw-bg)] px-6 text-center text-[var(--mw-text-primary)]">
      <div className="flex max-w-sm flex-col items-center gap-5">
        <MoveWakeSun size={128} mood="celebrate" animate label="Matahari MoveWake tersenyum lebar" />
        <div className="inline-flex items-center gap-2 rounded-2xl bg-[#0B2A20] px-4 py-1.5 text-xs font-extrabold text-[var(--mw-emerald)]">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>Alarm Berhasil Dimatikan</span>
        </div>
        <h1 className="text-3xl font-extrabold text-[var(--mw-text-primary)]">
          Gokil, melek juga akhirnya! Selamat pagi.
        </h1>
        <p className="text-sm font-semibold text-[var(--mw-text-secondary)]">
          Misi {formatMissionSummary(alarm.missionType, alarm.missionTarget)} tuntas. Semangat jalani hari!
        </p>
        <Button variant="sky" size="lg" className="mt-2 w-full" onClick={onDone}>
          Kembali ke Dashboard
        </Button>
      </div>
    </div>
  );
}
