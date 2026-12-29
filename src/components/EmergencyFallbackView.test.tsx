import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmergencyFallbackView } from './EmergencyFallbackView';

describe('EmergencyFallbackView', () => {
  it('completes the 3 math problems challenge and rejects wrong answers', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<EmergencyFallbackView reasonText="Kamera gelap" onComplete={onComplete} />);

    for (let i = 0; i < 3; i += 1) {
      const exprText = screen.getByText(/\d+\s*[+-]\s*\d+\s*=\s*\?/).textContent ?? '';
      const match = exprText.match(/(\d+)\s*([+-])\s*(\d+)/);
      expect(match).not.toBeNull();
      const a = Number(match![1]);
      const op = match![2];
      const b = Number(match![3]);
      const answer = op === '+' ? a + b : a - b;

      const input = screen.getByLabelText('Ketik jawaban angka');
      if (i === 0) {
        await user.type(input, String(answer + 99));
        await user.click(screen.getByRole('button', { name: /Kirim Jawaban/i }));
        expect(screen.getByRole('alert')).toHaveTextContent(/Kurang tepat/i);
        await user.clear(input);
      }

      await user.type(input, String(answer));
      await user.click(screen.getByRole('button', { name: /Kirim Jawaban/i }));
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
