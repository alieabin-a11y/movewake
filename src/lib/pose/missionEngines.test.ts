import { describe, expect, it } from 'vitest';
import {
  DanceMissionEngine,
  JumpingJackMissionEngine,
  PoseTargetMissionEngine,
  SquatMissionEngine,
} from './missionEngines';
import { evaluateFraming, smoothLandmarks } from './poseMath';
import { LANDMARK, type PoseLandmark } from './poseTypes';

function makeBasePose(overrides: Partial<Record<number, Partial<PoseLandmark>>> = {}): PoseLandmark[] {
  const points: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.9,
  }));

  const defaults: Record<number, PoseLandmark> = {
    [LANDMARK.NOSE]: { x: 0.5, y: 0.2, z: 0, visibility: 0.95 },
    [LANDMARK.LEFT_SHOULDER]: { x: 0.4, y: 0.35, z: 0, visibility: 0.95 },
    [LANDMARK.RIGHT_SHOULDER]: { x: 0.6, y: 0.35, z: 0, visibility: 0.95 },
    [LANDMARK.LEFT_ELBOW]: { x: 0.36, y: 0.48, z: 0, visibility: 0.92 },
    [LANDMARK.RIGHT_ELBOW]: { x: 0.64, y: 0.48, z: 0, visibility: 0.92 },
    [LANDMARK.LEFT_WRIST]: { x: 0.36, y: 0.6, z: 0, visibility: 0.92 },
    [LANDMARK.RIGHT_WRIST]: { x: 0.64, y: 0.6, z: 0, visibility: 0.92 },
    [LANDMARK.LEFT_HIP]: { x: 0.43, y: 0.62, z: 0, visibility: 0.92 },
    [LANDMARK.RIGHT_HIP]: { x: 0.57, y: 0.62, z: 0, visibility: 0.92 },
    [LANDMARK.LEFT_KNEE]: { x: 0.43, y: 0.8, z: 0, visibility: 0.9 },
    [LANDMARK.RIGHT_KNEE]: { x: 0.57, y: 0.8, z: 0, visibility: 0.9 },
    [LANDMARK.LEFT_ANKLE]: { x: 0.43, y: 0.96, z: 0, visibility: 0.9 },
    [LANDMARK.RIGHT_ANKLE]: { x: 0.57, y: 0.96, z: 0, visibility: 0.9 },
  };

  for (const [idxStr, lm] of Object.entries(defaults)) {
    points[Number(idxStr)] = lm;
  }
  for (const [idxStr, patch] of Object.entries(overrides)) {
    const idx = Number(idxStr);
    const prev = points[idx]!;
    points[idx] = { ...prev, ...patch };
  }
  return points;
}

describe('poseMath & framingDetector', () => {
  it('detects valid framing and flags missing or obscured body', () => {
    expect(evaluateFraming(null).ready).toBe(false);
    expect(evaluateFraming(makeBasePose()).ready).toBe(true);

    const hiddenShoulders = makeBasePose({
      [LANDMARK.LEFT_SHOULDER]: { visibility: 0.1 },
      [LANDMARK.RIGHT_SHOULDER]: { visibility: 0.1 },
    });
    expect(evaluateFraming(hiddenShoulders).ready).toBe(false);
  });

  it('smooths landmarks using EMA to damp single-frame jitter', () => {
    const prev = makeBasePose();
    const jittered = makeBasePose({
      [LANDMARK.LEFT_WRIST]: { x: 0.46, y: 0.6 },
    });
    const smoothed = smoothLandmarks(prev, jittered, 0.5);
    expect(smoothed[LANDMARK.LEFT_WRIST]?.x).toBeCloseTo(0.41, 2);
  });
});

describe('DanceMissionEngine (relative motion anti-shake + auto-pause + Groove Meter)', () => {
  it('ignores tiny jitter, small fidgeting, and whole-frame camera shake, then counts active dancing until completion', () => {
    const engine = new DanceMissionEngine(2);

    // Standing still with tiny 0.002 jitter -> should pause and keep 2s remaining
    let t = 0;
    for (let i = 0; i < 6; i += 1) {
      t += 150;
      const jitter = i % 2 === 0 ? 0.002 : -0.002;
      engine.update(
        makeBasePose({
          [LANDMARK.LEFT_WRIST]: { x: 0.36 + jitter },
          [LANDMARK.RIGHT_WRIST]: { x: 0.64 - jitter },
        }),
        t,
      );
    }
    expect(engine.getSnapshot().remainingValue).toBeCloseTo(2, 1);
    expect(engine.getSnapshot().isMoving).toBe(false);

    // Waving ONLY ONE full arm (both wrist & elbow on left side) -> must NOT count!
    for (let i = 0; i < 8; i += 1) {
      t += 180;
      const high = i % 2 === 0;
      engine.update(
        makeBasePose({
          [LANDMARK.LEFT_WRIST]: { x: high ? 0.14 : 0.44, y: high ? 0.12 : 0.58 },
          [LANDMARK.LEFT_ELBOW]: { x: high ? 0.22 : 0.4, y: high ? 0.25 : 0.52 },
        }),
        t,
      );
    }
    expect(engine.getSnapshot().remainingValue).toBeCloseTo(2, 1);
    expect(engine.getSnapshot().isMoving).toBe(false);
    expect(engine.getSnapshot().statusMessage).toMatch(/satu tangan/i);

    // Whole-frame shift (simulating shaking the phone while lying still) -> relative limb delta is 0
    for (let i = 0; i < 6; i += 1) {
      t += 180;
      const shift = i % 2 === 0 ? 0.08 : -0.08;
      const shifted = makeBasePose().map((lm) => ({ ...lm, x: lm.x + shift }));
      engine.update(shifted, t);
    }
    expect(engine.getSnapshot().remainingValue).toBeCloseTo(2, 1);

    // Genuine dancing: BOTH arms swinging vigorously + body bounce -> energy rises >55 and completes
    for (let i = 0; i < 24; i += 1) {
      t += 180;
      const high = i % 2 === 0;
      const bounce = high ? -0.04 : 0.04;
      engine.update(
        makeBasePose({
          [LANDMARK.LEFT_SHOULDER]: { y: 0.35 + bounce },
          [LANDMARK.RIGHT_SHOULDER]: { y: 0.35 + bounce },
          [LANDMARK.LEFT_WRIST]: { x: high ? 0.12 : 0.46, y: high ? 0.1 : 0.6 },
          [LANDMARK.RIGHT_WRIST]: { x: high ? 0.88 : 0.54, y: high ? 0.1 : 0.6 },
          [LANDMARK.LEFT_ELBOW]: { x: high ? 0.2 : 0.4, y: high ? 0.24 : 0.52 },
          [LANDMARK.RIGHT_ELBOW]: { x: high ? 0.8 : 0.6, y: high ? 0.24 : 0.52 },
        }),
        t,
      );
    }
    const done = engine.getSnapshot();
    expect(done.completed).toBe(true);
    expect(done.energyLevel).toBeGreaterThan(45);
  });

  it('still counts genuine two-arm dancing reliably at low mobile frame rates (~4-5 FPS)', () => {
    const engine = new DanceMissionEngine(2);
    let t = 0;
    for (let i = 0; i < 16; i += 1) {
      t += 240;
      const high = i % 2 === 0;
      engine.update(
        makeBasePose({
          [LANDMARK.LEFT_WRIST]: { x: high ? 0.14 : 0.44, y: high ? 0.14 : 0.58 },
          [LANDMARK.RIGHT_WRIST]: { x: high ? 0.86 : 0.56, y: high ? 0.14 : 0.58 },
          [LANDMARK.LEFT_ELBOW]: { x: high ? 0.22 : 0.38, y: high ? 0.28 : 0.5 },
          [LANDMARK.RIGHT_ELBOW]: { x: high ? 0.78 : 0.62, y: high ? 0.28 : 0.5 },
        }),
        t,
      );
    }
    expect(engine.getSnapshot().completed).toBe(true);
  });
});

describe('SquatMissionEngine', () => {
  it('counts full squat reps using knee angle with hysteresis', () => {
    const engine = new SquatMissionEngine(2);
    const standing = makeBasePose();
    const squatting = makeBasePose({
      [LANDMARK.LEFT_HIP]: { x: 0.43, y: 0.76 },
      [LANDMARK.RIGHT_HIP]: { x: 0.57, y: 0.76 },
      [LANDMARK.LEFT_KNEE]: { x: 0.34, y: 0.78 },
      [LANDMARK.RIGHT_KNEE]: { x: 0.66, y: 0.78 },
      [LANDMARK.LEFT_ANKLE]: { x: 0.43, y: 0.96 },
      [LANDMARK.RIGHT_ANKLE]: { x: 0.57, y: 0.96 },
    });

    engine.update(standing, 100);
    engine.update(squatting, 400);
    engine.update(standing, 800);
    expect(engine.getSnapshot().currentValue).toBe(1);

    engine.update(squatting, 1200);
    engine.update(standing, 1600);
    expect(engine.getSnapshot().currentValue).toBe(2);
    expect(engine.getSnapshot().completed).toBe(true);
  });
});

describe('JumpingJackMissionEngine', () => {
  it('counts open-close jumping jack cycles', () => {
    const engine = new JumpingJackMissionEngine(2);
    const closed = makeBasePose();
    const open = makeBasePose({
      [LANDMARK.LEFT_ELBOW]: { x: 0.28, y: 0.24 },
      [LANDMARK.RIGHT_ELBOW]: { x: 0.72, y: 0.24 },
      [LANDMARK.LEFT_WRIST]: { x: 0.42, y: 0.1 },
      [LANDMARK.RIGHT_WRIST]: { x: 0.58, y: 0.1 },
    });

    engine.update(closed, 100);
    engine.update(open, 400);
    engine.update(closed, 700);
    expect(engine.getSnapshot().currentValue).toBe(1);

    engine.update(open, 1000);
    engine.update(closed, 1300);
    expect(engine.getSnapshot().currentValue).toBe(2);
    expect(engine.getSnapshot().completed).toBe(true);
  });
});

describe('PoseTargetMissionEngine', () => {
  it('advances only after holding the active target pose for 1.5 seconds', () => {
    const engine = new PoseTargetMissionEngine(2, ['hands_up', 't_pose']);

    const handsUp = makeBasePose({
      [LANDMARK.LEFT_ELBOW]: { x: 0.35, y: 0.24 },
      [LANDMARK.RIGHT_ELBOW]: { x: 0.65, y: 0.24 },
      [LANDMARK.LEFT_WRIST]: { x: 0.38, y: 0.1 },
      [LANDMARK.RIGHT_WRIST]: { x: 0.62, y: 0.1 },
    });

    const tPose = makeBasePose({
      [LANDMARK.LEFT_ELBOW]: { x: 0.24, y: 0.35 },
      [LANDMARK.RIGHT_ELBOW]: { x: 0.76, y: 0.35 },
      [LANDMARK.LEFT_WRIST]: { x: 0.1, y: 0.35 },
      [LANDMARK.RIGHT_WRIST]: { x: 0.9, y: 0.35 },
    });

    engine.update(handsUp, 0);
    engine.update(handsUp, 800);
    expect(engine.getSnapshot().currentValue).toBe(0);
    expect(engine.getSnapshot().holdProgress).toBeGreaterThan(0.4);

    engine.update(handsUp, 1600);
    expect(engine.getSnapshot().currentValue).toBe(1);
    expect(engine.getSnapshot().targetPoseId).toBe('t_pose');

    engine.update(tPose, 1800);
    engine.update(tPose, 3400);
    expect(engine.getSnapshot().completed).toBe(true);
  });
});
