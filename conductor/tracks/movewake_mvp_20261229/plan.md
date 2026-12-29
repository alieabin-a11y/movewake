# Implementation Plan: MoveWake MVP

## Phase 1: Project Scaffolding, PWA Setup & Design System [checkpoint: 66da45b]
- [x] Task: Scaffold proyek React 19 + Vite + TypeScript + Tailwind CSS v4 + Vitest + PWA 1cd8099
    - [x] Inisialisasi `package.json`, `vite.config.ts` (dengan `vite-plugin-pwa` & runtime caching CDN MediaPipe), `tsconfig.json` (strict), ESLint, dan setup Vitest + React Testing Library (`jsdom`)
    - [x] Verifikasi perintah `npm run typecheck`, `npm run lint`, `CI=true npm test`, dan `npm run build` berjalan bersih
- [x] Task: Bangun fondasi Design Tokens (*Dawn Dark*) & komponen dasar UI (`UI/UX Pro Max` + `Anti-Slop`) 66da45b
    - [x] Tulis tes unit/komponen untuk komponen dasar (tombol aksesibel `>= 44×44px`, toggle alarm, ikon `MoveWakeSun` SVG)
    - [x] Implementasikan CSS variables *Dawn Dark* (`#0B0F19`, Sky Blue, Solar Sun, Emerald, Coral), font `tabular-nums`, utilitas `prefers-reduced-motion`, dan komponen dasar UI
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 2: Alarm Data Layer, Scheduler & Hybrid Audio Engine [checkpoint: a208931]
- [x] Task: Implementasi skema data `Alarm`, repositori `localStorage`, dan kalkulator *Next Alarm Countdown* + Scheduler a208931
    - [x] Tulis tes unit untuk validasi/CRUD `localStorage`, perhitungan hitung mundur lintas hari/minggu, dan pemicu scheduler anti-duplikasi menit
    - [x] Implementasikan modul `alarmStorage.ts` dan `alarmScheduler.ts` hingga seluruh tes lulus
- [x] Task: Implementasi repositori Pustaka Audio Kustom berbasis **IndexedDB** a208931
    - [x] Tulis tes unit untuk simpan, baca daftar, hapus, validasi tipe `audio/*`, dan batas ukuran `<= 15 MB` (dengan mock/in-memory IndexedDB)
    - [x] Implementasikan modul `customAudioStore.ts` untuk penyimpanan file lokal HP/folder *Download* secara offline
- [x] Task: Implementasi **Audio Engine** (8 Variasi Nada Sintetis Web Audio + Playback Audio Kustom + Fade-in 5s + Smart Ducking) a208931
    - [x] Tulis tes unit untuk 8 preset nada bawaan, kurva *fade-in* 5 detik, transisi *Smart Audio Ducking* (active vs paused), fallback otomatis ke *Sunrise Chime* saat file kustom gagal, dan bunyi selebrasi
    - [x] Implementasikan `alarmAudioEngine.ts` (Web Audio `OscillatorNode`/`GainNode` + `HTMLAudioElement`/`AudioBuffer` terhubung ke master `GainNode`)
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 3: Pose-Tracking Core, 4 Mission Engines & Emergency Fallback [checkpoint: 2a720bb]
- [x] Task: Implementasi modul logika murni **Framing Detector** & **4 Misi Gerakan** (Dance, Squat, Jumping Jack, Ikuti Pose Target) 2a720bb
    - [x] Tulis tes unit menggunakan data landmark pose sintetis untuk: deteksi framing tubuh atas, *Dance* velocity + auto-pause, *Squat* rep counter dengan hysteresis, *Jumping Jack* counter dengan hysteresis, dan 5 pose target (*Hands Up*, *T-Pose*, *Right Up*, *Left Up*, *Hands on Hips*) dengan durasi tahan `1,5 detik`
    - [x] Implementasikan modul `poseMath.ts`, `framingDetector.ts`, dan keempat engine misi (`danceMission.ts`, `squatMission.ts`, `jumpingJackMission.ts`, `poseTargetMission.ts`)
- [x] Task: Implementasi layanan **MediaPipe `PoseLandmarker`** & **Dynamic Skeleton Canvas Renderer** 2a720bb
    - [x] Tulis tes unit untuk state loader MediaPipe (loading progress, error/retry, cleanup stream) dan pemetaan warna skeleton dinamis (Sky Blue / Emerald-Gold / Coral)
    - [x] Implementasikan `poseLandmarkerService.ts` (CDN resmi `@mediapipe/tasks-vision` + caching PWA) dan `skeletonRenderer.ts` (mirrored canvas)
- [x] Task: Implementasi logika **Mode Darurat Non-Kamera** (3 Soal Matematika + Tap Urutan Angka 1–9) & timer 10 detik no-pose 2a720bb
    - [x] Tulis tes unit untuk generator 3 soal matematika, validasi urutan angka 1–9 acak, dan pemicu otomatis setelah 10 detik pose tidak terdeteksi
    - [x] Implementasikan `emergencyFallback.ts`
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)

## Phase 4: Full UI Flows, Standby Mode, Camera Challenge & Polish [checkpoint: 1404f49]
- [x] Task: Bangun **Dashboard Alarm**, Modal CRUD Alarm + **Pustaka Audio**, dan Drawer **Tes Alarm Cepat** 1404f49
    - [x] Tulis tes komponen untuk kartu countdown, daftar alarm + toggle, form tambah/edit/hapus alarm (4 misi + target kustom + 8 nada & unggah audio lokal), dan drawer *Tes Alarm*
    - [x] Implementasikan `Dashboard.tsx`, `AlarmFormModal.tsx`, `AudioPickerPanel.tsx`, dan `TestAlarmModal.tsx` dengan microcopy *UX Writing* playful Bahasa Indonesia
- [x] Task: Bangun layar **Cek Posisi Kamera** & **Mode Standby / Jam Meja Tidur (Wake Lock)** 1404f49
    - [x] Tulis tes komponen untuk pratinjau framing kamera, integrasi *Screen Wake Lock API* (beserta fallback browser tak mendukung), dan pra-aktivasi audio
    - [x] Implementasikan `CameraCheckScreen.tsx` dan `StandbyScreen.tsx`
- [x] Task: Bangun alur fullscreen **Alarm Berbunyi → Tantangan Kamera → Mode Darurat → Selebrasi** 1404f49
    - [x] Tulis tes integrasi komponen untuk transisi *Ringing Prompt* → *Camera Mission* (dengan badge timer kontras tinggi, status ducking, & pemicu darurat 10s) → *Emergency Fallback* → *Celebration Screen* serta pembersihan kamera/audio saat selesai
    - [x] Implementasikan `AlarmFlow.tsx`, `RingingPrompt.tsx`, `CameraMissionView.tsx`, `EmergencyFallbackView.tsx`, dan `CelebrationView.tsx`
- [x] Task: Audit Akhir (`Anti-Slop`, `UX Writing`, Aksesibilitas WCAG AA, Coverage `>80%` & Production Build) 1404f49
    - [x] Lakukan verifikasi menyeluruh kontras, target sentuh `>= 44×44px`, layout mobile (`375px`) hingga desktop, keyboard focus, pembersihan komentar, `CI=true npm run test:coverage`, `npm run lint`, `npm run typecheck`, dan `npm run build`
- [x] Task: Phase Verification & Checkpoint (Refer to workflow.md)
