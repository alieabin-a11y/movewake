import { isVisible } from './poseMath';
import { LANDMARK, type PoseLandmark, type SkeletonMood } from './poseTypes';

const SKELETON_CONNECTIONS: readonly [number, number][] = [
  [LANDMARK.LEFT_SHOULDER, LANDMARK.RIGHT_SHOULDER],
  [LANDMARK.LEFT_SHOULDER, LANDMARK.LEFT_ELBOW],
  [LANDMARK.LEFT_ELBOW, LANDMARK.LEFT_WRIST],
  [LANDMARK.RIGHT_SHOULDER, LANDMARK.RIGHT_ELBOW],
  [LANDMARK.RIGHT_ELBOW, LANDMARK.RIGHT_WRIST],
  [LANDMARK.LEFT_SHOULDER, LANDMARK.LEFT_HIP],
  [LANDMARK.RIGHT_SHOULDER, LANDMARK.RIGHT_HIP],
  [LANDMARK.LEFT_HIP, LANDMARK.RIGHT_HIP],
  [LANDMARK.LEFT_HIP, LANDMARK.LEFT_KNEE],
  [LANDMARK.LEFT_KNEE, LANDMARK.LEFT_ANKLE],
  [LANDMARK.RIGHT_HIP, LANDMARK.RIGHT_KNEE],
  [LANDMARK.RIGHT_KNEE, LANDMARK.RIGHT_ANKLE],
];

const SKELETON_JOINTS: readonly number[] = [
  LANDMARK.NOSE,
  LANDMARK.LEFT_SHOULDER,
  LANDMARK.RIGHT_SHOULDER,
  LANDMARK.LEFT_ELBOW,
  LANDMARK.RIGHT_ELBOW,
  LANDMARK.LEFT_WRIST,
  LANDMARK.RIGHT_WRIST,
  LANDMARK.LEFT_HIP,
  LANDMARK.RIGHT_HIP,
  LANDMARK.LEFT_KNEE,
  LANDMARK.RIGHT_KNEE,
  LANDMARK.LEFT_ANKLE,
  LANDMARK.RIGHT_ANKLE,
];

export interface SkeletonPalette {
  bone: string;
  joint: string;
}

export function getSkeletonPalette(mood: SkeletonMood): SkeletonPalette {
  switch (mood) {
    case 'active':
      return { bone: '#34D399', joint: '#FDE047' };
    case 'warning':
      return { bone: '#FB7185', joint: '#FDA4AF' };
    case 'idle':
    default:
      return { bone: '#7CC4FA', joint: '#E0F2FE' };
  }
}

export function renderSkeletonOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarks: readonly PoseLandmark[] | null,
  mood: SkeletonMood,
  mirrored = true,
): void {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks || landmarks.length === 0) return;

  const palette = getSkeletonPalette(mood);
  const toX = (normX: number) => (mirrored ? (1 - normX) * width : normX * width);
  const toY = (normY: number) => normY * height;

  ctx.save();
  ctx.strokeStyle = palette.bone;
  ctx.lineWidth = Math.max(4, Math.min(7, width * 0.014));
  ctx.lineCap = 'round';

  for (const [startIdx, endIdx] of SKELETON_CONNECTIONS) {
    const a = landmarks[startIdx];
    const b = landmarks[endIdx];
    if (!isVisible(a, 0.35) || !isVisible(b, 0.35)) continue;
    ctx.beginPath();
    ctx.moveTo(toX(a!.x), toY(a!.y));
    ctx.lineTo(toX(b!.x), toY(b!.y));
    ctx.stroke();
  }

  ctx.fillStyle = palette.joint;
  const radius = Math.max(4.5, Math.min(8, width * 0.016));
  for (const idx of SKELETON_JOINTS) {
    const pt = landmarks[idx];
    if (!isVisible(pt, 0.35)) continue;
    ctx.beginPath();
    ctx.arc(toX(pt!.x), toY(pt!.y), radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
