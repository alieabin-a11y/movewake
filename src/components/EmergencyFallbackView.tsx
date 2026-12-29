import { useId, useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Grid3X3 } from 'lucide-react';
import {
  generateMathChallenge,
  generateNumberSequence,
  isMathAnswerCorrect,
} from '../lib/emergencyFallback';
import { Button } from './ui/Button';

export interface EmergencyFallbackViewProps {
  reasonText?: string;
  onComplete: () => void;
  onRetryCamera?: () => void;
}

export function EmergencyFallbackView({
  reasonText,
  onComplete,
  onRetryCamera,
}: EmergencyFallbackViewProps) {
  const [mode, setMode] = useState<'math' | 'sequence'>('math');
  const problems = useMemo(() => generateMathChallenge(3), []);
  const [problemIdx, setProblemIdx] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [mathError, setMathError] = useState<string | null>(null);
  const mathInputId = useId();

  const numbers = useMemo(() => generateNumberSequence(9), []);
  const [nextExpected, setNextExpected] = useState(1);
  const [sequenceError, setSequenceError] = useState<string | null>(null);

  const currentProblem = problems[problemIdx]!;

  function handleMathSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!isMathAnswerCorrect(currentProblem, answerInput)) {
      setMathError('Kurang tepat! Hitung pelan-pelan biar makin melek.');
      return;
    }
    setMathError(null);
    setAnswerInput('');
    if (problemIdx + 1 >= problems.length) {
      onComplete();
      return;
    }
    setProblemIdx((prev) => prev + 1);
  }

  function handleSequenceTap(num: number) {
    if (num === nextExpected) {
      setSequenceError(null);
      if (num === 9) {
        onComplete();
        return;
      }
      setNextExpected((prev) => prev + 1);
    } else {
      setSequenceError(`Salah tekan! Sekarang cari angka ${nextExpected}.`);
    }
  }

  return (
    <div className="safe-top safe-bottom flex min-h-dvh flex-col items-center justify-center bg-[var(--mw-bg)] px-4 text-[var(--mw-text-primary)]">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-[var(--mw-border-subtle)] bg-[var(--mw-surface)] p-5 sm:p-6">
        <div className="space-y-1.5 text-center">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--mw-sun)]">
            Mode Darurat Non-Kamera
          </p>
          <h2 className="text-xl font-extrabold text-[var(--mw-text-primary)]">
            Selesaikan Tantangan untuk Matikan Alarm
          </h2>
          {reasonText && (
            <p className="text-xs text-[var(--mw-text-secondary)]">{reasonText}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Pilih mode darurat">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'math'}
            onClick={() => setMode('math')}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-extrabold transition-colors ${
              mode === 'math'
                ? 'border-[var(--mw-sky)] bg-[var(--mw-sky)] text-[var(--mw-sky-ink)]'
                : 'border-[var(--mw-border-control)] bg-[var(--mw-bg)] text-[var(--mw-text-secondary)]'
            }`}
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>3 Soal Matematika</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'sequence'}
            onClick={() => setMode('sequence')}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-extrabold transition-colors ${
              mode === 'sequence'
                ? 'border-[var(--mw-sky)] bg-[var(--mw-sky)] text-[var(--mw-sky-ink)]'
                : 'border-[var(--mw-border-control)] bg-[var(--mw-bg)] text-[var(--mw-text-secondary)]'
            }`}
          >
            <Grid3X3 className="h-4 w-4" aria-hidden="true" />
            <span>Urutan Angka 1-9</span>
          </button>
        </div>

        {mode === 'math' ? (
          <form onSubmit={handleMathSubmit} className="space-y-4">
            <div className="rounded-2xl bg-[var(--mw-bg)] p-5 text-center">
              <p className="text-xs font-bold text-[var(--mw-text-muted)]">
                Soal {problemIdx + 1} dari {problems.length}
              </p>
              <p className="tabular-nums mt-2 text-4xl font-extrabold text-[var(--mw-sun-bright)]">
                {currentProblem.expression} = ?
              </p>
            </div>

            <div>
              <label
                htmlFor={mathInputId}
                className="mb-1.5 block text-xs font-bold text-[var(--mw-text-secondary)]"
              >
                Ketik jawaban angka
              </label>
              <input
                id={mathInputId}
                type="number"
                inputMode="numeric"
                required
                autoFocus
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder="Masukkan hasil..."
                className="tabular-nums min-h-13 w-full rounded-2xl border border-[var(--mw-border-control)] bg-[var(--mw-bg)] px-4 text-center text-2xl font-extrabold text-[var(--mw-text-primary)] placeholder:text-base placeholder:font-semibold placeholder:text-[var(--mw-text-muted)]"
              />
            </div>

            {mathError && (
              <p role="alert" className="text-center text-xs font-bold text-[var(--mw-coral-soft)]">
                {mathError}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>Kirim Jawaban</span>
            </Button>
          </form>
        ) : (
          <div className="space-y-3">
            <p className="text-center text-sm font-bold text-[var(--mw-text-secondary)]">
              Tekan angka secara berurutan. Target sekarang:{' '}
              <span className="tabular-nums text-lg font-extrabold text-[var(--mw-sun-bright)]">
                {nextExpected}
              </span>
            </p>

            <div className="grid grid-cols-3 gap-2.5">
              {numbers.map((num) => {
                const done = num < nextExpected;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={done}
                    onClick={() => handleSequenceTap(num)}
                    className={`tabular-nums flex min-h-14 items-center justify-center rounded-2xl border text-2xl font-extrabold transition-colors ${
                      done
                        ? 'border-[var(--mw-emerald)] bg-[#0B2A20] text-[var(--mw-emerald)] opacity-60'
                        : 'border-[var(--mw-border-control)] bg-[var(--mw-bg)] text-[var(--mw-text-primary)] hover:border-[var(--mw-sky)] hover:bg-[var(--mw-surface-elevated)] active:scale-95'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            {sequenceError && (
              <p role="alert" className="text-center text-xs font-bold text-[var(--mw-coral-soft)]">
                {sequenceError}
              </p>
            )}
          </div>
        )}

        {onRetryCamera && (
          <div className="pt-2 text-center">
            <Button variant="ghost" onClick={onRetryCamera} className="w-full">
              Coba Lagi dengan Kamera
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
