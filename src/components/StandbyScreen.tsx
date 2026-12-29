import { useEffect, useState } from 'react';
import { Camera, Lock, ShieldAlert, X } from 'lucide-react';
import type { Alarm } from '../types/alarm';
import { formatCountdown, getNextAlarmOccurrence } from '../lib/alarmScheduler';
import { formatMissionSummary } from '../lib/missionMeta';
import { Button } from './ui/Button';
import { MissionIcon } from './ui/MissionIcon';
import { MoveWakeSun } from './ui/MoveWakeSun';

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

export interface StandbyScreenProps {
  alarms: readonly Alarm[];
  now: Date;
  onExit: () => void;
  onOpenCameraCheck: () => void;
  onUnlockAudio: () => Promise<void>;
}

export function StandbyScreen({
  alarms,
  now,
  onExit,
  onOpenCameraCheck,
  onUnlockAudio,
}: StandbyScreenProps) {
  const [wakeLockStatus, setWakeLockStatus] = useState<'requesting' | 'active' | 'unsupported'>(
    'requesting',
  );

  useEffect(() => {
    void onUnlockAudio();

    let sentinel: WakeLockSentinelLike | null = null;
    let active = true;

    async function requestWakeLock() {
      const navWithLock = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (!navWithLock.wakeLock) {
        if (active) setWakeLockStatus('unsupported');
        return;
      }

      try {
        sentinel = await navWithLock.wakeLock.request('screen');
        if (active) setWakeLockStatus('active');
      } catch {
        if (active) setWakeLockStatus('unsupported');
      }
    }

    void requestWakeLock();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => undefined);
      }
    };
  }, [onUnlockAudio]);

  const nextOccurrence = getNextAlarmOccurrence(alarms, now);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  return (
    <div className="safe-top safe-bottom flex min-h-dvh flex-col justify-between bg-[#050811] px-5 text-[#CBD5E1]">
      <header className="mx-auto flex w-full max-w-xl items-center justify-between pt-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#94A3B8]">
          <MoveWakeSun size={26} mood="sleepy" />
          <span>Mode Standby Meja Tidur</span>
        </div>
        <button
          type="button"
          onClick={onExit}
          aria-label="Keluar dari Mode Standby"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#28344D] bg-[#0F1626] px-3.5 text-xs font-bold text-[#CBD5E1] hover:bg-[#1B2438]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col items-center py-8 text-center">
        <p className="tabular-nums text-[clamp(4.5rem,20vw,7.5rem)] leading-none font-extrabold tracking-tight text-[#E2E8F0]">
          {hh}:{mm}
        </p>
        <p className="tabular-nums mt-2 text-lg font-bold text-[#64748B]">{ss}</p>

        <div className="mt-8 w-full max-w-sm rounded-3xl border border-[#1E293B] bg-[#0D1322] p-5">
          {nextOccurrence ? (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--mw-sky)]">
                Alarm Aktif Berikutnya
              </p>
              <p className="tabular-nums text-2xl font-extrabold text-[#F1F5F9]">
                {nextOccurrence.alarm.time} ({formatCountdown(nextOccurrence.remainingMs)})
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#94A3B8]">
                <MissionIcon type={nextOccurrence.alarm.missionType} size={15} />
                <span>
                  {formatMissionSummary(
                    nextOccurrence.alarm.missionType,
                    nextOccurrence.alarm.missionTarget,
                  )}
                </span>
              </p>
            </div>
          ) : (
            <p className="text-sm font-semibold text-[#94A3B8]">
              Tidak ada alarm aktif. Kembali ke dashboard untuk menyalakan alarm.
            </p>
          )}
        </div>

        <div
          role="status"
          className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-[#1E293B] bg-[#0D1322] px-4 py-2.5 text-xs font-semibold text-[#94A3B8]"
        >
          {wakeLockStatus === 'active' ? (
            <>
              <Lock className="h-4 w-4 text-[var(--mw-emerald)]" aria-hidden="true" />
              <span>Layar dijaga tetap menyala (Wake Lock aktif) dan audio siap berbunyi.</span>
            </>
          ) : wakeLockStatus === 'unsupported' ? (
            <>
              <ShieldAlert className="h-4 w-4 text-[var(--mw-sun)]" aria-hidden="true" />
              <span>Browser belum mendukung Wake Lock. Biarkan layar tetap terbuka agar alarm berbunyi tepat waktu.</span>
            </>
          ) : (
            <span>Mengaktifkan Wake Lock dan menyiapkan audio alarm...</span>
          )}
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-center gap-3 pb-3">
        <Button variant="secondary" onClick={onOpenCameraCheck}>
          <Camera className="h-4 w-4" aria-hidden="true" />
          <span>Cek Posisi Kamera</span>
        </Button>
        <Button variant="ghost" onClick={onExit}>
          Kembali ke Dashboard
        </Button>
      </footer>
    </div>
  );
}
