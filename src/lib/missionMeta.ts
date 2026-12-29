import type { MissionType } from '../types/alarm';

export interface MissionMeta {
  type: MissionType;
  label: string;
  shortLabel: string;
  unit: string;
  promptHeadline: string;
  promptSubtext: string;
  description: string;
}

export const MISSION_META: Record<MissionType, MissionMeta> = {
  dance: {
    type: 'dance',
    label: 'Dance / Gerak Bebas',
    shortLabel: 'Dance',
    unit: 'detik',
    promptHeadline: 'Goyang dulu bos! Alarm gak bakal mati sendiri.',
    promptSubtext: 'Gerakkan tangan dan badan bebas di depan kamera. Kalau diam, timer ikut pause.',
    description: 'Joget bebas di depan kamera. Timer otomatis pause kalau kamu diam.',
  },
  squat: {
    type: 'squat',
    label: 'Squat Counter',
    shortLabel: 'Squat',
    unit: 'repetisi',
    promptHeadline: 'Saatnya squat pagi! Bangun woy, jangan rebahan lagi.',
    promptSubtext: 'Jongkok penuh lalu berdiri tegak sampai jumlah repetisi terpenuhi.',
    description: 'Hitung repetisi squat secara otomatis lewat deteksi sendi tubuh.',
  },
  jumping_jack: {
    type: 'jumping_jack',
    label: 'Jumping Jack',
    shortLabel: 'Jumping Jack',
    unit: 'repetisi',
    promptHeadline: 'Lompat buka tangan tinggi! Biar mata langsung melek.',
    promptSubtext: 'Angkat kedua tangan tinggi di atas kepala lalu turunkan ke samping.',
    description: 'Buka-tutup tangan tinggi di atas kepala sampai target tercapai.',
  },
  pose_target: {
    type: 'pose_target',
    label: 'Ikuti Pose Target',
    shortLabel: 'Ikuti Pose',
    unit: 'pose',
    promptHeadline: 'Tirukan pose di layar biar alarm berhenti!',
    promptSubtext: 'Ikuti setiap pose yang muncul dan tahan 1,5 detik sampai terkonfirmasi.',
    description: 'Tirukan pose tubuh bagian atas yang muncul acak dan tahan 1,5 detik.',
  },
};

export const ALL_MISSIONS: readonly MissionMeta[] = [
  MISSION_META.dance,
  MISSION_META.squat,
  MISSION_META.jumping_jack,
  MISSION_META.pose_target,
];

export function formatMissionSummary(missionType: MissionType, target: number): string {
  const meta = MISSION_META[missionType];
  return `${meta.shortLabel} ${target} ${meta.unit}`;
}
