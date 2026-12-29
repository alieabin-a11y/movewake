import type { CustomAudioTrack } from '../types/alarm';
import {
  BUILTIN_SOUNDS,
  DEFAULT_SOUND_ID,
  getBuiltinSoundById,
  type BuiltinSoundPreset,
} from './builtinSounds';
import { defaultCustomAudioStore } from './customAudioStore';

const INITIAL_FADE_GAIN = 0.08;
const FULL_ALARM_GAIN = 0.95;
const DUCKED_ALARM_GAIN = 0.24;
const FADE_IN_SECONDS = 5;

export interface AlarmAudioEngineOptions {
  createAudioContext?: () => AudioContext;
  resolveCustomTrack?: (id: string) => Promise<CustomAudioTrack | null>;
}

export interface StartAlarmResult {
  usedFallback: boolean;
  soundId: string;
}

function defaultCreateAudioContext(): AudioContext {
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    throw new Error('Browser tidak mendukung Web Audio API.');
  }
  return new Ctor();
}

export class AlarmAudioEngine {
  private readonly createAudioContextFn: () => AudioContext;
  private readonly resolveCustomTrackFn: (id: string) => Promise<CustomAudioTrack | null>;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthIntervalId: ReturnType<typeof setInterval> | null = null;
  private bufferSource: AudioBufferSourceNode | null = null;
  private previewTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private playing = false;
  private ducked = false;

  constructor(options: AlarmAudioEngineOptions = {}) {
    this.createAudioContextFn = options.createAudioContext ?? defaultCreateAudioContext;
    this.resolveCustomTrackFn =
      options.resolveCustomTrack ?? ((id) => defaultCustomAudioStore.getTrack(id));
  }

  private async ensureContext(): Promise<AudioContext> {
    if (!this.ctx) {
      this.ctx = this.createAudioContextFn();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  async unlock(): Promise<void> {
    try {
      await this.ensureContext();
    } catch {
      // Ignore if AudioContext is unavailable in non-audio environments.
    }
  }

  isPlaying(): boolean {
    return this.playing;
  }

  isDucked(): boolean {
    return this.ducked;
  }

  private scheduleSynthBurst(ctx: AudioContext, destination: AudioNode, preset: BuiltinSoundPreset): void {
    const startBase = ctx.currentTime;
    for (const step of preset.steps) {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = step.wave;
      osc.frequency.setValueAtTime(step.freq, startBase + step.delaySec);

      const peak = step.gain ?? 0.5;
      const startAt = startBase + step.delaySec;
      const endAt = startAt + step.durationSec;
      noteGain.gain.setValueAtTime(0.001, startAt);
      noteGain.gain.linearRampToValueAtTime(peak, startAt + 0.02);
      noteGain.gain.linearRampToValueAtTime(0.001, endAt);

      osc.connect(noteGain);
      noteGain.connect(destination);
      osc.start(startAt);
      osc.stop(endAt + 0.02);
    }
  }

  private startBuiltinSynth(ctx: AudioContext, masterGain: GainNode, preset: BuiltinSoundPreset): void {
    this.scheduleSynthBurst(ctx, masterGain, preset);
    this.synthIntervalId = setInterval(() => {
      if (!this.playing || !this.ctx || !this.masterGain) return;
      this.scheduleSynthBurst(this.ctx, this.masterGain, preset);
    }, preset.loopIntervalMs);
  }

  async startAlarm(soundId: string, options?: { skipFadeIn?: boolean }): Promise<StartAlarmResult> {
    this.stop();
    const ctx = await this.ensureContext();
    const masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (options?.skipFadeIn) {
      masterGain.gain.setValueAtTime(0.75, now);
    } else {
      masterGain.gain.setValueAtTime(INITIAL_FADE_GAIN, now);
      masterGain.gain.linearRampToValueAtTime(FULL_ALARM_GAIN, now + FADE_IN_SECONDS);
    }

    this.masterGain = masterGain;
    this.playing = true;
    this.ducked = false;

    if (soundId.startsWith('custom:')) {
      try {
        const track = await this.resolveCustomTrackFn(soundId);
        if (!track) {
          throw new Error('Audio kustom tidak ditemukan.');
        }
        const arrayBuffer = await track.blob.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.loop = true;
        source.connect(masterGain);
        source.start(0);
        this.bufferSource = source;
        return { usedFallback: false, soundId };
      } catch {
        const fallbackPreset = getBuiltinSoundById(DEFAULT_SOUND_ID) ?? BUILTIN_SOUNDS[0]!;
        this.startBuiltinSynth(ctx, masterGain, fallbackPreset);
        return { usedFallback: true, soundId: fallbackPreset.id };
      }
    }

    const preset = getBuiltinSoundById(soundId) ?? getBuiltinSoundById(DEFAULT_SOUND_ID) ?? BUILTIN_SOUNDS[0]!;
    this.startBuiltinSynth(ctx, masterGain, preset);
    return { usedFallback: false, soundId: preset.id };
  }

  async previewSound(
    soundId: string,
    durationMs = 4500,
    onEnded?: () => void,
  ): Promise<StartAlarmResult> {
    const result = await this.startAlarm(soundId, { skipFadeIn: true });
    this.previewTimeoutId = setTimeout(() => {
      this.stop();
      onEnded?.();
    }, durationMs);
    return result;
  }

  setDucking(active: boolean): void {
    if (!this.playing || !this.ctx || !this.masterGain) return;
    if (this.ducked === active) return;
    this.ducked = active;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(
      active ? DUCKED_ALARM_GAIN : FULL_ALARM_GAIN,
      now,
      0.25,
    );
  }

  async playCelebrationChime(): Promise<void> {
    try {
      const ctx = await this.ensureContext();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const base = ctx.currentTime;
      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = base + index * 0.1;
        const endAt = startAt + 0.32;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(0.35, startAt + 0.02);
        gain.gain.linearRampToValueAtTime(0.001, endAt);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(endAt + 0.02);
      });
    } catch {
      // Ignore celebration audio errors so completion flow never blocks.
    }
  }

  stop(): void {
    this.playing = false;
    this.ducked = false;
    if (this.previewTimeoutId !== null) {
      clearTimeout(this.previewTimeoutId);
      this.previewTimeoutId = null;
    }
    if (this.synthIntervalId !== null) {
      clearInterval(this.synthIntervalId);
      this.synthIntervalId = null;
    }
    if (this.bufferSource) {
      try {
        this.bufferSource.stop();
        this.bufferSource.disconnect();
      } catch {
        // Ignore already-stopped source nodes.
      }
      this.bufferSource = null;
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore already-disconnected gain nodes.
      }
      this.masterGain = null;
    }
  }
}

export const sharedAlarmAudioEngine = new AlarmAudioEngine();
