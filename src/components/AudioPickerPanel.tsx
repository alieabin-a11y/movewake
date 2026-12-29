import { useId, useRef, useState } from 'react';
import { Play, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import type { CustomAudioTrackMeta } from '../types/alarm';
import { BUILTIN_SOUNDS } from '../lib/builtinSounds';
import { validateAudioFile } from '../lib/customAudioStore';
import { Button } from './ui/Button';

export interface AudioPickerPanelProps {
  selectedSoundId: string;
  customTracks: readonly CustomAudioTrackMeta[];
  onSelectSound: (soundId: string) => void;
  onUploadFile: (file: File) => Promise<CustomAudioTrackMeta>;
  onDeleteCustomTrack: (id: string) => Promise<void>;
  onPreviewSound: (soundId: string) => Promise<void>;
  onStopPreview: () => void;
  previewingSoundId: string | null;
}

function formatSizeMb(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AudioPickerPanel({
  selectedSoundId,
  customTracks,
  onSelectSound,
  onUploadFile,
  onDeleteCustomTrack,
  onPreviewSound,
  onStopPreview,
  previewingSoundId,
}: AudioPickerPanelProps) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadNotice(null);

    const check = validateAudioFile(file);
    if (!check.ok) {
      setUploadError(check.error ?? 'File audio tidak valid.');
      return;
    }

    setUploading(true);
    try {
      const saved = await onUploadFile(file);
      onSelectSound(saved.id);
      setUploadNotice(`"${saved.name}" tersimpan offline dan langsung dipilih.`);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal menyimpan file audio. Coba file lain.',
      );
    } finally {
      setUploading(false);
    }
  }

  function handleTogglePreview(soundId: string) {
    if (previewingSoundId === soundId) {
      onStopPreview();
      return;
    }
    void onPreviewSound(soundId);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--mw-border-subtle)] bg-[var(--mw-bg)]/60 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-[var(--mw-text-primary)]">
              Audio dari HP / Folder Download
            </p>
            <p className="text-xs text-[var(--mw-text-muted)]">
              MP3, WAV, M4A, OGG, atau AAC (maks. 15 MB per file, tersimpan offline).
            </p>
          </div>
          <input
            ref={fileInputRef}
            id={fileInputId}
            type="file"
            accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
            className="sr-only"
            onChange={(e) => void handleFileChange(e)}
          />
          <Button
            variant="sky"
            loading={uploading}
            loadingLabel="Menyimpan..."
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Audio</span>
          </Button>
        </div>

        {uploadError && (
          <p role="alert" className="mt-2.5 rounded-xl border border-[var(--mw-coral)] bg-[#3B1722] px-3 py-2 text-xs font-semibold text-[var(--mw-coral-soft)]">
            {uploadError}
          </p>
        )}
        {uploadNotice && (
          <p role="status" className="mt-2.5 rounded-xl border border-[var(--mw-emerald)]/50 bg-[#0D2E24] px-3 py-2 text-xs font-semibold text-[var(--mw-emerald)]">
            {uploadNotice}
          </p>
        )}

        {customTracks.length > 0 ? (
          <ul className="mt-3 space-y-2" aria-label="Daftar audio kustom">
            {customTracks.map((track) => {
              const isSelected = selectedSoundId === track.id;
              const isPlaying = previewingSoundId === track.id;
              return (
                <li
                  key={track.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors ${
                    isSelected
                      ? 'border-[var(--mw-sky)] bg-[var(--mw-sky)]/12'
                      : 'border-[var(--mw-border-subtle)] bg-[var(--mw-surface)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSound(track.id)}
                    className="flex min-h-11 flex-1 flex-col items-start justify-center text-left"
                  >
                    <span className="line-clamp-1 text-sm font-bold text-[var(--mw-text-primary)]">
                      {track.name}
                    </span>
                    <span className="text-xs text-[var(--mw-text-muted)]">
                      Audio lokal ({formatSizeMb(track.sizeBytes)})
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={isPlaying ? `Hentikan pratinjau ${track.name}` : `Putar pratinjau ${track.name}`}
                      onClick={() => handleTogglePreview(track.id)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mw-border-control)] bg-[var(--mw-surface-elevated)] text-[var(--mw-text-primary)] hover:bg-[#243049]"
                    >
                      {isPlaying ? (
                        <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus audio ${track.name}`}
                      onClick={() => void onDeleteCustomTrack(track.id)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--mw-border-subtle)] bg-transparent text-[var(--mw-coral-soft)] hover:border-[var(--mw-coral)] hover:bg-[#3B1722]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-[var(--mw-text-muted)]">
            Belum ada file audio dari perangkat. Klik Tambah Audio untuk pilih lagu atau nada dari HP.
          </p>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--mw-text-secondary)]">
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>8 Nada Bawaan (Siap Offline)</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {BUILTIN_SOUNDS.map((sound) => {
            const isSelected = selectedSoundId === sound.id;
            const isPlaying = previewingSoundId === sound.id;
            return (
              <div
                key={sound.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 transition-colors ${
                  isSelected
                    ? 'border-[var(--mw-sun)] bg-[var(--mw-sun)]/12'
                    : 'border-[var(--mw-border-subtle)] bg-[var(--mw-surface)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSound(sound.id)}
                  className="flex min-h-11 flex-1 flex-col items-start justify-center text-left"
                >
                  <span className="text-sm font-bold text-[var(--mw-text-primary)]">
                    {sound.name}
                  </span>
                  <span className="text-xs text-[var(--mw-text-muted)]">{sound.vibe}</span>
                </button>
                <button
                  type="button"
                  aria-label={isPlaying ? `Hentikan pratinjau ${sound.name}` : `Putar pratinjau ${sound.name}`}
                  onClick={() => handleTogglePreview(sound.id)}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--mw-border-control)] bg-[var(--mw-surface-elevated)] text-[var(--mw-text-primary)] hover:bg-[#243049]"
                >
                  {isPlaying ? (
                    <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
