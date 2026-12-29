import { useEffect, useRef, useState } from 'react';
import { ShieldAlert, Sun, Volume2, VolumeX } from 'lucide-react';
import type { Alarm } from '../types/alarm';
import { NO_POSE_FALLBACK_TIMEOUT_MS } from '../lib/emergencyFallback';
import { MISSION_META } from '../lib/missionMeta';
import {
  createMissionEngine,
  DANCE_ACTIVE_ENERGY_THRESHOLD,
} from '../lib/pose/missionEngines';
import { loadPoseDetector } from '../lib/pose/poseLandmarkerService';
import { evaluateFraming, smoothLandmarks } from '../lib/pose/poseMath';
import type { MissionProgressSnapshot, PoseLandmark } from '../lib/pose/poseTypes';
import { renderSkeletonOverlay } from '../lib/pose/skeletonRenderer';
import { Button } from './ui/Button';
import { MissionDemoGuide } from './ui/MissionDemoGuide';

export interface CameraMissionViewProps {
  alarm: Alarm;
  now: Date;
  onActiveMotionChange: (isMoving: boolean) => void;
  onComplete: () => void;
  onFallbackRequested: (reason: string) => void;
}

export function CameraMissionView({
  alarm,
  now,
  onActiveMotionChange,
  onComplete,
  onFallbackRequested,
}: CameraMissionViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const onActiveMotionRef = useRef(onActiveMotionChange);
  const onFallbackRef = useRef(onFallbackRequested);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onActiveMotionRef.current = onActiveMotionChange;
    onFallbackRef.current = onFallbackRequested;
  }, [onComplete, onActiveMotionChange, onFallbackRequested]);

  const [fillLight, setFillLight] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(15);
  const [loadingLabel, setLoadingLabel] = useState('Membuka kamera depan...');
  const [modelReady, setModelReady] = useState(false);
  const [isFramed, setIsFramed] = useState(false);
  const [framingHint, setFramingHint] = useState(
    'Mundur dikit dong, bahu sama badan belum masuk frame!',
  );
  const [showEmergencyButton, setShowEmergencyButton] = useState(false);
  const [liveFps, setLiveFps] = useState<number | null>(null);
  const [snapshot, setSnapshot] = useState<MissionProgressSnapshot>(() =>
    createMissionEngine(alarm.missionType, alarm.missionTarget).getSnapshot(),
  );

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let stream: MediaStream | null = null;
    let prevSmoothed: PoseLandmark[] | null = null;
    let framedOnce = false;
    let noPoseSinceMs: number | null = null;
    let lastVideoTime = -1;
    let lastDetectMs = 0;
    let lastUiSyncMs = 0;
    let fpsFrameCount = 0;
    let fpsWindowStart = performance.now();
    const engine = createMissionEngine(alarm.missionType, alarm.missionTarget);

    async function boot() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        onFallbackRef.current('Browser tidak mendukung kamera. Beralih ke Mode Darurat.');
        return;
      }

      try {
        // MediaPipe Pose Lite uses 256x256 internally; 320x240 runs 3-5x faster on mobile WebViews.
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 320, max: 480 },
            height: { ideal: 240, max: 360 },
            frameRate: { ideal: 24, max: 30 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        const detector = await loadPoseDetector((pct, label) => {
          if (!cancelled) {
            setLoadingProgress(pct);
            setLoadingLabel(label);
          }
        });
        if (cancelled) return;
        setModelReady(true);

        const tick = (frameMs: number) => {
          if (cancelled || completedRef.current) return;
          const v = videoRef.current;
          const c = canvasRef.current;

          if (v && c && v.readyState >= 2 && v.currentTime !== lastVideoTime) {
            lastVideoTime = v.currentTime;
            const dtMs = lastDetectMs > 0 ? frameMs - lastDetectMs : 33;
            lastDetectMs = frameMs;

            const targetW = v.videoWidth || 320;
            const targetH = v.videoHeight || 240;
            if (c.width !== targetW || c.height !== targetH) {
              c.width = targetW;
              c.height = targetH;
            }

            const raw = detector.detect(v, frameMs);
            // Use higher alpha when FPS drops so the skeleton stays snappy without trailing behind.
            const adaptiveAlpha = dtMs > 90 ? 0.9 : 0.72;
            const smoothed = raw ? smoothLandmarks(prevSmoothed, raw, adaptiveAlpha) : null;
            prevSmoothed = smoothed;

            const framing = evaluateFraming(smoothed);
            if (framing.ready) {
              if (!framedOnce) {
                framedOnce = true;
                setIsFramed(true);
              }
              noPoseSinceMs = null;
            } else {
              if (noPoseSinceMs === null) {
                noPoseSinceMs = frameMs;
              } else if (frameMs - noPoseSinceMs >= NO_POSE_FALLBACK_TIMEOUT_MS) {
                setShowEmergencyButton(true);
              }
            }

            let nextSnap = engine.getSnapshot();
            if (framedOnce) {
              nextSnap = engine.update(smoothed, frameMs);
              onActiveMotionRef.current(nextSnap.isMoving);
            } else {
              onActiveMotionRef.current(false);
            }

            const ctx = c.getContext('2d');
            if (ctx) {
              renderSkeletonOverlay(
                ctx,
                c.width,
                c.height,
                smoothed,
                framedOnce ? nextSnap.skeletonMood : framing.ready ? 'idle' : 'warning',
                true,
              );
            }

            fpsFrameCount += 1;
            if (frameMs - fpsWindowStart >= 1000) {
              const measuredFps = Math.round((fpsFrameCount * 1000) / (frameMs - fpsWindowStart));
              setLiveFps(measuredFps);
              fpsFrameCount = 0;
              fpsWindowStart = frameMs;
            }

            if (nextSnap.completed && !completedRef.current) {
              completedRef.current = true;
              setSnapshot(nextSnap);
              onActiveMotionRef.current(false);
              onCompleteRef.current();
              return;
            }

            // Throttle React DOM updates to ~7 Hz so mobile WebView keeps maximum FPS for pose inference.
            if (frameMs - lastUiSyncMs >= 140) {
              lastUiSyncMs = frameMs;
              if (!framedOnce) {
                setFramingHint(framing.message);
              }
              setSnapshot(nextSnap);
            }
          }
          rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);
      } catch {
        if (!cancelled) {
          onFallbackRef.current(
            'Izin kamera ditolak atau kamera tidak tersedia. Selesaikan Mode Darurat untuk mematikan alarm.',
          );
        }
      }
    }

    void boot();

    return () => {
      cancelled = true;
      onActiveMotionRef.current(false);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [alarm.missionType, alarm.missionTarget]);

  const meta = MISSION_META[alarm.missionType];
  const liveClock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const badgePrimary =
    alarm.missionType === 'dance'
      ? `${Math.ceil(snapshot.remainingValue)}s`
      : `${snapshot.currentValue}/${snapshot.targetValue}`;

  return (
    <div
      className={`safe-top safe-bottom flex min-h-dvh flex-col px-3.5 transition-colors duration-200 sm:px-6 ${
        fillLight
          ? 'bg-[#FFFDF2] text-[#0B0F19]'
          : 'bg-[var(--mw-bg)] text-[var(--mw-text-primary)]'
      }`}
    >
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-3 py-2">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="tabular-nums text-sm font-extrabold opacity-85">{liveClock}</span>
            {liveFps !== null && (
              <span className="tabular-nums rounded-lg border border-[var(--mw-border-subtle)] bg-[var(--mw-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--mw-text-secondary)]">
                {liveFps} FPS
              </span>
            )}
          </div>
          <span className="text-lg font-extrabold tracking-tight text-[var(--mw-sky-strong)]">
            MoveWake
          </span>
          <button
            type="button"
            aria-pressed={fillLight}
            onClick={() => setFillLight((v) => !v)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition-colors ${
              fillLight
                ? 'border-[#0B0F19] bg-[#0B0F19] text-[#FDE047]'
                : 'border-[var(--mw-sun)]/60 bg-[var(--mw-surface)] text-[var(--mw-sun-bright)]'
            }`}
          >
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span>{fillLight ? 'Lampu ON' : 'Lampu Layar'}</span>
          </button>
        </header>

        <div
          className={`relative flex-1 overflow-hidden rounded-[2rem] border-2 bg-black ${
            fillLight
              ? 'border-[#FFFDF2] shadow-[0_0_0_10px_#FFFDF2]'
              : 'border-[var(--mw-border-subtle)]'
          }`}
          style={{ minHeight: '420px' }}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            width={320}
            height={240}
            className="h-full w-full -scale-x-100 object-cover"
          />
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />

          <div className="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-2 px-4">
            <div className="min-w-28 rounded-3xl border border-white/15 bg-[#0B0F19]/92 px-6 py-3.5 text-center">
              <p className="tabular-nums text-5xl leading-none font-extrabold text-[var(--mw-sun-bright)]">
                {badgePrimary}
              </p>
              <p className="mt-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--mw-text-secondary)]">
                {meta.shortLabel}
              </p>
            </div>

            {(alarm.missionType === 'squat' || alarm.missionType === 'jumping_jack') && (
              <div className="w-full max-w-sm">
                <MissionDemoGuide missionType={alarm.missionType} compact />
              </div>
            )}

            {alarm.missionType === 'pose_target' && snapshot.targetPoseTitle && isFramed && (
              <div className="w-full max-w-sm space-y-2 rounded-2xl border border-[var(--mw-sky)]/50 bg-[#0B0F19]/90 p-3">
                <MissionDemoGuide
                  missionType="pose_target"
                  targetPoseId={snapshot.targetPoseId}
                  compact
                />
                <div className="px-1 text-center">
                  <p className="text-sm font-extrabold text-[var(--mw-sky)]">
                    {snapshot.targetPoseTitle}
                  </p>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--mw-surface-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--mw-emerald)] transition-all duration-100"
                      style={{ width: `${Math.round(snapshot.holdProgress * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="absolute inset-x-3 bottom-3 space-y-2">
            {alarm.missionType === 'dance' && isFramed && (
              <div className="rounded-2xl border border-white/10 bg-[#0B0F19]/88 px-3.5 py-2.5">
                <div className="mb-1 flex items-center justify-between text-xs font-bold text-[var(--mw-text-secondary)]">
                  <span>Groove Meter (lewati garis untuk jalan)</span>
                  <span className="tabular-nums text-[var(--mw-sun-bright)]">
                    {snapshot.energyLevel}%
                  </span>
                </div>
                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--mw-surface-elevated)]">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      snapshot.isMoving ? 'bg-[var(--mw-emerald)]' : 'bg-[var(--mw-sky)]'
                    }`}
                    style={{ width: `${Math.max(4, snapshot.energyLevel)}%` }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 w-0.5 bg-[var(--mw-sun-bright)]"
                    style={{ left: `${DANCE_ACTIVE_ENERGY_THRESHOLD}%` }}
                  />
                </div>
              </div>
            )}

            <div
              role="status"
              className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0B0F19]/90 px-4 py-3 text-[var(--mw-text-primary)]"
            >
              <p className="text-sm font-extrabold">
                {!isFramed ? framingHint : snapshot.statusMessage}
              </p>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold ${
                  snapshot.isMoving
                    ? 'bg-[#0B2A20] text-[var(--mw-emerald)]'
                    : 'bg-[#3B1722] text-[var(--mw-coral-soft)]'
                }`}
              >
                {snapshot.isMoving ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Volume pelan</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Volume penuh</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {!modelReady && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0B0F19]/90 p-6 text-center text-[var(--mw-text-primary)]">
              <p className="text-sm font-bold">{loadingLabel}</p>
              <div className="h-2.5 w-56 overflow-hidden rounded-full bg-[var(--mw-surface-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--mw-sky)] transition-all duration-300"
                  style={{ width: `${loadingProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {showEmergencyButton && (
          <div className="rounded-2xl border border-[var(--mw-coral)] bg-[#2A1219] p-3.5 text-[var(--mw-text-primary)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 shrink-0 text-[var(--mw-coral)]" aria-hidden="true" />
                <p className="text-xs font-bold text-[var(--mw-coral-soft)]">
                  Kamar terlalu gelap atau pose tidak kebaca? Nyalakan Lampu Layar atau pindah ke Mode Darurat.
                </p>
              </div>
              <Button
                variant="danger"
                onClick={() =>
                  onFallbackRequested('Tubuh belum terdeteksi selama 10 detik. Selesaikan tantangan pengganti ini.')
                }
              >
                Pakai Mode Darurat
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
