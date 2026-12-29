import { describe, expect, it, vi } from 'vitest';
import {
  computeCoverProjection,
  getSkeletonPalette,
  interpolateLandmarks,
  renderSkeletonOverlay,
} from './skeletonRenderer';
import { LANDMARK, type PoseLandmark } from './poseTypes';

describe('skeletonRenderer', () => {
  it('maps skeleton moods to Dawn Dark colors', () => {
    expect(getSkeletonPalette('idle').bone).toBe('#7CC4FA');
    expect(getSkeletonPalette('active').bone).toBe('#34D399');
    expect(getSkeletonPalette('warning').bone).toBe('#FB7185');
  });

  it('computes exact object-cover projection for landscape video inside portrait container', () => {
    const proj = computeCoverProjection(360, 640, 640, 480);
    expect(proj.drawHeight).toBeCloseTo(640, 1);
    expect(proj.drawWidth).toBeGreaterThan(360);
    expect(proj.offsetX).toBeLessThan(0);
    expect(proj.offsetY).toBeCloseTo(0, 1);
  });

  it('smoothly interpolates landmarks toward target for 60 FPS rendering', () => {
    const start: PoseLandmark[] = [{ x: 0.2, y: 0.2, z: 0, visibility: 0.9 }];
    const target: PoseLandmark[] = [{ x: 0.8, y: 0.4, z: 0, visibility: 0.9 }];
    const mid = interpolateLandmarks(start, target, 0.016, 20);
    expect(mid?.[0]?.x).toBeGreaterThan(0.2);
    expect(mid?.[0]?.x).toBeLessThan(0.8);
  });

  it('draws mirrored bones and joints on canvas while skipping low-visibility off-screen limbs', () => {
    const ctx = {
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 0,
      lineCap: 'round',
      lineJoin: 'round',
    } as unknown as CanvasRenderingContext2D;

    const landmarks: PoseLandmark[] = Array.from({ length: 33 }, () => ({
      x: 0.5,
      y: 0.5,
      z: 0,
      visibility: 0.2,
    }));
    landmarks[LANDMARK.LEFT_SHOULDER] = { x: 0.4, y: 0.35, z: 0, visibility: 0.95 };
    landmarks[LANDMARK.RIGHT_SHOULDER] = { x: 0.6, y: 0.35, z: 0, visibility: 0.95 };

    renderSkeletonOverlay(ctx, 400, 600, landmarks, 'active', true, 640, 480);
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 400, 600);
    expect(ctx.stroke).toHaveBeenCalledTimes(1);
    expect(ctx.fill).toHaveBeenCalledTimes(2);
  });
});
