import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AlarmToggle } from './AlarmToggle';
import { Button } from './Button';
import { MissionIcon } from './MissionIcon';
import { MoveWakeSun } from './MoveWakeSun';

describe('UI primitives (Dawn Dark design system)', () => {
  it('renders MoveWakeSun as decorative by default and accessible when labeled', () => {
    const { container, rerender } = render(<MoveWakeSun size={64} />);
    const decorativeSvg = container.querySelector('svg');
    expect(decorativeSvg).toHaveAttribute('aria-hidden', 'true');

    rerender(<MoveWakeSun size={80} label="Matahari MoveWake tersenyum" mood="celebrate" />);
    expect(screen.getByRole('img', { name: 'Matahari MoveWake tersenyum' })).toBeInTheDocument();
  });

  it('renders Button with accessible tap target, loading state, and click handler', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(
      <Button variant="primary" onClick={onClick}>
        Simpan Alarm
      </Button>,
    );

    const btn = screen.getByRole('button', { name: 'Simpan Alarm' });
    expect(btn.className).toContain('min-h-11');
    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button variant="primary" loading loadingLabel="Menyimpan..." onClick={onClick}>
        Simpan Alarm
      </Button>,
    );
    const loadingBtn = screen.getByRole('button', { name: 'Menyimpan...' });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true');
  });

  it('renders AlarmToggle as an accessible switch that toggles on click and keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<AlarmToggle checked={false} onChange={onChange} label="Aktifkan alarm 06:30" />);

    const toggle = screen.getByRole('switch', { name: 'Aktifkan alarm 06:30' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    await user.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);

    toggle.focus();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('renders custom MissionIcon SVGs for all 4 missions and emergency mode', () => {
    const types = ['dance', 'squat', 'jumping_jack', 'pose_target', 'emergency'] as const;
    for (const type of types) {
      const { container, unmount } = render(<MissionIcon type={type} />);
      expect(container.querySelector('svg')).toBeInTheDocument();
      expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      unmount();
    }
  });
});
