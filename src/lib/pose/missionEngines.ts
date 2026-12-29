import type { MissionType } from '../../types/alarm';
import {
  calculateAngleDeg,
  getShoulderWidth,
  getTorsoCenter,
  isVisible,
} from './poseMath';
import {
  LANDMARK,
  TARGET_POSES,
  type MissionProgressSnapshot,
  type PoseLandmark,
  type TargetPoseId,
  type TargetPoseInfo,
} from './poseTypes';

export interface MissionEngine {
  update(landmarks: readonly PoseLandmark[] | null, timestampMs: number): MissionProgressSnapshot;
  getSnapshot(): MissionProgressSnapshot;
}

const DANCE_TRACKED_JOINTS = [
  LANDMARK.LEFT_WRIST,
  LANDMARK.RIGHT_WRIST,
  LANDMARK.LEFT_ELBOW,
  LANDMARK.RIGHT_ELBOW,
  LANDMARK.LEFT_SHOULDER,
  LANDMARK.RIGHT_SHOULDER,
] as const;

export const DANCE_ACTIVE_ENERGY_THRESHOLD = 45;
const DANCE_SAMPLE_WINDOW_MS = 140;
const DANCE_ARM_MIN_SPEED = 0.95;
const DANCE_SHOULDER_MIN_SPEED = 0.28;
const DANCE_VELOCITY_DEADZONE = 0.85;
const DANCE_VELOCITY_MAX_SPAN = 2.6;

export class DanceMissionEngine implements MissionEngine {
  private readonly targetSeconds: number;
  private remainingSeconds: number;
  private anchorRelative: Map<number, { rx: number; ry: number }> | null = null;
  private anchorShoulderY: number | null = null;
  private anchorTimestampMs: number | null = null;
  private lastTickTimestampMs: number | null = null;
  private lastWindowMs = DANCE_SAMPLE_WINDOW_MS;
  private smoothedEnergy = 0;
  private lastActiveAtMs = -Infinity;
  private completed = false;
  private isMoving = false;
  private oneHandOnly = false;
  private hasPose = false;

  constructor(targetSeconds: number) {
    this.targetSeconds = Math.max(1, targetSeconds);
    this.remainingSeconds = this.targetSeconds;
  }

  update(landmarks: readonly PoseLandmark[] | null, timestampMs: number): MissionProgressSnapshot {
    if (this.completed) {
      return this.getSnapshot();
    }

    if (!landmarks) {
      this.hasPose = false;
      this.isMoving = false;
      this.oneHandOnly = false;
      this.smoothedEnergy = Math.max(0, this.smoothedEnergy * 0.55);
      this.anchorRelative = null;
      this.anchorShoulderY = null;
      this.anchorTimestampMs = null;
      this.lastTickTimestampMs = timestampMs;
      return this.getSnapshot();
    }

    this.hasPose = true;
    const center = getTorsoCenter(landmarks);
    const shoulderWidth = getShoulderWidth(landmarks);
    const currentRelative = new Map<number, { rx: number; ry: number }>();

    for (const idx of DANCE_TRACKED_JOINTS) {
      const lm = landmarks[idx];
      if (isVisible(lm, 0.35)) {
        currentRelative.set(idx, {
          rx: (lm!.x - center.x) / shoulderWidth,
          ry: (lm!.y - center.y) / shoulderWidth,
        });
      }
    }

    const ls = landmarks[LANDMARK.LEFT_SHOULDER];
    const rs = landmarks[LANDMARK.RIGHT_SHOULDER];
    const currentShoulderY =
      isVisible(ls, 0.35) && isVisible(rs, 0.35) ? (ls!.y + rs!.y) / 2 : null;

    const tickDtSec =
      this.lastTickTimestampMs !== null
        ? Math.max(0, Math.min(0.6, (timestampMs - this.lastTickTimestampMs) / 1000))
        : 0;
    this.lastTickTimestampMs = timestampMs;

    if (!this.anchorRelative || this.anchorTimestampMs === null) {
      this.anchorRelative = currentRelative;
      this.anchorShoulderY = currentShoulderY;
      this.anchorTimestampMs = timestampMs;
      return this.getSnapshot();
    }

    const windowMs = timestampMs - this.anchorTimestampMs;
    if (windowMs >= DANCE_SAMPLE_WINDOW_MS) {
      this.lastWindowMs = Math.min(600, windowMs);
      const windowSec = Math.max(0.1, Math.min(0.6, windowMs / 1000));
      const speedOf = (idx: number): number => {
        const curr = currentRelative.get(idx);
        const prev = this.anchorRelative?.get(idx);
        if (!curr || !prev) return 0;
        return Math.hypot(curr.rx - prev.rx, curr.ry - prev.ry) / windowSec;
      };

      const lwSpeed = speedOf(LANDMARK.LEFT_WRIST);
      const leSpeed = speedOf(LANDMARK.LEFT_ELBOW);
      const rwSpeed = speedOf(LANDMARK.RIGHT_WRIST);
      const reSpeed = speedOf(LANDMARK.RIGHT_ELBOW);

      const leftPeak = Math.max(lwSpeed, leSpeed);
      const rightPeak = Math.max(rwSpeed, reSpeed);
      const leftArmActive = leftPeak > DANCE_ARM_MIN_SPEED;
      const rightArmActive = rightPeak > DANCE_ARM_MIN_SPEED;

      const armActiveCount = [lwSpeed, leSpeed, rwSpeed, reSpeed].filter(
        (s) => s > DANCE_ARM_MIN_SPEED * 0.85,
      ).length;

      const shoulderBounceSpeed =
        currentShoulderY !== null && this.anchorShoulderY !== null
          ? Math.abs(currentShoulderY - this.anchorShoulderY) / shoulderWidth / windowSec
          : 0;
      const bodyBounceActive = shoulderBounceSpeed > DANCE_SHOULDER_MIN_SPEED;

      this.oneHandOnly = leftArmActive !== rightArmActive && !bodyBounceActive;

      // Require BOTH left & right arms moving (or body bounce with both sides) so 1-hand waving is rejected.
      const qualifiesAsDance =
        leftArmActive && rightArmActive && (armActiveCount >= 2 || bodyBounceActive);

      const combinedVelocity = qualifiesAsDance
        ? (leftPeak + rightPeak) / 2 + shoulderBounceSpeed * 0.7
        : 0;

      const normalizedEnergy = Math.min(
        100,
        Math.max(0, ((combinedVelocity - DANCE_VELOCITY_DEADZONE) / DANCE_VELOCITY_MAX_SPAN) * 100),
      );
      this.smoothedEnergy =
        normalizedEnergy > this.smoothedEnergy
          ? this.smoothedEnergy * 0.3 + normalizedEnergy * 0.7
          : this.smoothedEnergy * 0.55 + normalizedEnergy * 0.45;

      this.anchorRelative = currentRelative;
      this.anchorShoulderY = currentShoulderY;
      this.anchorTimestampMs = timestampMs;
    }

    const movingNow = this.smoothedEnergy >= DANCE_ACTIVE_ENERGY_THRESHOLD;
    if (movingNow) {
      this.lastActiveAtMs = timestampMs;
    }

    // Scale grace window to mobile frame interval so slower devices do not drop active dancing between frames.
    const adaptiveGraceMs = Math.max(450, this.lastWindowMs * 1.6);
    const withinGrace = timestampMs - this.lastActiveAtMs <= adaptiveGraceMs;
    this.isMoving = movingNow || (withinGrace && this.smoothedEnergy >= 30);

    if (this.isMoving && tickDtSec > 0) {
      this.remainingSeconds = Math.max(0, this.remainingSeconds - tickDtSec);
      if (this.remainingSeconds <= 0.01) {
        this.remainingSeconds = 0;
        this.completed = true;
      }
    }

    return this.getSnapshot();
  }

  getSnapshot(): MissionProgressSnapshot {
    const remainingRounded = Math.ceil(this.remainingSeconds);
    const doneSeconds = Math.max(0, this.targetSeconds - this.remainingSeconds);

    let statusMessage = 'Goyang dulu bos! Gerakkan kedua tangan dan badanmu.';
    if (this.completed) {
      statusMessage = 'Gokil, melek juga akhirnya!';
    } else if (!this.hasPose) {
      statusMessage = 'Tubuh keluar frame! Masuk kamera lagi ya.';
    } else if (this.isMoving) {
      statusMessage =
        remainingRounded <= 5
          ? `Mantap, tahan dikit lagi! ${remainingRounded} detik lagi!`
          : 'Asik! Lanjut goyang biar alarm mati!';
    } else if (this.oneHandOnly) {
      statusMessage = 'Jangan satu tangan doang dong! Gerakin kedua tangan sama badan!';
    } else if (this.smoothedEnergy >= 20) {
      statusMessage = 'Kurang heboh nih! Goyang lebih semangat biar lewat garis!';
    } else {
      statusMessage = 'Eh kok diem? Jangan rebahan lagi woy, gerak!';
    }

    return {
      completed: this.completed,
      currentValue: Number(doneSeconds.toFixed(1)),
      targetValue: this.targetSeconds,
      remainingValue: Number(this.remainingSeconds.toFixed(2)),
      isMoving: this.isMoving,
      energyLevel: Math.round(this.smoothedEnergy),
      holdProgress: this.targetSeconds > 0 ? doneSeconds / this.targetSeconds : 0,
      statusMessage,
      skeletonMood: !this.hasPose ? 'warning' : this.isMoving || this.completed ? 'active' : 'idle',
    };
  }
}

export class SquatMissionEngine implements MissionEngine {
  private readonly targetReps: number;
  private reps = 0;
  private stage: 'up' | 'down' = 'up';
  private standingHipY: number | null = null;
  private lastRepAtMs = -Infinity;
  private hasPose = false;
  private completed = false;

  constructor(targetReps: number) {
    this.targetReps = Math.max(1, targetReps);
  }

  update(landmarks: readonly PoseLandmark[] | null, timestampMs: number): MissionProgressSnapshot {
    if (this.completed) return this.getSnapshot();
    if (!landmarks) {
      this.hasPose = false;
      return this.getSnapshot();
    }

    this.hasPose = true;
    const lh = landmarks[LANDMARK.LEFT_HIP];
    const rh = landmarks[LANDMARK.RIGHT_HIP];
    const lk = landmarks[LANDMARK.LEFT_KNEE];
    const rk = landmarks[LANDMARK.RIGHT_KNEE];
    const la = landmarks[LANDMARK.LEFT_ANKLE];
    const ra = landmarks[LANDMARK.RIGHT_ANKLE];

    const leftLegVisible = isVisible(lh) && isVisible(lk) && isVisible(la);
    const rightLegVisible = isVisible(rh) && isVisible(rk) && isVisible(ra);

    let isDown = false;
    let isUp = false;

    if (leftLegVisible || rightLegVisible) {
      const angles: number[] = [];
      if (leftLegVisible) angles.push(calculateAngleDeg(lh!, lk!, la!));
      if (rightLegVisible) angles.push(calculateAngleDeg(rh!, rk!, ra!));
      const avgKneeAngle = angles.reduce((a, b) => a + b, 0) / angles.length;
      isDown = avgKneeAngle < 130;
      isUp = avgKneeAngle > 155;
    } else if (isVisible(lh, 0.35) && isVisible(rh, 0.35)) {
      const hipY = (lh!.y + rh!.y) / 2;
      const shoulderWidth = getShoulderWidth(landmarks);
      if (this.standingHipY === null || hipY < this.standingHipY) {
        this.standingHipY = this.standingHipY === null ? hipY : this.standingHipY * 0.9 + hipY * 0.1;
      }
      const drop = (hipY - this.standingHipY) / shoulderWidth;
      isDown = drop >= 0.38;
      isUp = drop <= 0.14;
    }

    if (this.stage === 'up' && isDown) {
      this.stage = 'down';
    } else if (this.stage === 'down' && isUp) {
      this.stage = 'up';
      this.reps += 1;
      this.lastRepAtMs = timestampMs;
      if (this.reps >= this.targetReps) {
        this.completed = true;
      }
    }

    return this.getSnapshot();
  }

  getSnapshot(): MissionProgressSnapshot {
    const recentlyActive = this.stage === 'down' || this.reps > 0;
    let statusMessage = 'Ayo jongkok penuh lalu berdiri lagi!';
    if (this.completed) {
      statusMessage = 'Mantap, squat tuntas!';
    } else if (!this.hasPose) {
      statusMessage = 'Mundur dikit biar pinggul dan lutut kelihatan ya.';
    } else if (this.stage === 'down') {
      statusMessage = 'Bagus! Sekarang dorong naik berdiri!';
    } else if (this.reps > 0) {
      statusMessage = `Asik, squat ke-${this.reps} masuk! Lanjut ${this.targetReps - this.reps} lagi!`;
    }

    return {
      completed: this.completed,
      currentValue: this.reps,
      targetValue: this.targetReps,
      remainingValue: Math.max(0, this.targetReps - this.reps),
      isMoving: this.stage === 'down' || this.lastRepAtMs > 0,
      energyLevel: this.stage === 'down' ? 85 : Math.min(100, (this.reps / this.targetReps) * 100),
      holdProgress: this.reps / this.targetReps,
      statusMessage,
      skeletonMood: !this.hasPose
        ? 'warning'
        : this.stage === 'down' || this.completed || recentlyActive
          ? 'active'
          : 'idle',
    };
  }
}

export class JumpingJackMissionEngine implements MissionEngine {
  private readonly targetReps: number;
  private reps = 0;
  private stage: 'closed' | 'open' = 'closed';
  private hasPose = false;
  private completed = false;

  constructor(targetReps: number) {
    this.targetReps = Math.max(1, targetReps);
  }

  update(landmarks: readonly PoseLandmark[] | null, _timestampMs = 0): MissionProgressSnapshot {
    void _timestampMs;
    if (this.completed) return this.getSnapshot();
    if (!landmarks) {
      this.hasPose = false;
      return this.getSnapshot();
    }

    this.hasPose = true;
    const ls = landmarks[LANDMARK.LEFT_SHOULDER];
    const rs = landmarks[LANDMARK.RIGHT_SHOULDER];
    const lw = landmarks[LANDMARK.LEFT_WRIST];
    const rw = landmarks[LANDMARK.RIGHT_WRIST];

    if (!isVisible(ls) || !isVisible(rs) || !isVisible(lw, 0.35) || !isVisible(rw, 0.35)) {
      return this.getSnapshot();
    }

    const shoulderY = (ls!.y + rs!.y) / 2;
    const shoulderWidth = getShoulderWidth(landmarks);

    const handsAboveHead = lw!.y < shoulderY - 0.25 * shoulderWidth && rw!.y < shoulderY - 0.25 * shoulderWidth;
    const handsDown = lw!.y > shoulderY + 0.35 * shoulderWidth && rw!.y > shoulderY + 0.35 * shoulderWidth;

    if (this.stage === 'closed' && handsAboveHead) {
      this.stage = 'open';
    } else if (this.stage === 'open' && handsDown) {
      this.stage = 'closed';
      this.reps += 1;
      if (this.reps >= this.targetReps) {
        this.completed = true;
      }
    }

    return this.getSnapshot();
  }

  getSnapshot(): MissionProgressSnapshot {
    let statusMessage = 'Lompat buka tangan tinggi di atas kepala lalu turun!';
    if (this.completed) {
      statusMessage = 'Gokil, jumping jack beres!';
    } else if (!this.hasPose) {
      statusMessage = 'Badan belum kebaca, geser sedikit ke tengah kamera.';
    } else if (this.stage === 'open') {
      statusMessage = 'Sip! Turunkan tangan ke samping badan!';
    } else if (this.reps > 0) {
      statusMessage = `Masuk ${this.reps}/${this.targetReps}! Gas lanjut lompat!`;
    }

    return {
      completed: this.completed,
      currentValue: this.reps,
      targetValue: this.targetReps,
      remainingValue: Math.max(0, this.targetReps - this.reps),
      isMoving: this.stage === 'open' || this.reps > 0,
      energyLevel: this.stage === 'open' ? 90 : Math.min(100, (this.reps / this.targetReps) * 100),
      holdProgress: this.reps / this.targetReps,
      statusMessage,
      skeletonMood: !this.hasPose ? 'warning' : this.stage === 'open' || this.completed ? 'active' : 'idle',
    };
  }
}

function matchesTargetPose(poseId: TargetPoseId, landmarks: readonly PoseLandmark[]): boolean {
  const ls = landmarks[LANDMARK.LEFT_SHOULDER];
  const rs = landmarks[LANDMARK.RIGHT_SHOULDER];
  const le = landmarks[LANDMARK.LEFT_ELBOW];
  const re = landmarks[LANDMARK.RIGHT_ELBOW];
  const lw = landmarks[LANDMARK.LEFT_WRIST];
  const rw = landmarks[LANDMARK.RIGHT_WRIST];
  const lh = landmarks[LANDMARK.LEFT_HIP];
  const rh = landmarks[LANDMARK.RIGHT_HIP];

  if (!isVisible(ls) || !isVisible(rs) || !isVisible(lw, 0.35) || !isVisible(rw, 0.35)) {
    return false;
  }

  const sw = getShoulderWidth(landmarks);
  const shoulderY = (ls!.y + rs!.y) / 2;

  const leftHigh = lw!.y < ls!.y - 0.3 * sw;
  const rightHigh = rw!.y < rs!.y - 0.3 * sw;
  const leftLow = lw!.y > ls!.y + 0.15 * sw;
  const rightLow = rw!.y > rs!.y + 0.15 * sw;

  switch (poseId) {
    case 'hands_up':
      return leftHigh && rightHigh;
    case 'right_up':
      // Front camera is mirrored, so user's physical right arm maps cleanly to landmark right_wrist.
      return rightHigh && leftLow;
    case 'left_up':
      return leftHigh && rightLow;
    case 't_pose': {
      const wristsLevel =
        Math.abs(lw!.y - shoulderY) < 0.45 * sw && Math.abs(rw!.y - shoulderY) < 0.45 * sw;
      const wideSpan = Math.abs(rw!.x - lw!.x) > 2.2 * sw;
      return wristsLevel && wideSpan;
    }
    case 'hands_on_hips': {
      if (!isVisible(lh, 0.35) || !isVisible(rh, 0.35) || !isVisible(le, 0.35) || !isVisible(re, 0.35)) {
        return false;
      }
      const leftNearHip = Math.hypot(lw!.x - lh!.x, lw!.y - lh!.y) < 0.7 * sw;
      const rightNearHip = Math.hypot(rw!.x - rh!.x, rw!.y - rh!.y) < 0.7 * sw;
      const elbowsWide = Math.abs(re!.x - le!.x) > 1.3 * sw;
      return leftNearHip && rightNearHip && elbowsWide;
    }
  }
}

function pickPoseSequence(count: number): TargetPoseId[] {
  const pool = TARGET_POSES.map((p) => p.id);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = tmp;
  }
  const result: TargetPoseId[] = [];
  for (let i = 0; i < count; i += 1) {
    result.push(pool[i % pool.length]!);
  }
  return result;
}

const POSE_HOLD_DURATION_MS = 1500;

export class PoseTargetMissionEngine implements MissionEngine {
  private readonly sequence: TargetPoseId[];
  private currentIndex = 0;
  private holdStartMs: number | null = null;
  private holdProgress = 0;
  private isMatching = false;
  private hasPose = false;
  private completed = false;

  constructor(targetCount: number, customSequence?: readonly TargetPoseId[]) {
    const count = Math.max(1, targetCount);
    this.sequence = customSequence ? [...customSequence].slice(0, count) : pickPoseSequence(count);
  }

  private getCurrentPoseInfo(): TargetPoseInfo {
    const id = this.sequence[Math.min(this.currentIndex, this.sequence.length - 1)] ?? 'hands_up';
    return TARGET_POSES.find((p) => p.id === id) ?? TARGET_POSES[0]!;
  }

  update(landmarks: readonly PoseLandmark[] | null, timestampMs: number): MissionProgressSnapshot {
    if (this.completed) return this.getSnapshot();
    if (!landmarks) {
      this.hasPose = false;
      this.isMatching = false;
      this.holdStartMs = null;
      this.holdProgress = 0;
      return this.getSnapshot();
    }

    this.hasPose = true;
    const poseInfo = this.getCurrentPoseInfo();
    const matched = matchesTargetPose(poseInfo.id, landmarks);
    this.isMatching = matched;

    if (matched) {
      if (this.holdStartMs === null) {
        this.holdStartMs = timestampMs;
      }
      const heldMs = Math.max(0, timestampMs - this.holdStartMs);
      this.holdProgress = Math.min(1, heldMs / POSE_HOLD_DURATION_MS);
      if (heldMs >= POSE_HOLD_DURATION_MS) {
        this.currentIndex += 1;
        this.holdStartMs = null;
        this.holdProgress = 0;
        if (this.currentIndex >= this.sequence.length) {
          this.completed = true;
        }
      }
    } else {
      this.holdStartMs = null;
      this.holdProgress = 0;
    }

    return this.getSnapshot();
  }

  getSnapshot(): MissionProgressSnapshot {
    const poseInfo = this.getCurrentPoseInfo();
    let statusMessage = `Tirukan: ${poseInfo.title}`;
    if (this.completed) {
      statusMessage = 'Semua pose beres! Siap mulai hari!';
    } else if (!this.hasPose) {
      statusMessage = 'Badan belum kelihatan di kamera, mundur sedikit ya.';
    } else if (this.isMatching) {
      statusMessage = `Pas! Tahan pose ${poseInfo.title} sebentar...`;
    }

    return {
      completed: this.completed,
      currentValue: this.currentIndex,
      targetValue: this.sequence.length,
      remainingValue: Math.max(0, this.sequence.length - this.currentIndex),
      isMoving: this.isMatching,
      energyLevel: Math.round(this.holdProgress * 100),
      holdProgress: this.holdProgress,
      targetPoseId: poseInfo.id,
      targetPoseTitle: poseInfo.title,
      targetPoseHint: poseInfo.hint,
      statusMessage,
      skeletonMood: !this.hasPose ? 'warning' : this.isMatching || this.completed ? 'active' : 'idle',
    };
  }
}

export function createMissionEngine(missionType: MissionType, target: number): MissionEngine {
  switch (missionType) {
    case 'dance':
      return new DanceMissionEngine(target);
    case 'squat':
      return new SquatMissionEngine(target);
    case 'jumping_jack':
      return new JumpingJackMissionEngine(target);
    case 'pose_target':
      return new PoseTargetMissionEngine(target);
  }
}
