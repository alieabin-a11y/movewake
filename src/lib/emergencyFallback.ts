export const NO_POSE_FALLBACK_TIMEOUT_MS = 10_000;

export interface MathProblem {
  id: string;
  expression: string;
  answer: number;
}

export function generateMathChallenge(count = 3): MathProblem[] {
  const problems: MathProblem[] = [];

  for (let i = 0; i < count; i += 1) {
    const useAddition = Math.random() >= 0.4;
    if (useAddition) {
      const a = 12 + Math.floor(Math.random() * 35);
      const b = 8 + Math.floor(Math.random() * 28);
      problems.push({
        id: `math-${i}-${a}-${b}`,
        expression: `${a} + ${b}`,
        answer: a + b,
      });
    } else {
      const a = 24 + Math.floor(Math.random() * 45);
      const b = 6 + Math.floor(Math.random() * (a - 10));
      problems.push({
        id: `math-${i}-${a}-${b}`,
        expression: `${a} - ${b}`,
        answer: a - b,
      });
    }
  }

  return problems;
}

export function isMathAnswerCorrect(problem: MathProblem, rawInput: string): boolean {
  const parsed = Number.parseInt(rawInput.trim(), 10);
  return Number.isFinite(parsed) && parsed === problem.answer;
}

export function generateNumberSequence(length = 9): number[] {
  const nums = Array.from({ length }, (_, idx) => idx + 1);
  for (let i = nums.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = nums[i]!;
    nums[i] = nums[j]!;
    nums[j] = tmp;
  }
  return nums;
}
