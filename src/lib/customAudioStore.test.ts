import { describe, expect, it } from 'vitest';
import {
  createMemoryCustomAudioStore,
  MAX_AUDIO_FILE_BYTES,
  validateAudioFile,
} from './customAudioStore';

describe('customAudioStore', () => {
  it('validates audio MIME type / extension and enforces the 15 MB size limit', () => {
    const validMp3 = new File([new Uint8Array(1024)], 'lagu-pagi.mp3', { type: 'audio/mpeg' });
    expect(validateAudioFile(validMp3)).toEqual({ ok: true });

    const validM4aWithoutMime = new File([new Uint8Array(512)], 'rekaman.m4a', { type: '' });
    expect(validateAudioFile(validM4aWithoutMime)).toEqual({ ok: true });

    const notAudio = new File([new Uint8Array(100)], 'foto.png', { type: 'image/png' });
    expect(validateAudioFile(notAudio).ok).toBe(false);

    const tooBig = {
      name: 'konser.wav',
      type: 'audio/wav',
      size: MAX_AUDIO_FILE_BYTES + 1,
    } as File;
    expect(validateAudioFile(tooBig).ok).toBe(false);
  });

  it('saves, lists metadata, fetches blob, and deletes custom audio tracks', async () => {
    const store = createMemoryCustomAudioStore();
    const file = new File([new Uint8Array([1, 2, 3, 4])], 'bangun-hits.mp3', {
      type: 'audio/mpeg',
    });

    const saved = await store.saveFile(file);
    expect(saved.id.startsWith('custom:')).toBe(true);
    expect(saved.name).toBe('bangun-hits');
    expect(saved.sizeBytes).toBe(4);

    const list = await store.listTracks();
    expect(list).toHaveLength(1);
    expect(list[0]?.id).toBe(saved.id);

    const full = await store.getTrack(saved.id);
    expect(full?.blob.size).toBe(4);

    await store.deleteTrack(saved.id);
    expect(await store.listTracks()).toHaveLength(0);
    expect(await store.getTrack(saved.id)).toBeNull();
  });
});
