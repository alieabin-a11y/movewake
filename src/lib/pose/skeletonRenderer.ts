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

// Omit face/nose dot so the overlay stays clean like a sleek body wireframe.
const SKELETON_JOINTS: readonly number[] = [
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

const RENDER_MIN_VISIBILITY = 0.55;

export interface SkeletonPalette {
  bone: string;
  joint: string;
}

export interface CoverProjection {
  scale: number;
  offsetX: number;
  offsetY: number;
  drawWidth: number;
  drawHeight: number;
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

export function computeCoverProjection(
  containerWidth: number,
  containerHeight: number,
  videoWidth: number,
  videoHeight: number,
): CoverProjection {
  const safeVideoW = Math.max(1, videoWidth);
  const safeVideoH = Math.max(1, videoHeight);
  const scale = Math.max(containerWidth / safeVideoW, containerHeight / safeVideoH);
  const drawWidth = safeVideoW * scale;
  const drawHeight = safeVideoH * scale;
  const offsetX = (containerWidth - drawWidth) / 2;
  const offsetY = (containerHeight - drawHeight) / 2;
  return { scale, offsetX, offsetY, drawWidth, drawHeight };
}

export function interpolateLandmarks(
  currentDisplay: readonly PoseLandmark[] | null,
  target: readonly PoseLandmark[] | null,
  dtSec: number,
  responsiveness = 20,
): PoseLandmark[] | null {
  if (!target) return null;
  if (!currentDisplay || currentDisplay.length !== target.length) {
    return target.map((pt) => ({ ...pt }));
  }

  const blend = 1 - Math.exp(-Math.max(0.001, Math.min(0.1, dtSec)) * responsiveness);
  return target.map((tgt, idx) => {
    const cur = currentDisplay[idx];
    if (!cur) return { ...tgt };
    return {
      x: cur.x + (tgt.x - cur.x) * blend,
      y: cur.y + (tgt.y - cur.y) * blend,
      z: cur.z + (tgt.z - cur.z) * blend,
      visibility: tgt.visibility ?? cur.visibility,
    };
  });
}

function isRenderablePoint(pt: PoseLandmark | undefined): pt is PoseLandmark {
  if (!isVisible(pt, RENDER_MIN_VISIBILITY)) return false;
  return pt!.x >= -0.05 && pt!.x <= 1.05 && pt!.y >= -0.05 && pt!.y <= 1.05;
}

export function renderSkeletonOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarks: readonly PoseLandmark[] | null,
  mood: SkeletonMood,
  mirrored = true,
  videoWidth = width,
  videoHeight = height,
): void {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks || landmarks.length === 0) return;

  const palette = getSkeletonPalette(mood);
  const proj = computeCoverProjection(width, height, videoWidth, videoHeight);
  const toX = (normX: number) => proj.offsetX + (mirrored ? 1 - normX : normX) * proj.drawWidth;
  const toY = (normY: number) => proj.offsetY + normY * proj.drawHeight;

  const minSide = Math.min(width, height);
  ctx.save();
  ctx.strokeStyle = palette.bone;
  ctx.lineWidth = Math.max(3.5, Math.min(6.5, minSide * 0.011));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const [startIdx, endIdx] of SKELETON_CONNECTIONS) {
    const a = landmarks[startIdx];
    const b = landmarks[endIdx];
    if (!isRenderablePoint(a) || !isRenderablePoint(b)) continue;
    ctx.beginPath();
    ctx.moveTo(toX(a.x), toY(a.y));
    ctx.lineTo(toX(b.x), toY(b.y));
    ctx.stroke();
  }

  ctx.fillStyle = palette.joint;
  const radius = Math.max(3.5, Math.min(6, minSide * 0.011));
  for (const idx of SKELETON_JOINTS) {
    const pt = landmarks[idx];
    if (!isRenderablePoint(pt)) continue;
    ctx.beginPath();
    ctx.arc(toX(pt.x), toY(pt.y), radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
