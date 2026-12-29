import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Moon, Sun, TriangleAlert } from 'lucide-react';
import { loadPoseDetector } from '../lib/pose/poseLandmarkerService';
import { evaluateFraming, smoothLandmarks } from '../lib/pose/poseMath';
import type { FramingStatus, PoseLandmark } from '../lib/pose/poseTypes';
import { interpolateLandmarks, renderSkeletonOverlay } from '../lib/pose/skeletonRenderer';
import { Button } from './ui/Button';

export interface CameraCheckScreenProps {
  onBack: () => void;
  onProceedToStandby: () => void;
}

export function CameraCheckScreen({ onBack, onProceedToStandby }: CameraCheckScreenProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fillLight, setFillLight] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(15);
  const [loadingLabel, setLoadingLabel] = useState('Membuka kamera depan...');
  const [ready, setReady] = useState(false);
  const [liveFps, setLiveFps] = useState<number | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [framing, setFraming] = useState<FramingStatus>({
    ready: false,
    reason: 'no_person',
    message: 'Sandarkan HP lalu mundur 1 sampai 2 meter untuk cek posisi tubuhmu.',
  });

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let stream: MediaStream | null = null;
    let targetLandmarks: PoseLandmark[] | null = null;
    let displayLandmarks: PoseLandmark[] | null = null;
    let currentMood: 'active' | 'warning' = 'warning';
    let lastVideoTime = -1;
    let lastRenderMs = 0;
    let lastUiSyncMs = 0;
    let fpsFrameCount = 0;
    let fpsWindowStart = performance.now();

    // Offscreen 256x192 canvas keeps MediaPipe inference fast while visible video stays sharp.
    const inferCanvas = document.createElement('canvas');
    inferCanvas.width = 256;
    inferCanvas.height = 192;
    const inferCtx = inferCanvas.getContext('2d', { willReadFrequently: false });

    async function boot() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Browser ini belum mendukung akses kamera. Kamu tetap bisa memakai Mode Darurat saat alarm berbunyi.',
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30 },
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
        setReady(true);

        const tick = (nowMs: number) => {
          if (cancelled) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          const dtSec = lastRenderMs > 0 ? (nowMs - lastRenderMs) / 1000 : 0.016;
          lastRenderMs = nowMs;

          if (v && c && v.readyState >= 2) {
            if (v.currentTime !== lastVideoTime) {
              lastVideoTime = v.currentTime;
              const vw = v.videoWidth || 640;
              const vh = v.videoHeight || 480;
              const scale = 256 / Math.max(vw, vh);
              const iw = Math.max(64, Math.round(vw * scale));
              const ih = Math.max(64, Math.round(vh * scale));
              if (inferCanvas.width !== iw || inferCanvas.height !== ih) {
                inferCanvas.width = iw;
                inferCanvas.height = ih;
              }
              let raw: PoseLandmark[] | null = null;
              if (inferCtx) {
                inferCtx.drawImage(v, 0, 0, iw, ih);
                raw = detector.detect(inferCanvas, nowMs);
              } else {
                raw = detector.detect(v, nowMs);
              }
              targetLandmarks = raw ? smoothLandmarks(targetLandmarks, raw, 0.78) : null;
              const nextFraming = evaluateFraming(targetLandmarks);
              currentMood = nextFraming.ready ? 'active' : 'warning';
              fpsFrameCount += 1;
              if (nowMs - fpsWindowStart >= 1000) {
                setLiveFps(Math.round((fpsFrameCount * 1000) / (nowMs - fpsWindowStart)));
                fpsFrameCount = 0;
                fpsWindowStart = nowMs;
              }
              if (nowMs - lastUiSyncMs >= 160) {
                lastUiSyncMs = nowMs;
                setFraming(nextFraming);
              }
            }

            // Size overlay canvas to display container * DPR for crisp 60 FPS Retina alignment.
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const targetCanvasW = Math.max(1, Math.round(c.clientWidth * dpr));
            const targetCanvasH = Math.max(1, Math.round(c.clientHeight * dpr));
            if (c.width !== targetCanvasW || c.height !== targetCanvasH) {
              c.width = targetCanvasW;
              c.height = targetCanvasH;
            }

            displayLandmarks = interpolateLandmarks(displayLandmarks, targetLandmarks, dtSec, 22);
            const ctx = c.getContext('2d');
            if (ctx) {
              renderSkeletonOverlay(
                ctx,
                c.width,
                c.height,
                displayLandmarks,
                currentMood,
                true,
                v.videoWidth || 640,
                v.videoHeight || 480,
              );
            }
          }
          rafId = window.requestAnimationFrame(tick);
        };
        rafId = window.requestAnimationFrame(tick);
      } catch {
        if (!cancelled) {
          setCameraError(
            'Izin kamera ditolak atau kamera sedang dipakai aplikasi lain. Aktifkan izin kamera di browser lalu coba lagi.',
          );
        }
      }
    }

    void boot();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return (
    <div
      className={`safe-top safe-bottom flex min-h-dvh flex-col px-4 transition-colors duration-200 ${
        fillLight
          ? 'bg-[#FFFDF2] text-[#0B0F19]'
          : 'bg-[var(--mw-bg)] text-[var(--mw-text-primary)]'
      }`}
    >
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 py-2">
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-bold ${
              fillLight
                ? 'border-[#0B0F19]/25 bg-white text-[#0B0F19]'
                : 'border-[var(--mw-border-control)] bg-[var(--mw-surface)] text-[var(--mw-text-primary)]'
            }`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali</span>
          </button>

          <div className="flex items-center gap-2">
            <h1 className="text-base font-extrabold">Cek Posisi Kamera</h1>
            {liveFps !== null && (
              <span className="tabular-nums rounded-lg border border-[var(--mw-border-subtle)] bg-[var(--mw-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--mw-text-secondary)]">
                {liveFps} FPS
              </span>
            )}
          </div>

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
          className={`relative flex-1 overflow-hidden rounded-3xl border-2 bg-black ${
            fillLight
              ? 'border-[#FFFDF2] shadow-[0_0_0_8px_#FFFDF2]'
              : 'border-[var(--mw-border-subtle)]'
          }`}
          style={{ minHeight: '360px' }}
        >
          {cameraError ? (
            <div className="flex h-full min-h-[360px] flex-col items-center justify-center gap-3 p-6 text-center text-[var(--mw-text-primary)]">
              <TriangleAlert className="h-10 w-10 text-[var(--mw-coral)]" aria-hidden="true" />
              <p className="text-base font-extrabold">Kamera tidak bisa dibuka</p>
              <p className="max-w-sm text-sm text-[var(--mw-text-secondary)]">{cameraError}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                width={640}
                height={480}
                className="h-full w-full -scale-x-100 object-cover"
              />
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              />

              {!ready && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0B0F19]/85 p-6 text-center text-[var(--mw-text-primary)]">
                  <p className="text-sm font-bold">{loadingLabel}</p>
                  <div className="h-2.5 w-56 overflow-hidden rounded-full bg-[var(--mw-surface-elevated)]">
                    <div
                      className="h-full rounded-full bg-[var(--mw-sky)] transition-all duration-300"
                      style={{ width: `${loadingProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div
          role="status"
          className={`rounded-2xl border p-4 ${
            framing.ready
              ? 'border-[var(--mw-emerald)] bg-[#0B2A20] text-[#D1FAE5]'
              : 'border-[var(--mw-border-control)] bg-[var(--mw-surface)] text-[var(--mw-text-primary)]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {framing.ready ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mw-emerald)]" aria-hidden="true" />
            ) : (
              <Sun className="mt-0.5 h-5 w-5 shrink-0 text-[var(--mw-sun)]" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-extrabold">
                {framing.ready
                  ? 'Mantap, posisi sandaran HP udah pas!'
                  : framing.message}
              </p>
              <p className="mt-0.5 text-xs opacity-85">
                {fillLight
                  ? 'Lampu Layar sedang menyala untuk membantu menerangi wajah dan bahumu di kamar redup.'
                  : 'Kamar agak gelap? Nyalakan Lampu Layar di kanan atas untuk menerangi dari layar.'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button variant="secondary" onClick={onBack}>
            Kembali ke Dashboard
          </Button>
          <Button variant="primary" onClick={onProceedToStandby}>
            <Moon className="h-4 w-4" aria-hidden="true" />
            <span>Masuk Mode Standby</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
