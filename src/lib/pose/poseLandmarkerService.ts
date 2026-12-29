import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { PoseLandmark } from './poseTypes';

const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm';
const POSE_LITE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const POSE_FULL_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export interface PoseDetectorHandle {
  detect(source: HTMLVideoElement | HTMLCanvasElement, timestampMs: number): PoseLandmark[] | null;
}

let cachedLandmarkerPromise: Promise<PoseLandmarker> | null = null;

async function createPoseLandmarker(onProgress?: (percent: number, label: string) => void): Promise<PoseLandmarker> {
  onProgress?.(20, 'Menyiapkan mesin MediaPipe WebAssembly...');
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
  const modelUrl = isMobileDevice() ? POSE_LITE_MODEL_URL : POSE_FULL_MODEL_URL;
  onProgress?.(60, 'Memuat model deteksi pose tubuh...');

  try {
    const gpuLandmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelUrl,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.35,
      minPosePresenceConfidence: 0.35,
      minTrackingConfidence: 0.35,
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
      minPoseDetectionConfidence: 0.35,
      minPosePresenceConfidence: 0.35,
      minTrackingConfidence: 0.35,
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
    detect(source: HTMLVideoElement | HTMLCanvasElement, timestampMs: number): PoseLandmark[] | null {
      if (source instanceof HTMLVideoElement) {
        if (source.readyState < 2 || source.videoWidth === 0 || source.videoHeight === 0) {
          return null;
        }
      } else if (source.width === 0 || source.height === 0) {
        return null;
      }
      // MediaPipe VIDEO mode requires strictly increasing timestamps.
      const safeTimestamp = timestampMs <= lastTimestampMs ? lastTimestampMs + 1 : timestampMs;
      lastTimestampMs = safeTimestamp;
      const result = landmarker.detectForVideo(source, safeTimestamp);
      const firstPose = result.landmarks?.[0];
      return firstPose && firstPose.length > 0 ? (firstPose as PoseLandmark[]) : null;
    },
  };
}
