# MoveWake — Technology Stack

## Frontend & Build Tooling
- **Framework:** React 19 + TypeScript (strict mode)
- **Build Tool:** Vite (fast HMR, modern ES module bundling)
- **Styling:** Tailwind CSS v4 + CSS custom properties untuk token palet *Dawn Dark* (tanpa overhead runtime CSS-in-JS)
- **Icons:** Lucide React + custom SVG untuk ikon Matahari Tersenyum (*MoveWake Sun*) & visual pose target
- **PWA Support:** `vite-plugin-pwa` (Web App Manifest + Service Worker untuk instalasi *Add to Home Screen* & aset offline)

## Computer Vision & Real-Time Pose Tracking
- **Pose Estimation Engine:** `@mediapipe/tasks-vision` (`PoseLandmarker` — model Lite/Full on-device via WebAssembly & WebGL, 33 landmark tubuh real-time)
- **Camera Capture:** Native `navigator.mediaDevices.getUserMedia` (front camera `facingMode: 'user'`, mirrored HTML5 `<canvas>` overlay untuk skeleton dinamis)
- **Motion & Mission Engine (Pure TypeScript Modules):**
  - *Dance Motion Detector* (displacement velocity antar-frame + smoothing + auto-pause)
  - *Squat Rep Counter* (sudut sendi pinggul-lutut-pergelangan dengan hysteresis anti-double-count)
  - *Jumping Jack Counter* (elevasi pergelangan di atas bahu + bukaan kaki)
  - *Pose Target Matcher* (deteksi pose *Hands Up*, *T-Pose*, *Hands on Hips*, *One Hand Up*, *Victory* dengan durasi tahan)

## Audio & Local Persistence
- **Built-in Audio Engine:** Native Web Audio API (`AudioContext`, `OscillatorNode`, `GainNode`) untuk 8 variasi nada sintetis offline, *fade-in* 5 detik, *Smart Audio Ducking*, dan efek selebrasi
- **Custom Audio Playback & Storage:** Native **IndexedDB** untuk menyimpan file audio lokal dari HP/folder *Downloads* (`MP3`, `WAV`, `M4A`, `OGG`, `AAC`) secara persisten & offline, diputar melalui `AudioContext` / `HTMLAudioElement` yang terhubung ke *GainNode* (agar *fade-in* & *ducking* konsisten dengan nada bawaan)
- **Alarm Data Persistence:** `localStorage` (dengan validasi skema JSON & fallback aman)
- **Nightstand / Standby:** Native **Screen Wake Lock API** (`navigator.wakeLock`) dengan deteksi dukungan browser & fallback status

## Testing & Quality Assurance
- **Unit & Component Testing:** Vitest + React Testing Library + `@testing-library/user-event` (`jsdom`)
- **Linting & Type Check:** TypeScript (`tsc --noEmit`) + ESLint
- **Target Coverage:** >80% untuk modul inti (alarm scheduler, motion/pose detectors, audio controller, storage)
