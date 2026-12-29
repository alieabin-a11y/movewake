import { describe, expect, it, vi } from 'vitest';
import { getSkeletonPalette, renderSkeletonOverlay } from './skeletonRenderer';
import { LANDMARK, type PoseLandmark } from './poseTypes';

describe('skeletonRenderer', () => {
  it('maps skeleton moods to Dawn Dark colors', () => {
    expect(getSkeletonPalette('idle').bone).toBe('#7CC4FA');
    expect(getSkeletonPalette('active').bone).toBe('#34D399');
    expect(getSkeletonPalette('warning').bone).toBe('#FB7185');
  });

  it('draws mirrored bones and joints on canvas without throwing', () => {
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
    } as unknown as CanvasRenderingContext2D;

    const landmarks: PoseLandmark[] = Array.from({ length: 33 }, () => ({
      x: 0.5,
      y: 0.5,
      z: 0,
      visibility: 0.9,
    }));
    landmarks[LANDMARK.LEFT_SHOULDER] = { x: 0.4, y: 0.35, z: 0, visibility: 0.95 };
    landmarks[LANDMARK.RIGHT_SHOULDER] = { x: 0.6, y: 0.35, z: 0, visibility: 0.95 };

    renderSkeletonOverlay(ctx, 400, 600, landmarks, 'active');
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 400, 600);
    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.fill).toHaveBeenCalled();
  });
});
