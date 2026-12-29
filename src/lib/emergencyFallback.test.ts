import { describe, expect, it } from 'vitest';
import {
  generateMathChallenge,
  generateNumberSequence,
  isMathAnswerCorrect,
  NO_POSE_FALLBACK_TIMEOUT_MS,
} from './emergencyFallback';

describe('emergencyFallback', () => {
  it('uses a 10-second no-pose fallback trigger timeout', () => {
    expect(NO_POSE_FALLBACK_TIMEOUT_MS).toBe(10_000);
  });

  it('generates 3 valid positive math problems and checks answers cleanly', () => {
    const problems = generateMathChallenge(3);
    expect(problems).toHaveLength(3);
    for (const p of problems) {
      expect(p.answer).toBeGreaterThan(0);
      expect(isMathAnswerCorrect(p, String(p.answer))).toBe(true);
      expect(isMathAnswerCorrect(p, String(p.answer + 1))).toBe(false);
      expect(isMathAnswerCorrect(p, 'abc')).toBe(false);
    }
  });

  it('generates a shuffled 1..9 sequence containing every number once', () => {
    const seq = generateNumberSequence(9);
    expect(seq).toHaveLength(9);
    expect([...seq].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
