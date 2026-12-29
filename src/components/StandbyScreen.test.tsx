import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Alarm } from '../types/alarm';
import { CameraCheckScreen } from './CameraCheckScreen';
import { StandbyScreen } from './StandbyScreen';

const sampleAlarm: Alarm = {
  id: 'a-1',
  time: '07:00',
  label: 'Kerja',
  enabled: true,
  repeatDays: [1, 2, 3, 4, 5],
  missionType: 'dance',
  missionTarget: 15,
  soundId: 'builtin:sunrise-chime',
  createdAt: 1,
};

describe('StandbyScreen & CameraCheckScreen', () => {
  it('renders Standby clock, unlocks audio, and reports Wake Lock fallback when unsupported', async () => {
    const onUnlockAudio = vi.fn().mockResolvedValue(undefined);
    const onExit = vi.fn();

    render(
      <StandbyScreen
        alarms={[sampleAlarm]}
        now={new Date(2026, 11, 29, 22, 30, 15)}
        onExit={onExit}
        onOpenCameraCheck={vi.fn()}
        onUnlockAudio={onUnlockAudio}
      />,
    );

    expect(screen.getByText('22:30')).toBeInTheDocument();
    expect(onUnlockAudio).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Wake Lock/i)).toBeInTheDocument();
  });

  it('toggles Lampu Layar fill-light and shows graceful camera unavailable error', async () => {
    const user = userEvent.setup();
    render(<CameraCheckScreen onBack={vi.fn()} onProceedToStandby={vi.fn()} />);

    const lampBtn = screen.getByRole('button', { name: /Lampu Layar/i });
    expect(lampBtn).toHaveAttribute('aria-pressed', 'false');
    await user.click(lampBtn);
    expect(screen.getByRole('button', { name: /Lampu ON/i })).toHaveAttribute('aria-pressed', 'true');

    expect(await screen.findByText(/Kamera tidak bisa dibuka/i)).toBeInTheDocument();
  });
});
