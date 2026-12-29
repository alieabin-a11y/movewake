export type MissionType = 'dance' | 'squat' | 'jumping_jack' | 'pose_target';

export type AlarmSoundId = string;

export interface Alarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
  repeatDays: number[];
  missionType: MissionType;
  missionTarget: number;
  soundId: AlarmSoundId;
  createdAt: number;
}

export interface CustomAudioTrackMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
}

export interface CustomAudioTrack extends CustomAudioTrackMeta {
  blob: Blob;
}

export type BuiltinSoundId =
  | 'builtin:sunrise-chime'
  | 'builtin:energetic-beat'
  | 'builtin:classic-bell'
  | 'builtin:upbeat-marimba'
  | 'builtin:radar-pulse'
  | 'builtin:digital-beep'
  | 'builtin:lofi-morning'
  | 'builtin:soft-harp';

export type MissionRuntimePhase =
  | 'ringing_prompt'
  | 'loading_model'
  | 'framing'
  | 'active'
  | 'paused'
  | 'completed'
  | 'fallback';

export const MISSION_TARGET_OPTIONS: Record<MissionType, readonly number[]> = {
  dance: [10, 15, 30],
  squat: [5, 10, 15],
  jumping_jack: [5, 10, 15],
  pose_target: [3, 5],
};

export const DEFAULT_MISSION_TARGET: Record<MissionType, number> = {
  dance: 15,
  squat: 10,
  jumping_jack: 10,
  pose_target: 3,
};
