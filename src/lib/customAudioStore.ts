import type { CustomAudioTrack, CustomAudioTrackMeta } from '../types/alarm';

export const MAX_AUDIO_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg', '.aac', '.flac', '.webm', '.opus'];

const DB_NAME = 'movewake-audio-db';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

export interface CustomAudioStore {
  saveFile(file: File): Promise<CustomAudioTrackMeta>;
  listTracks(): Promise<CustomAudioTrackMeta[]>;
  getTrack(id: string): Promise<CustomAudioTrack | null>;
  deleteTrack(id: string): Promise<void>;
}

export function validateAudioFile(file: Pick<File, 'name' | 'type' | 'size'>): {
  ok: boolean;
  error?: string;
} {
  const lowerName = file.name.toLowerCase();
  const hasAudioMime = file.type.startsWith('audio/');
  const hasAudioExtension = ALLOWED_AUDIO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!hasAudioMime && !hasAudioExtension) {
    return {
      ok: false,
      error: 'Format file belum didukung. Pilih file audio seperti MP3, WAV, M4A, OGG, atau AAC.',
    };
  }

  if (file.size <= 0) {
    return {
      ok: false,
      error: 'File audio kosong. Pilih file audio lain dari perangkatmu.',
    };
  }

  if (file.size > MAX_AUDIO_FILE_BYTES) {
    return {
      ok: false,
      error: 'Ukuran file melebihi 15 MB. Pilih file audio yang lebih ringan.',
    };
  }

  return { ok: true };
}

function cleanTrackName(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, '').trim();
  return (withoutExt || 'Audio Kustom').slice(0, 60);
}

function makeCustomTrackId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `custom:${crypto.randomUUID()}`;
  }
  return `custom:${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toMeta(track: CustomAudioTrack): CustomAudioTrackMeta {
  return {
    id: track.id,
    name: track.name,
    mimeType: track.mimeType,
    sizeBytes: track.sizeBytes,
    createdAt: track.createdAt,
  };
}

export function createMemoryCustomAudioStore(): CustomAudioStore {
  const records = new Map<string, CustomAudioTrack>();

  return {
    async saveFile(file: File): Promise<CustomAudioTrackMeta> {
      const check = validateAudioFile(file);
      if (!check.ok) {
        throw new Error(check.error);
      }
      const track: CustomAudioTrack = {
        id: makeCustomTrackId(),
        name: cleanTrackName(file.name),
        mimeType: file.type || 'audio/mpeg',
        sizeBytes: file.size,
        createdAt: Date.now(),
        blob: file,
      };
      records.set(track.id, track);
      return toMeta(track);
    },
    async listTracks(): Promise<CustomAudioTrackMeta[]> {
      return Array.from(records.values())
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(toMeta);
    },
    async getTrack(id: string): Promise<CustomAudioTrack | null> {
      return records.get(id) ?? null;
    },
    async deleteTrack(id: string): Promise<void> {
      records.delete(id);
    },
  };
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Gagal membuka IndexedDB audio.'));
  });
}

export function createIndexedDbCustomAudioStore(): CustomAudioStore {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return createMemoryCustomAudioStore();
  }

  return {
    async saveFile(file: File): Promise<CustomAudioTrackMeta> {
      const check = validateAudioFile(file);
      if (!check.ok) {
        throw new Error(check.error);
      }
      const db = await openAudioDb();
      const track: CustomAudioTrack = {
        id: makeCustomTrackId(),
        name: cleanTrackName(file.name),
        mimeType: file.type || 'audio/mpeg',
        sizeBytes: file.size,
        createdAt: Date.now(),
        blob: file,
      };
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(track);
        tx.oncomplete = () => {
          db.close();
          resolve(toMeta(track));
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Gagal menyimpan file audio ke perangkat.'));
        };
      });
    },

    async listTracks(): Promise<CustomAudioTrackMeta[]> {
      const db = await openAudioDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const all = (req.result as CustomAudioTrack[]).sort((a, b) => b.createdAt - a.createdAt);
          db.close();
          resolve(all.map(toMeta));
        };
        req.onerror = () => {
          db.close();
          reject(req.error ?? new Error('Gagal membaca daftar audio kustom.'));
        };
      });
    },

    async getTrack(id: string): Promise<CustomAudioTrack | null> {
      const db = await openAudioDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => {
          db.close();
          resolve((req.result as CustomAudioTrack | undefined) ?? null);
        };
        req.onerror = () => {
          db.close();
          reject(req.error ?? new Error('Gagal memuat file audio kustom.'));
        };
      });
    },

    async deleteTrack(id: string): Promise<void> {
      const db = await openAudioDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Gagal menghapus file audio kustom.'));
        };
      });
    },
  };
}

export const defaultCustomAudioStore = createIndexedDbCustomAudioStore();
