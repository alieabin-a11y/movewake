import {
  DEFAULT_MISSION_TARGET,
  MISSION_TARGET_OPTIONS,
  type Alarm,
  type MissionType,
} from '../types/alarm';
import { DEFAULT_SOUND_ID } from './builtinSounds';

export const ALARM_STORAGE_KEY = 'movewake.alarms.v1';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const VALID_MISSIONS: readonly MissionType[] = ['dance', 'squat', 'jumping_jack', 'pose_target'];

export interface AlarmDraft {
  time: string;
  label: string;
  repeatDays: number[];
  missionType: MissionType;
  missionTarget: number;
  soundId: string;
  enabled?: boolean;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeDays(days: unknown): number[] {
  if (!Array.isArray(days)) return [];
  const clean = days
    .filter((d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6);
  return Array.from(new Set(clean)).sort((a, b) => a - b);
}

function isValidMissionType(value: unknown): value is MissionType {
  return typeof value === 'string' && VALID_MISSIONS.includes(value as MissionType);
}

function normalizeMissionTarget(missionType: MissionType, target: unknown): number {
  const allowed = MISSION_TARGET_OPTIONS[missionType];
  if (typeof target === 'number' && allowed.includes(target)) {
    return target;
  }
  return DEFAULT_MISSION_TARGET[missionType];
}

function sanitizeAlarm(raw: unknown): Alarm | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || !candidate.id.trim()) return null;
  if (typeof candidate.time !== 'string' || !TIME_PATTERN.test(candidate.time)) return null;

  const missionType = isValidMissionType(candidate.missionType) ? candidate.missionType : 'dance';
  return {
    id: candidate.id,
    time: candidate.time,
    label: typeof candidate.label === 'string' ? candidate.label.trim().slice(0, 48) : '',
    enabled: typeof candidate.enabled === 'boolean' ? candidate.enabled : true,
    repeatDays: normalizeDays(candidate.repeatDays),
    missionType,
    missionTarget: normalizeMissionTarget(missionType, candidate.missionTarget),
    soundId:
      typeof candidate.soundId === 'string' && candidate.soundId.trim()
        ? candidate.soundId
        : DEFAULT_SOUND_ID,
    createdAt: typeof candidate.createdAt === 'number' ? candidate.createdAt : Date.now(),
  };
}

export function sortAlarmsByTime(alarms: readonly Alarm[]): Alarm[] {
  return [...alarms].sort((a, b) => a.time.localeCompare(b.time) || a.createdAt - b.createdAt);
}

export function createStarterAlarm(): Alarm {
  return {
    id: 'starter-morning-dance',
    time: '06:30',
    label: 'Bangun Pagi',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5],
    missionType: 'dance',
    missionTarget: 15,
    soundId: DEFAULT_SOUND_ID,
    createdAt: 1,
  };
}

export function createAlarmRecord(draft: AlarmDraft): Alarm {
  return {
    id: generateId(),
    time: TIME_PATTERN.test(draft.time) ? draft.time : '07:00',
    label: draft.label.trim().slice(0, 48),
    enabled: draft.enabled ?? true,
    repeatDays: normalizeDays(draft.repeatDays),
    missionType: draft.missionType,
    missionTarget: normalizeMissionTarget(draft.missionType, draft.missionTarget),
    soundId: draft.soundId || DEFAULT_SOUND_ID,
    createdAt: Date.now(),
  };
}

export function loadAlarms(): Alarm[] {
  try {
    const raw = window.localStorage.getItem(ALARM_STORAGE_KEY);
    if (!raw) {
      return [createStarterAlarm()];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [createStarterAlarm()];
    }
    const sanitized = parsed
      .map(sanitizeAlarm)
      .filter((item): item is Alarm => item !== null);
    return sortAlarmsByTime(sanitized);
  } catch {
    return [createStarterAlarm()];
  }
}

export function saveAlarms(alarms: readonly Alarm[]): Alarm[] {
  const sorted = sortAlarmsByTime(alarms);
  try {
    window.localStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Ignore storage quota failures so in-memory alarm scheduling continues.
  }
  return sorted;
}
