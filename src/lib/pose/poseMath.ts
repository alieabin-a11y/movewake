import { LANDMARK, type FramingStatus, type PoseLandmark } from './poseTypes';

export const MIN_LANDMARK_VISIBILITY = 0.45;

export function isVisible(landmark: PoseLandmark | undefined, minVis = MIN_LANDMARK_VISIBILITY): boolean {
  if (!landmark) return false;
  return (landmark.visibility ?? 1) >= minVis;
}

export function distance2D(a: PoseLandmark, b: PoseLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function calculateAngleDeg(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const bcx = c.x - b.x;
  const bcy = c.y - b.y;
  const magA = Math.hypot(bax, bay);
  const magC = Math.hypot(bcx, bcy);
  if (magA < 1e-5 || magC < 1e-5) return 180;
  const cos = Math.max(-1, Math.min(1, (bax * bcx + bay * bcy) / (magA * magC)));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function getShoulderWidth(landmarks: readonly PoseLandmark[]): number {
  const ls = landmarks[LANDMARK.LEFT_SHOULDER];
  const rs = landmarks[LANDMARK.RIGHT_SHOULDER];
  if (!ls || !rs) return 0.2;
  return Math.max(0.06, distance2D(ls, rs));
}

export function getTorsoCenter(landmarks: readonly PoseLandmark[]): { x: number; y: number } {
  const ls = landmarks[LANDMARK.LEFT_SHOULDER];
  const rs = landmarks[LANDMARK.RIGHT_SHOULDER];
  const lh = landmarks[LANDMARK.LEFT_HIP];
  const rh = landmarks[LANDMARK.RIGHT_HIP];

  const validPoints = [ls, rs, lh, rh].filter((p): p is PoseLandmark => isVisible(p, 0.35));
  if (validPoints.length === 0) {
    return { x: 0.5, y: 0.5 };
  }
  const sumX = validPoints.reduce((acc, p) => acc + p.x, 0);
  const sumY = validPoints.reduce((acc, p) => acc + p.y, 0);
  return {
    x: sumX / validPoints.length,
    y: sumY / validPoints.length,
  };
}

export function smoothLandmarks(
  previous: readonly PoseLandmark[] | null,
  current: readonly PoseLandmark[],
  alpha = 0.72,
): PoseLandmark[] {
  if (!previous || previous.length !== current.length) {
    return current.map((p) => ({ ...p }));
  }

  return current.map((curr, index) => {
    const prev = previous[index];
    if (!prev) return { ...curr };
    return {
      x: prev.x + alpha * (curr.x - prev.x),
      y: prev.y + alpha * (curr.y - prev.y),
      z: prev.z + alpha * (curr.z - prev.z),
      visibility: curr.visibility ?? prev.visibility,
    };
  });
}

export function evaluateFraming(landmarks: readonly PoseLandmark[] | null): FramingStatus {
  if (!landmarks || landmarks.length < 25) {
    return {
      ready: false,
      reason: 'no_person',
      message: 'Belum ada orang kebaca nih. Berdiri di depan kamera ya.',
    };
  }

  const ls = landmarks[LANDMARK.LEFT_SHOULDER];
  const rs = landmarks[LANDMARK.RIGHT_SHOULDER];
  if (!isVisible(ls) || !isVisible(rs)) {
    return {
      ready: false,
      reason: 'partial_body',
      message: 'Mundur dikit dong, bahu sama badan belum masuk frame!',
    };
  }

  const width = distance2D(ls!, rs!);
  if (width > 0.62) {
    return {
      ready: false,
      reason: 'too_close',
      message: 'Terlalu dekat dengan kamera! Mundur 1 sampai 2 meter biar badan sampai pinggang terlihat.',
    };
  }

  const hasHipInFrame =
    (isVisible(landmarks[LANDMARK.LEFT_HIP], 0.45) && landmarks[LANDMARK.LEFT_HIP]!.y <= 0.98) ||
    (isVisible(landmarks[LANDMARK.RIGHT_HIP], 0.45) && landmarks[LANDMARK.RIGHT_HIP]!.y <= 0.98);
  if (!hasHipInFrame) {
    return {
      ready: false,
      reason: 'too_close',
      message: 'Mundur dikit lagi dong sampai pinggang kelihatan biar deteksi skeleton akurat!',
    };
  }

  const hasUpperLimb =
    isVisible(landmarks[LANDMARK.LEFT_ELBOW], 0.35) ||
    isVisible(landmarks[LANDMARK.RIGHT_ELBOW], 0.35);
  if (!hasUpperLimb) {
    return {
      ready: false,
      reason: 'partial_body',
      message: 'Mundur dikit dong, lengan belum kelihatan penuh!',
    };
  }

  return {
    ready: true,
    reason: 'ok',
    message: 'Sip, badan kebaca! Langsung gerak ya!',
  };
}
