import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { PoseLandmark } from './poseTypes';

const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';
const POSE_LITE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export interface PoseDetectorHandle {
  detect(video: HTMLVideoElement, timestampMs: number): PoseLandmark[] | null;
}

let cachedLandmarkerPromise: Promise<PoseLandmarker> | null = null;

async function createPoseLandmarker(onProgress?: (percent: number, label: string) => void): Promise<PoseLandmarker> {
  onProgress?.(20, 'Menyiapkan mesin MediaPipe WebAssembly...');
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
  onProgress?.(60, 'Memuat model deteksi pose tubuh...');

  try {
    const gpuLandmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: POSE_LITE_MODEL_URL,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.45,
      minPosePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });
    onProgress?.(100, 'Deteksi pose siap.');
    return gpuLandmarker;
  } catch {
    onProgress?.(75, 'Beralih ke mode CPU agar kompatibel...');
    const cpuLandmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: POSE_LITE_MODEL_URL,
        delegate: 'CPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.45,
      minPosePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });
    onProgress?.(100, 'Deteksi pose siap.');
    return cpuLandmarker;
  }
}

export async function loadPoseDetector(
  onProgress?: (percent: number, label: string) => void,
): Promise<PoseDetectorHandle> {
  if (!cachedLandmarkerPromise) {
    cachedLandmarkerPromise = createPoseLandmarker(onProgress).catch((err) => {
      cachedLandmarkerPromise = null;
      throw err;
    });
  } else {
    onProgress?.(100, 'Model deteksi pose siap dari cache.');
  }

  const landmarker = await cachedLandmarkerPromise;
  let lastTimestampMs = -1;

  return {
    detect(video: HTMLVideoElement, timestampMs: number): PoseLandmark[] | null {
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        return null;
      }
      // MediaPipe VIDEO mode requires strictly increasing timestamps.
      const safeTimestamp = timestampMs <= lastTimestampMs ? lastTimestampMs + 1 : timestampMs;
      lastTimestampMs = safeTimestamp;
      const result = landmarker.detectForVideo(video, safeTimestamp);
      const firstPose = result.landmarks?.[0];
      return firstPose && firstPose.length > 0 ? (firstPose as PoseLandmark[]) : null;
    },
  };
}
