import { beforeEach, describe, expect, it, vi } from 'vitest';

const detectForVideoMock = vi.fn();
const createFromOptionsMock = vi.fn();
const forVisionTasksMock = vi.fn();

vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: {
    forVisionTasks: (...args: unknown[]) => forVisionTasksMock(...args),
  },
  PoseLandmarker: {
    createFromOptions: (...args: unknown[]) => createFromOptionsMock(...args),
  },
}));

describe('poseLandmarkerService', () => {
  beforeEach(() => {
    vi.resetModules();
    detectForVideoMock.mockReset();
    createFromOptionsMock.mockReset();
    forVisionTasksMock.mockReset();
  });

  it('loads GPU model, falls back to CPU on GPU failure, and enforces monotonic timestamps', async () => {
    forVisionTasksMock.mockResolvedValue({ wasm: true });
    createFromOptionsMock
      .mockRejectedValueOnce(new Error('WebGL unavailable'))
      .mockResolvedValueOnce({ detectForVideo: detectForVideoMock });

    detectForVideoMock.mockReturnValue({
      landmarks: [[{ x: 0.5, y: 0.4, z: 0, visibility: 0.9 }]],
    });

    const { loadPoseDetector } = await import('./poseLandmarkerService');
    const progressEvents: number[] = [];
    const detector = await loadPoseDetector((pct) => progressEvents.push(pct));

    expect(createFromOptionsMock).toHaveBeenCalledTimes(2);
    expect(progressEvents).toContain(100);

    const fakeVideo = { readyState: 2, videoWidth: 640, videoHeight: 480 } as HTMLVideoElement;
    const pose1 = detector.detect(fakeVideo, 100);
    const pose2 = detector.detect(fakeVideo, 100);

    expect(pose1).toHaveLength(1);
    expect(pose2).toHaveLength(1);
    expect(detectForVideoMock).toHaveBeenNthCalledWith(1, fakeVideo, 100);
    expect(detectForVideoMock).toHaveBeenNthCalledWith(2, fakeVideo, 101);
  });
});
