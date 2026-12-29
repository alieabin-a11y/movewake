import { Camera, CheckCircle2, Moon, Play, Plus, ShieldAlert, SlidersHorizontal, Volume2 } from 'lucide-react';
import type { Alarm, CustomAudioTrackMeta } from '../types/alarm';
import {
  formatCountdown,
  formatRepeatDays,
  getNextAlarmOccurrence,
} from '../lib/alarmScheduler';
import { getBuiltinSoundById } from '../lib/builtinSounds';
import { formatMissionSummary } from '../lib/missionMeta';
import type { NativePermissionsStatus } from '../lib/nativeAlarmBridge';
import { AlarmToggle } from './ui/AlarmToggle';
import { Button } from './ui/Button';
import { MissionIcon } from './ui/MissionIcon';
import { MoveWakeSun } from './ui/MoveWakeSun';

export interface DashboardProps {
  alarms: readonly Alarm[];
  customTracks: readonly CustomAudioTrackMeta[];
  now: Date;
  nativePermissions?: NativePermissionsStatus | null;
  onRequestNativePermissions?: () => void;
  onOpenExactAlarmSettings?: () => void;
  onAddAlarm: () => void;
  onEditAlarm: (alarm: Alarm) => void;
  onToggleAlarm: (alarmId: string, enabled: boolean) => void;
  onOpenCameraCheck: () => void;
  onOpenStandby: () => void;
  onOpenTestModal: () => void;
}

function resolveSoundLabel(soundId: string, customTracks: readonly CustomAudioTrackMeta[]): string {
  const builtin = getBuiltinSoundById(soundId);
  if (builtin) return builtin.name;
  const custom = customTracks.find((t) => t.id === soundId);
  if (custom) return custom.name;
  return 'Sunrise Chime';
}

export function Dashboard({
  alarms,
  customTracks,
  now,
  nativePermissions,
  onRequestNativePermissions,
  onOpenExactAlarmSettings,
  onAddAlarm,
  onEditAlarm,
  onToggleAlarm,
  onOpenCameraCheck,
  onOpenStandby,
  onOpenTestModal,
}: DashboardProps) {
  const nextOccurrence = getNextAlarmOccurrence(alarms, now);
  const liveClock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const allNativePermsGranted =
    nativePermissions &&
    nativePermissions.exactAlarmGranted &&
    nativePermissions.cameraGranted &&
    nativePermissions.notificationGranted;

  return (
    <div className="safe-top safe-bottom min-h-dvh bg-[var(--mw-bg)] px-4 text-[var(--mw-text-primary)]">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="flex items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-3">
            <MoveWakeSun size={40} />
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[var(--mw-text-primary)]">
                MoveWake
              </h1>
              <p className="text-xs font-semibold text-[var(--mw-text-muted)]">
                Alarm Gerak Kamera
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="tabular-nums text-2xl font-extrabold text-[var(--mw-text-primary)]">
              {liveClock}
            </p>
          </div>
        </header>

        <main className="space-y-6">
          {nativePermissions && (
            <section
              aria-label="Status izin alarm Android"
              className={`rounded-2xl border p-4 ${
                allNativePermsGranted
                  ? 'border-[var(--mw-emerald)]/40 bg-[#0B2A20] text-[#D1FAE5]'
                  : 'border-[var(--mw-sun)]/60 bg-[var(--mw-surface)] text-[var(--mw-text-primary)]'
              }`}
            >
              {allNativePermsGranted ? (
                <div className="flex items-center gap-2.5 text-xs font-bold">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--mw-emerald)]" aria-hidden="true" />
                  <span>
                    Alarm latar belakang Android aktif. Alarm tetap bunyi dan menyalakan layar meski HP terkunci.
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mw-sun)]" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-extrabold">Aktifkan Izin Alarm Android</p>
                      <p className="mt-0.5 text-xs text-[var(--mw-text-secondary)]">
                        Agar alarm bisa berbunyi otomatis saat layar mati atau aplikasi ditutup, aktifkan izin berikut.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(!nativePermissions.cameraGranted || !nativePermissions.notificationGranted) &&
                      onRequestNativePermissions && (
                        <Button variant="primary" onClick={onRequestNativePermissions}>
                          Izinkan Kamera &amp; Notifikasi
                        </Button>
                      )}
                    {!nativePermissions.exactAlarmGranted && onOpenExactAlarmSettings && (
                      <Button variant="sky" onClick={onOpenExactAlarmSettings}>
                        Buka Izin Exact Alarm
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          <section
            aria-label="Hitung mundur alarm berikutnya"
            className="rounded-3xl bg-[var(--mw-sky)] p-5 text-[var(--mw-sky-ink)] sm:p-6"
          >
            {nextOccurrence ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#162B47]">
                      Alarm Berikutnya
                    </p>
                    <p className="tabular-nums mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">
                      {formatCountdown(nextOccurrence.remainingMs)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#09111F]/12 px-3.5 py-2 text-right">
                    <p className="tabular-nums text-xl font-extrabold">
                      {nextOccurrence.alarm.time}
                    </p>
                    <p className="text-xs font-bold text-[#162B47]">
                      {nextOccurrence.alarm.label || formatRepeatDays(nextOccurrence.alarm.repeatDays)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[#162B47]">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#09111F]/10 px-3 py-1.5">
                    <MissionIcon type={nextOccurrence.alarm.missionType} size={15} />
                    <span>
                      {formatMissionSummary(
                        nextOccurrence.alarm.missionType,
                        nextOccurrence.alarm.missionTarget,
                      )}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#09111F]/10 px-3 py-1.5">
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{resolveSoundLabel(nextOccurrence.alarm.soundId, customTracks)}</span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#162B47]">
                  Belum Ada Alarm Aktif
                </p>
                <p className="text-2xl font-extrabold">
                  Nyalakan alarm biar besok gak kesiangan lagi.
                </p>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={onOpenStandby}
                className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#09111F] px-4 py-2.5 text-sm font-extrabold text-[var(--mw-text-primary)] transition-colors hover:bg-[#131F36] active:scale-[0.98]"
              >
                <Moon className="h-4 w-4 text-[var(--mw-sky)]" aria-hidden="true" />
                <span>Mode Standby</span>
              </button>
              <button
                type="button"
                onClick={onOpenCameraCheck}
                className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#09111F]/14 px-4 py-2.5 text-sm font-extrabold text-[#09111F] transition-colors hover:bg-[#09111F]/22 active:scale-[0.98]"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Cek Kamera</span>
              </button>
              <button
                type="button"
                onClick={onOpenTestModal}
                className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#09111F]/14 px-4 py-2.5 text-sm font-extrabold text-[#09111F] transition-colors hover:bg-[#09111F]/22 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Tes Alarm</span>
              </button>
            </div>
          </section>

          <section aria-labelledby="alarm-list-heading" className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="alarm-list-heading"
                className="text-base font-extrabold text-[var(--mw-text-primary)]"
              >
                Daftar Alarm ({alarms.length})
              </h2>
              <Button variant="primary" onClick={onAddAlarm}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tambah Alarm</span>
              </Button>
            </div>

            {alarms.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--mw-border-control)] bg-[var(--mw-surface)] p-7 text-center">
                <MoveWakeSun size={52} mood="sleepy" className="mx-auto" />
                <p className="mt-3 text-base font-extrabold text-[var(--mw-text-primary)]">
                  Daftar alarm masih kosong
                </p>
                <p className="mt-1 text-sm text-[var(--mw-text-secondary)]">
                  Buat alarm pertamamu dan pilih misi joget, squat, jumping jack, atau ikuti pose.
                </p>
                <div className="mt-4">
                  <Button variant="primary" onClick={onAddAlarm}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Buat Alarm Pertama</span>
                  </Button>
                </div>
              </div>
            ) : (
              <ul className="space-y-3">
                {alarms.map((alarm) => (
                  <li
                    key={alarm.id}
                    className={`rounded-3xl border p-4 transition-colors sm:p-5 ${
                      alarm.enabled
                        ? 'border-[var(--mw-border-subtle)] bg-[var(--mw-surface)]'
                        : 'border-[var(--mw-border-subtle)]/60 bg-[var(--mw-surface)]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onEditAlarm(alarm)}
                        className="min-w-0 flex-1 text-left"
                        aria-label={`Edit alarm ${alarm.time} ${alarm.label}`}
                      >
                        <div className="flex flex-wrap items-baseline gap-2.5">
                          <span
                            className={`tabular-nums text-4xl font-extrabold tracking-tight ${
                              alarm.enabled
                                ? 'text-[var(--mw-text-primary)]'
                                : 'text-[var(--mw-text-muted)]'
                            }`}
                          >
                            {alarm.time}
                          </span>
                          {alarm.label && (
                            <span className="truncate text-sm font-bold text-[var(--mw-text-secondary)]">
                              {alarm.label}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold text-[var(--mw-text-secondary)]">
                          <span>{formatRepeatDays(alarm.repeatDays)}</span>
                          <span className="inline-flex items-center gap-1 text-[var(--mw-sky)]">
                            <MissionIcon type={alarm.missionType} size={14} />
                            <span>{formatMissionSummary(alarm.missionType, alarm.missionTarget)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[var(--mw-text-muted)]">
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{resolveSoundLabel(alarm.soundId, customTracks)}</span>
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Atur alarm ${alarm.time}`}
                          onClick={() => onEditAlarm(alarm)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mw-border-subtle)] text-[var(--mw-text-secondary)] hover:border-[var(--mw-border-control)] hover:bg-[var(--mw-surface-elevated)] hover:text-[var(--mw-text-primary)]"
                        >
                          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <AlarmToggle
                          checked={alarm.enabled}
                          onChange={(next) => onToggleAlarm(alarm.id, next)}
                          label={`Aktifkan alarm ${alarm.time}`}
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
