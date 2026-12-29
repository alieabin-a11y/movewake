import type { BuiltinSoundId } from '../types/alarm';

export interface SynthStep {
  freq: number;
  durationSec: number;
  delaySec: number;
  wave: OscillatorType;
  gain?: number;
}

export interface BuiltinSoundPreset {
  id: BuiltinSoundId;
  name: string;
  vibe: string;
  loopIntervalMs: number;
  steps: readonly SynthStep[];
}

export const DEFAULT_SOUND_ID: BuiltinSoundId = 'builtin:sunrise-chime';

export const BUILTIN_SOUNDS: readonly BuiltinSoundPreset[] = [
  {
    id: 'builtin:sunrise-chime',
    name: 'Sunrise Chime',
    vibe: 'Cerah dan hangat',
    loopIntervalMs: 1800,
    steps: [
      { freq: 523.25, durationSec: 0.28, delaySec: 0, wave: 'sine', gain: 0.5 },
      { freq: 659.25, durationSec: 0.28, delaySec: 0.24, wave: 'sine', gain: 0.55 },
      { freq: 783.99, durationSec: 0.35, delaySec: 0.48, wave: 'triangle', gain: 0.6 },
      { freq: 1046.5, durationSec: 0.55, delaySec: 0.78, wave: 'sine', gain: 0.6 },
    ],
  },
  {
    id: 'builtin:energetic-beat',
    name: 'Energetic Beat',
    vibe: 'Nge-beat buat joget',
    loopIntervalMs: 1200,
    steps: [
      { freq: 146.83, durationSec: 0.14, delaySec: 0, wave: 'triangle', gain: 0.8 },
      { freq: 587.33, durationSec: 0.14, delaySec: 0.15, wave: 'square', gain: 0.35 },
      { freq: 739.99, durationSec: 0.14, delaySec: 0.3, wave: 'square', gain: 0.35 },
      { freq: 146.83, durationSec: 0.14, delaySec: 0.6, wave: 'triangle', gain: 0.8 },
      { freq: 880, durationSec: 0.18, delaySec: 0.75, wave: 'sawtooth', gain: 0.32 },
      { freq: 739.99, durationSec: 0.18, delaySec: 0.95, wave: 'square', gain: 0.32 },
    ],
  },
  {
    id: 'builtin:classic-bell',
    name: 'Classic Bell',
    vibe: 'Weker klasik tegas',
    loopIntervalMs: 1100,
    steps: [
      { freq: 987.77, durationSec: 0.1, delaySec: 0, wave: 'square', gain: 0.35 },
      { freq: 1318.51, durationSec: 0.1, delaySec: 0.12, wave: 'square', gain: 0.35 },
      { freq: 987.77, durationSec: 0.1, delaySec: 0.24, wave: 'square', gain: 0.35 },
      { freq: 1318.51, durationSec: 0.1, delaySec: 0.36, wave: 'square', gain: 0.35 },
      { freq: 987.77, durationSec: 0.14, delaySec: 0.48, wave: 'square', gain: 0.35 },
    ],
  },
  {
    id: 'builtin:upbeat-marimba',
    name: 'Upbeat Marimba',
    vibe: 'Ceria dan ringan',
    loopIntervalMs: 1400,
    steps: [
      { freq: 440, durationSec: 0.16, delaySec: 0, wave: 'triangle', gain: 0.65 },
      { freq: 554.37, durationSec: 0.16, delaySec: 0.18, wave: 'triangle', gain: 0.65 },
      { freq: 659.25, durationSec: 0.16, delaySec: 0.36, wave: 'triangle', gain: 0.65 },
      { freq: 880, durationSec: 0.22, delaySec: 0.54, wave: 'triangle', gain: 0.7 },
      { freq: 659.25, durationSec: 0.22, delaySec: 0.82, wave: 'triangle', gain: 0.6 },
    ],
  },
  {
    id: 'builtin:radar-pulse',
    name: 'Radar Pulse',
    vibe: 'Tegas anti-ketiduran',
    loopIntervalMs: 1250,
    steps: [
      { freq: 880, durationSec: 0.16, delaySec: 0, wave: 'sawtooth', gain: 0.35 },
      { freq: 880, durationSec: 0.16, delaySec: 0.22, wave: 'sawtooth', gain: 0.38 },
      { freq: 1174.66, durationSec: 0.24, delaySec: 0.44, wave: 'sawtooth', gain: 0.4 },
    ],
  },
  {
    id: 'builtin:digital-beep',
    name: 'Digital Beep',
    vibe: 'Bip jam digital',
    loopIntervalMs: 1000,
    steps: [
      { freq: 1046.5, durationSec: 0.09, delaySec: 0, wave: 'square', gain: 0.32 },
      { freq: 1046.5, durationSec: 0.09, delaySec: 0.14, wave: 'square', gain: 0.32 },
      { freq: 1046.5, durationSec: 0.09, delaySec: 0.28, wave: 'square', gain: 0.32 },
      { freq: 1046.5, durationSec: 0.12, delaySec: 0.42, wave: 'square', gain: 0.34 },
    ],
  },
  {
    id: 'builtin:lofi-morning',
    name: 'Lo-Fi Morning',
    vibe: 'Santai berirama',
    loopIntervalMs: 2000,
    steps: [
      { freq: 349.23, durationSec: 0.42, delaySec: 0, wave: 'sine', gain: 0.55 },
      { freq: 440, durationSec: 0.42, delaySec: 0.35, wave: 'sine', gain: 0.5 },
      { freq: 523.25, durationSec: 0.45, delaySec: 0.7, wave: 'triangle', gain: 0.45 },
      { freq: 659.25, durationSec: 0.55, delaySec: 1.1, wave: 'sine', gain: 0.45 },
    ],
  },
  {
    id: 'builtin:soft-harp',
    name: 'Soft Harp',
    vibe: 'Halus mengalir',
    loopIntervalMs: 1900,
    steps: [
      { freq: 392, durationSec: 0.36, delaySec: 0, wave: 'sine', gain: 0.5 },
      { freq: 493.88, durationSec: 0.36, delaySec: 0.2, wave: 'sine', gain: 0.5 },
      { freq: 587.33, durationSec: 0.36, delaySec: 0.4, wave: 'sine', gain: 0.5 },
      { freq: 783.99, durationSec: 0.42, delaySec: 0.6, wave: 'sine', gain: 0.55 },
      { freq: 987.77, durationSec: 0.52, delaySec: 0.85, wave: 'sine', gain: 0.5 },
    ],
  },
];

export function getBuiltinSoundById(soundId: string): BuiltinSoundPreset | undefined {
  return BUILTIN_SOUNDS.find((sound) => sound.id === soundId);
}
