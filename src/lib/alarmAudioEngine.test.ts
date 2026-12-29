import { describe, expect, it, vi } from 'vitest';
import {
  BUILTIN_SOUNDS,
  DEFAULT_SOUND_ID,
  getBuiltinSoundById,
} from './builtinSounds';
import { AlarmAudioEngine } from './alarmAudioEngine';

function createMockAudioContext() {
  const gainParam = {
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };

  const gainNode = {
    gain: gainParam,
    connect: vi.fn(),
    disconnect: vi.fn(),
  };

  const oscillator = {
    type: 'sine' as OscillatorType,
    frequency: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  };

  const bufferSource = {
    buffer: null as AudioBuffer | null,
    loop: false,
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    disconnect: vi.fn(),
  };

  const ctx = {
    currentTime: 0,
    state: 'running' as AudioContextState,
    destination: {},
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    createGain: vi.fn(() => gainNode),
    createOscillator: vi.fn(() => oscillator),
    createBufferSource: vi.fn(() => bufferSource),
    decodeAudioData: vi.fn().mockResolvedValue({ duration: 10 } as AudioBuffer),
  };

  return { ctx, gainParam, oscillator, bufferSource };
}

describe('builtinSounds & AlarmAudioEngine', () => {
  it('provides 8 distinct built-in sound presets with Sunrise Chime as default', () => {
    expect(BUILTIN_SOUNDS).toHaveLength(8);
    expect(getBuiltinSoundById(DEFAULT_SOUND_ID)?.name).toBe('Sunrise Chime');
    const uniqueIds = new Set(BUILTIN_SOUNDS.map((s) => s.id));
    expect(uniqueIds.size).toBe(8);
  });

  it('starts built-in alarm with 5-second fade-in and supports smart ducking', async () => {
    const { ctx, gainParam } = createMockAudioContext();
    const engine = new AlarmAudioEngine({
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    await engine.startAlarm('builtin:energetic-beat');
    expect(engine.isPlaying()).toBe(true);
    expect(gainParam.setValueAtTime).toHaveBeenCalledWith(0.08, 0);
    expect(gainParam.linearRampToValueAtTime).toHaveBeenCalledWith(0.95, 5);

    engine.setDucking(true);
    expect(engine.isDucked()).toBe(true);
    expect(gainParam.setTargetAtTime).toHaveBeenCalledWith(0.24, 0, 0.25);

    engine.setDucking(false);
    expect(engine.isDucked()).toBe(false);
    expect(gainParam.setTargetAtTime).toHaveBeenCalledWith(0.95, 0, 0.25);

    engine.stop();
    expect(engine.isPlaying()).toBe(false);
  });

  it('falls back to Sunrise Chime if a custom track fails to load or decode', async () => {
    const { ctx } = createMockAudioContext();
    ctx.decodeAudioData.mockRejectedValueOnce(new Error('decode error'));

    const engine = new AlarmAudioEngine({
      createAudioContext: () => ctx as unknown as AudioContext,
      resolveCustomTrack: vi.fn().mockResolvedValue({
        id: 'custom:broken',
        name: 'Broken',
        mimeType: 'audio/mpeg',
        sizeBytes: 10,
        createdAt: 1,
        blob: new Blob([new Uint8Array([0, 1, 2])]),
      }),
    });

    const result = await engine.startAlarm('custom:broken');
    expect(result.usedFallback).toBe(true);
    expect(engine.isPlaying()).toBe(true);
    engine.stop();
  });

  it('plays celebration chime cleanly', async () => {
    const { ctx, oscillator } = createMockAudioContext();
    const engine = new AlarmAudioEngine({
      createAudioContext: () => ctx as unknown as AudioContext,
    });

    await engine.playCelebrationChime();
    expect(oscillator.start).toHaveBeenCalled();
  });
});
