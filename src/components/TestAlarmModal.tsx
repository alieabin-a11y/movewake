import { useEffect, useId } from 'react';
import { Play, X } from 'lucide-react';
import {
  DEFAULT_MISSION_TARGET,
  type Alarm,
  type MissionType,
} from '../types/alarm';
import { DEFAULT_SOUND_ID } from '../lib/builtinSounds';
import { ALL_MISSIONS, formatMissionSummary } from '../lib/missionMeta';
import { MissionIcon } from './ui/MissionIcon';

export interface TestAlarmModalProps {
  open: boolean;
  alarms: readonly Alarm[];
  onClose: () => void;
  onStartTestAlarm: (alarm: Alarm, startInFallback?: boolean) => void;
}

export function TestAlarmModal({
  open,
  alarms,
  onClose,
  onStartTestAlarm,
}: TestAlarmModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function triggerQuickMission(missionType: MissionType, fallback = false) {
    const firstSound = alarms[0]?.soundId ?? DEFAULT_SOUND_ID;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    onStartTestAlarm(
      {
        id: `test-${missionType}-${Date.now()}`,
        time: `${hh}:${mm}`,
        label: fallback ? 'Tes Mode Darurat' : `Tes ${missionType}`,
        enabled: true,
        repeatDays: [],
        missionType,
        missionTarget: DEFAULT_MISSION_TARGET[missionType],
        soundId: firstSound,
        createdAt: Date.now(),
      },
      fallback,
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="safe-bottom max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[var(--mw-border-subtle)] bg-[var(--mw-surface)] sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-[var(--mw-border-subtle)] px-5 py-4">
          <div>
            <h2 id={titleId} className="text-lg font-extrabold text-[var(--mw-text-primary)]">
              Tes Alarm Sekarang
            </h2>
            <p className="text-xs text-[var(--mw-text-muted)]">
              Langsung uji bunyi alarm dan tantangan tanpa menunggu jamnya.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup menu tes alarm"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mw-border-subtle)] text-[var(--mw-text-secondary)] hover:bg-[var(--mw-surface-elevated)] hover:text-[var(--mw-text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="space-y-5 p-5">
          {alarms.length > 0 && (
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--mw-text-secondary)]">
                Tes dari Alarm Tersimpan
              </h3>
              <div className="space-y-2">
                {alarms.map((alarm) => (
                  <button
                    key={alarm.id}
                    type="button"
                    onClick={() => onStartTestAlarm(alarm, false)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-[var(--mw-border-subtle)] bg-[var(--mw-bg)]/80 px-4 py-3 text-left transition-colors hover:border-[var(--mw-sky)] hover:bg-[var(--mw-surface-elevated)]"
                  >
                    <div>
                      <p className="tabular-nums text-lg font-extrabold text-[var(--mw-text-primary)]">
                        {alarm.time}
                        {alarm.label ? (
                          <span className="ml-2 text-sm font-semibold text-[var(--mw-text-secondary)]">
                            {alarm.label}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-[var(--mw-text-muted)]">
                        {formatMissionSummary(alarm.missionType, alarm.missionTarget)}
                      </p>
                    </div>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--mw-sun)] text-[var(--mw-sun-ink)]">
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--mw-text-secondary)]">
              Uji Cepat per Misi
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ALL_MISSIONS.map((mission) => (
                <button
                  key={mission.type}
                  type="button"
                  onClick={() => triggerQuickMission(mission.type, false)}
                  className="flex min-h-13 items-center gap-3 rounded-2xl border border-[var(--mw-border-control)] bg-[var(--mw-surface-elevated)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--mw-sun)]"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--mw-bg)] text-[var(--mw-sky)]">
                    <MissionIcon type={mission.type} size={20} />
                  </span>
                  <span className="block">
                    <span className="block text-sm font-extrabold text-[var(--mw-text-primary)]">
                      {mission.shortLabel}
                    </span>
                    <span className="block text-xs text-[var(--mw-text-muted)]">
                      {DEFAULT_MISSION_TARGET[mission.type]} {mission.unit}
                    </span>
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => triggerQuickMission('dance', true)}
                className="flex min-h-13 items-center gap-3 rounded-2xl border border-[var(--mw-border-control)] bg-[var(--mw-surface-elevated)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--mw-coral)] sm:col-span-2"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--mw-bg)] text-[var(--mw-coral-soft)]">
                  <MissionIcon type="emergency" size={20} />
                </span>
                <span className="block">
                  <span className="block text-sm font-extrabold text-[var(--mw-text-primary)]">
                    Mode Darurat (Non-Kamera)
                  </span>
                  <span className="block text-xs text-[var(--mw-text-muted)]">
                    Uji tantangan 3 soal matematika dan tap urutan angka 1 sampai 9
                  </span>
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
