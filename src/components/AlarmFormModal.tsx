import { useEffect, useId, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  DEFAULT_MISSION_TARGET,
  MISSION_TARGET_OPTIONS,
  type Alarm,
  type CustomAudioTrackMeta,
  type MissionType,
} from '../types/alarm';
import type { AlarmDraft } from '../lib/alarmStorage';
import { DEFAULT_SOUND_ID } from '../lib/builtinSounds';
import { ALL_MISSIONS, MISSION_META } from '../lib/missionMeta';
import { AudioPickerPanel } from './AudioPickerPanel';
import { Button } from './ui/Button';
import { MissionIcon } from './ui/MissionIcon';

const DAY_BUTTONS = [
  { day: 1, short: 'Sen', full: 'Senin' },
  { day: 2, short: 'Sel', full: 'Selasa' },
  { day: 3, short: 'Rab', full: 'Rabu' },
  { day: 4, short: 'Kam', full: 'Kamis' },
  { day: 5, short: 'Jum', full: 'Jumat' },
  { day: 6, short: 'Sab', full: 'Sabtu' },
  { day: 0, short: 'Min', full: 'Minggu' },
] as const;

export interface AlarmFormModalProps {
  open: boolean;
  editingAlarm: Alarm | null;
  customTracks: readonly CustomAudioTrackMeta[];
  previewingSoundId: string | null;
  onClose: () => void;
  onSave: (draft: AlarmDraft, editingId: string | null) => void;
  onDelete?: (alarmId: string) => void;
  onUploadAudio: (file: File) => Promise<CustomAudioTrackMeta>;
  onDeleteCustomAudio: (id: string) => Promise<void>;
  onPreviewSound: (soundId: string) => Promise<void>;
  onStopPreview: () => void;
}

export function AlarmFormModal({
  open,
  editingAlarm,
  customTracks,
  previewingSoundId,
  onClose,
  onSave,
  onDelete,
  onUploadAudio,
  onDeleteCustomAudio,
  onPreviewSound,
  onStopPreview,
}: AlarmFormModalProps) {
  const titleId = useId();
  const timeInputId = useId();
  const labelInputId = useId();

  const [time, setTime] = useState(editingAlarm?.time ?? '06:30');
  const [label, setLabel] = useState(editingAlarm?.label ?? '');
  const [repeatDays, setRepeatDays] = useState<number[]>(editingAlarm?.repeatDays ?? [1, 2, 3, 4, 5]);
  const [missionType, setMissionType] = useState<MissionType>(editingAlarm?.missionType ?? 'dance');
  const [missionTarget, setMissionTarget] = useState<number>(
    editingAlarm?.missionTarget ?? DEFAULT_MISSION_TARGET.dance,
  );
  const [soundId, setSoundId] = useState<string>(editingAlarm?.soundId ?? DEFAULT_SOUND_ID);

  useEffect(() => {
    if (!open) return;
    setTime(editingAlarm?.time ?? '06:30');
    setLabel(editingAlarm?.label ?? '');
    setRepeatDays(editingAlarm?.repeatDays ?? [1, 2, 3, 4, 5]);
    const nextMission = editingAlarm?.missionType ?? 'dance';
    setMissionType(nextMission);
    setMissionTarget(editingAlarm?.missionTarget ?? DEFAULT_MISSION_TARGET[nextMission]);
    setSoundId(editingAlarm?.soundId ?? DEFAULT_SOUND_ID);
  }, [open, editingAlarm]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onStopPreview();
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, onStopPreview]);

  if (!open) return null;

  function toggleDay(day: number) {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day],
    );
  }

  function handleMissionChange(nextMission: MissionType) {
    setMissionType(nextMission);
    setMissionTarget(DEFAULT_MISSION_TARGET[nextMission]);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onStopPreview();
    onSave(
      {
        time,
        label,
        repeatDays,
        missionType,
        missionTarget,
        soundId,
        enabled: editingAlarm ? editingAlarm.enabled : true,
      },
      editingAlarm?.id ?? null,
    );
  }

  const targetOptions = MISSION_TARGET_OPTIONS[missionType];
  const activeMeta = MISSION_META[missionType];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[var(--mw-border-subtle)] bg-[var(--mw-surface)] sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-[var(--mw-border-subtle)] px-5 py-4">
          <h2 id={titleId} className="text-lg font-extrabold text-[var(--mw-text-primary)]">
            {editingAlarm ? 'Edit Alarm' : 'Tambah Alarm Baru'}
          </h2>
          <button
            type="button"
            aria-label="Tutup form alarm"
            onClick={() => {
              onStopPreview();
              onClose();
            }}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mw-border-subtle)] text-[var(--mw-text-secondary)] hover:bg-[var(--mw-surface-elevated)] hover:text-[var(--mw-text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={timeInputId}
                className="mb-1.5 block text-sm font-bold text-[var(--mw-text-secondary)]"
              >
                Jam Alarm
              </label>
              <input
                id={timeInputId}
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="tabular-nums min-h-14 w-full rounded-2xl border border-[var(--mw-border-control)] bg-[var(--mw-bg)] px-4 text-3xl font-extrabold text-[var(--mw-text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor={labelInputId}
                className="mb-1.5 block text-sm font-bold text-[var(--mw-text-secondary)]"
              >
                Label Alarm
              </label>
              <input
                id={labelInputId}
                type="text"
                maxLength={48}
                placeholder="Misal: Kerja, Kuliah, Lari"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="min-h-14 w-full rounded-2xl border border-[var(--mw-border-control)] bg-[var(--mw-bg)] px-4 text-base font-semibold text-[var(--mw-text-primary)] placeholder:text-[var(--mw-text-muted)]"
              />
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-bold text-[var(--mw-text-secondary)]">
              Ulangi Hari (kosongkan jika hanya sekali)
            </legend>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_BUTTONS.map(({ day, short, full }) => {
                const active = repeatDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    aria-label={full}
                    onClick={() => toggleDay(day)}
                    className={`min-h-11 rounded-xl border text-xs font-extrabold transition-colors ${
                      active
                        ? 'border-[var(--mw-sky)] bg-[var(--mw-sky)] text-[var(--mw-sky-ink)]'
                        : 'border-[var(--mw-border-control)] bg-[var(--mw-bg)] text-[var(--mw-text-secondary)] hover:bg-[var(--mw-surface-elevated)]'
                    }`}
                  >
                    {short}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-bold text-[var(--mw-text-secondary)]">
              Pilih Misi Gerakan Kamera
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ALL_MISSIONS.map((mission) => {
                const selected = missionType === mission.type;
                return (
                  <button
                    key={mission.type}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleMissionChange(mission.type)}
                    className={`flex min-h-16 items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-[var(--mw-sun)] bg-[var(--mw-sun)]/12'
                        : 'border-[var(--mw-border-subtle)] bg-[var(--mw-bg)]/70 hover:border-[var(--mw-border-control)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        selected
                          ? 'bg-[var(--mw-sun)] text-[var(--mw-sun-ink)]'
                          : 'bg-[var(--mw-surface-elevated)] text-[var(--mw-sky)]'
                      }`}
                    >
                      <MissionIcon type={mission.type} size={22} />
                    </span>
                    <span className="block">
                      <span className="block text-sm font-extrabold text-[var(--mw-text-primary)]">
                        {mission.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-[var(--mw-text-muted)]">
                        {mission.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--mw-text-secondary)]">
                Target {activeMeta.shortLabel}:
              </span>
              {targetOptions.map((val) => {
                const active = missionTarget === val;
                return (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMissionTarget(val)}
                    className={`tabular-nums min-h-11 rounded-xl border px-3.5 text-sm font-extrabold transition-colors ${
                      active
                        ? 'border-[var(--mw-sun)] bg-[var(--mw-sun)] text-[var(--mw-sun-ink)]'
                        : 'border-[var(--mw-border-control)] bg-[var(--mw-bg)] text-[var(--mw-text-primary)] hover:bg-[var(--mw-surface-elevated)]'
                    }`}
                  >
                    {val} {activeMeta.unit}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <p className="mb-2 text-sm font-bold text-[var(--mw-text-secondary)]">
              Nada Alarm (Fade-in 5 detik + Smart Ducking)
            </p>
            <AudioPickerPanel
              selectedSoundId={soundId}
              customTracks={customTracks}
              onSelectSound={setSoundId}
              onUploadFile={onUploadAudio}
              onDeleteCustomTrack={async (id) => {
                await onDeleteCustomAudio(id);
                setSoundId((current) => (current === id ? DEFAULT_SOUND_ID : current));
              }}
              onPreviewSound={onPreviewSound}
              onStopPreview={onStopPreview}
              previewingSoundId={previewingSoundId}
            />
          </div>

          <div className="safe-bottom flex flex-wrap items-center justify-between gap-3 border-t border-[var(--mw-border-subtle)] pt-4">
            {editingAlarm && onDelete ? (
              <Button
                variant="danger"
                onClick={() => {
                  onStopPreview();
                  onDelete(editingAlarm.id);
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Hapus Alarm</span>
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                onClick={() => {
                  onStopPreview();
                  onClose();
                }}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary">
                Simpan Alarm
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
