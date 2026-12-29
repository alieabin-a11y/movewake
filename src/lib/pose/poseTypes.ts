export const LANDMARK = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export type SkeletonMood = 'idle' | 'active' | 'warning';

export type TargetPoseId = 'hands_up' | 't_pose' | 'right_up' | 'left_up' | 'hands_on_hips';

export interface TargetPoseInfo {
  id: TargetPoseId;
  title: string;
  hint: string;
}

export const TARGET_POSES: readonly TargetPoseInfo[] = [
  {
    id: 'hands_up',
    title: 'Angkat Kedua Tangan',
    hint: 'Angkat kedua tangan tinggi di atas bahu',
  },
  {
    id: 't_pose',
    title: 'Pose T (Rentang Tangan)',
    hint: 'Rentangkan kedua tangan lurus ke samping sejajar bahu',
  },
  {
    id: 'right_up',
    title: 'Tangan Kanan di Atas',
    hint: 'Angkat tangan kanan ke atas, turunkan tangan kiri',
  },
  {
    id: 'left_up',
    title: 'Tangan Kiri di Atas',
    hint: 'Angkat tangan kiri ke atas, turunkan tangan kanan',
  },
  {
    id: 'hands_on_hips',
    title: 'Tangan di Pinggang',
    hint: 'Letakkan kedua tangan di pinggang dengan siku terbuka',
  },
];

export interface FramingStatus {
  ready: boolean;
  reason: 'ok' | 'no_person' | 'too_close' | 'partial_body';
  message: string;
}

export interface MissionProgressSnapshot {
  completed: boolean;
  currentValue: number;
  targetValue: number;
  remainingValue: number;
  isMoving: boolean;
  energyLevel: number;
  holdProgress: number;
  targetPoseId?: TargetPoseId;
  targetPoseTitle?: string;
  targetPoseHint?: string;
  statusMessage: string;
  skeletonMood: SkeletonMood;
}
