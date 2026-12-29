import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AudioPickerPanel } from './AudioPickerPanel';

describe('AudioPickerPanel', () => {
  it('uploads a custom audio file, previews built-in & custom tracks, and deletes custom tracks', async () => {
    const user = userEvent.setup();
    const onSelectSound = vi.fn();
    const onUploadFile = vi.fn().mockResolvedValue({
      id: 'custom:track-1',
      name: 'lagu-bangun',
      mimeType: 'audio/mpeg',
      sizeBytes: 2048,
      createdAt: 1,
    });
    const onDeleteCustomTrack = vi.fn().mockResolvedValue(undefined);
    const onPreviewSound = vi.fn().mockResolvedValue(undefined);
    const onStopPreview = vi.fn();

    const { container, rerender } = render(
      <AudioPickerPanel
        selectedSoundId="builtin:sunrise-chime"
        customTracks={[]}
        onSelectSound={onSelectSound}
        onUploadFile={onUploadFile}
        onDeleteCustomTrack={onDeleteCustomTrack}
        onPreviewSound={onPreviewSound}
        onStopPreview={onStopPreview}
        previewingSoundId={null}
      />,
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const validFile = new File([new Uint8Array(2048)], 'lagu-bangun.mp3', { type: 'audio/mpeg' });
    await user.upload(fileInput, validFile);

    expect(onUploadFile).toHaveBeenCalledWith(validFile);
    expect(onSelectSound).toHaveBeenCalledWith('custom:track-1');
    expect(screen.getByRole('status')).toHaveTextContent(/tersimpan offline/i);

    // Preview built-in sound
    await user.click(screen.getByRole('button', { name: /Putar pratinjau Energetic Beat/i }));
    expect(onPreviewSound).toHaveBeenCalledWith('builtin:energetic-beat');

    // Rerender with custom track in list & delete it
    rerender(
      <AudioPickerPanel
        selectedSoundId="custom:track-1"
        customTracks={[
          {
            id: 'custom:track-1',
            name: 'lagu-bangun',
            mimeType: 'audio/mpeg',
            sizeBytes: 2048,
            createdAt: 1,
          },
        ]}
        onSelectSound={onSelectSound}
        onUploadFile={onUploadFile}
        onDeleteCustomTrack={onDeleteCustomTrack}
        onPreviewSound={onPreviewSound}
        onStopPreview={onStopPreview}
        previewingSoundId="custom:track-1"
      />,
    );

    await user.click(screen.getByRole('button', { name: /Hentikan pratinjau lagu-bangun/i }));
    expect(onStopPreview).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Hapus audio lagu-bangun/i }));
    expect(onDeleteCustomTrack).toHaveBeenCalledWith('custom:track-1');
  });
});
