import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Alarm } from '../types/alarm';
import { AlarmFlow } from './AlarmFlow';

const testAlarm: Alarm = {
  id: 'alarm-dance',
  time: '07:09',
  label: 'Joget Pagi',
  enabled: true,
  repeatDays: [],
  missionType: 'dance',
  missionTarget: 15,
  soundId: 'builtin:sunrise-chime',
  createdAt: 1,
};

describe('AlarmFlow & CameraMissionView', () => {
  it('shows ringing prompt, transitions to camera mission, and falls back gracefully when camera is unavailable', async () => {
    const user = userEvent.setup();
    const onStartAlarmSound = vi.fn().mockResolvedValue(undefined);
    const onSetDucking = vi.fn();
    const onStopAlarmSound = vi.fn();
    const onPlayCelebration = vi.fn().mockResolvedValue(undefined);
    const onDone = vi.fn();

    render(
      <AlarmFlow
        alarm={testAlarm}
        now={new Date(2026, 11, 29, 7, 9, 0)}
        onStartAlarmSound={onStartAlarmSound}
        onSetDucking={onSetDucking}
        onStopAlarmSound={onStopAlarmSound}
        onPlayCelebration={onPlayCelebration}
        onDone={onDone}
      />,
    );

    expect(onStartAlarmSound).toHaveBeenCalledWith('builtin:sunrise-chime');
    expect(screen.getByText(/Goyang dulu bos/i)).toBeInTheDocument();

    // Start camera mission -> without navigator.mediaDevices in jsdom, gracefully falls back to EmergencyFallbackView
    await user.click(screen.getByRole('button', { name: /Mulai Tantangan Kamera/i }));
    expect(await screen.findByText(/Mode Darurat Non-Kamera/i)).toBeInTheDocument();
  });

  it('allows toggling Lampu Layar while CameraMissionView is active', async () => {
    const user = userEvent.setup();
    const getUserMediaMock = vi.fn(() => new Promise<MediaStream>(() => undefined));
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    render(
      <AlarmFlow
        alarm={testAlarm}
        now={new Date(2026, 11, 29, 7, 9, 0)}
        onStartAlarmSound={vi.fn().mockResolvedValue(undefined)}
        onSetDucking={vi.fn()}
        onStopAlarmSound={vi.fn()}
        onPlayCelebration={vi.fn().mockResolvedValue(undefined)}
        onDone={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Mulai Tantangan Kamera/i }));
    expect(screen.getByText('15s')).toBeInTheDocument();

    const fillLightBtn = screen.getByRole('button', { name: /Lampu Layar/i });
    await user.click(fillLightBtn);
    expect(screen.getByRole('button', { name: /Lampu ON/i })).toHaveAttribute('aria-pressed', 'true');

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
  });
});
