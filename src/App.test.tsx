import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

vi.mock('./lib/alarmAudioEngine', () => ({
  sharedAlarmAudioEngine: {
    unlock: vi.fn().mockResolvedValue(undefined),
    startAlarm: vi.fn().mockResolvedValue({ usedFallback: false, soundId: 'builtin:sunrise-chime' }),
    previewSound: vi.fn().mockResolvedValue({ usedFallback: false, soundId: 'builtin:sunrise-chime' }),
    setDucking: vi.fn(),
    playCelebrationChime: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn(),
  },
}));

describe('MoveWake App integration flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders MoveWake dashboard with starter alarm, supports creating & toggling alarms, and Escape-closing modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'MoveWake' })).toBeInTheDocument();
    expect(screen.getAllByText('06:30').length).toBeGreaterThanOrEqual(2);

    // Open Add Alarm modal
    await user.click(screen.getByRole('button', { name: /Tambah Alarm/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Tambah Alarm Baru')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Label Alarm'), 'Olahraga Pagi');
    await user.click(within(dialog).getByRole('button', { name: /Squat Counter/i }));
    await user.click(within(dialog).getByRole('button', { name: /15 repetisi/i }));
    await user.click(within(dialog).getByRole('button', { name: /Simpan Alarm/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Olahraga Pagi')).toBeInTheDocument();
    expect(screen.getByText(/Squat 15 repetisi/i)).toBeInTheDocument();

    // Test Escape closes modal
    await user.click(screen.getByRole('button', { name: /Tes Alarm/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('runs Quick Test Alarm into Emergency Fallback sequence and reaches Celebration screen', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Tes Alarm/i }));
    await user.click(screen.getByRole('button', { name: /Mode Darurat \(Non-Kamera\)/i }));

    expect(screen.getByText(/Mode Darurat Non-Kamera/i)).toBeInTheDocument();

    // Switch to number sequence 1-9 tab and complete it
    await user.click(screen.getByRole('tab', { name: /Urutan Angka 1-9/i }));
    for (let n = 1; n <= 9; n += 1) {
      await user.click(screen.getByRole('button', { name: String(n) }));
    }

    expect(screen.getByText(/Gokil, melek juga akhirnya/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kembali ke Dashboard/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'MoveWake' })).toBeInTheDocument();
  });
});
