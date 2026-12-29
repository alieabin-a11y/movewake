# Specification: MoveWake MVP — Pose-Tracking Motion Alarm PWA

## 1. Overview
Membangun aplikasi web progresif (PWA) **MoveWake** dari awal menggunakan React 19, Vite, TypeScript, Tailwind CSS v4, `@mediapipe/tasks-vision`, Web Audio API, dan IndexedDB. Aplikasi ini mengadaptasi konsep alarm *dance-to-dismiss* (Wayk-inspired) dengan 4 misi gerakan kamera real-time (*Dance*, *Squat*, *Jumping Jack*, *Ikuti Pose Target*), sistem audio fleksibel (8 variasi nada sintetis bawaan + unggah audio lokal dari HP/folder *Downloads* via IndexedDB dengan *fade-in* 5 detik & *smart audio ducking*), fitur *Cek Posisi Kamera* & *Mode Standby (Nightstand)* dengan *Screen Wake Lock*, tombol *Tes Alarm* cepat, serta *Mode Darurat* non-kamera anti-curang.

## 2. Core Data Models
- **`Alarm` (`localStorage`):**
  - `id: string`
  - `time: string` (`"HH:mm"`, format 24 jam)
  - `label: string`
  - `enabled: boolean`
  - `repeatDays: number[]` (`0` = Min s.d. `6` = Sab; kosong = sekali berbunyi)
  - `missionType: 'dance' | 'squat' | 'jumping_jack' | 'pose_target'`
  - `missionTarget: number` (Dance: `10 | 15 | 30` detik; Squat/Jumping Jack: `5 | 10 | 15` rep; Pose Target: `3 | 5` pose)
  - `soundId: string` (ID salah satu dari 8 nada bawaan atau ID audio kustom IndexedDB)
  - `createdAt: number`
- **`CustomAudioTrack` (`IndexedDB`):**
  - `id: string`, `name: string`, `mimeType: string`, `sizeBytes: number` (batas 15 MB/file), `blob: Blob`, `createdAt: number`
- **`MissionRuntimeState`:**
  - Status fase: `'ringing_prompt' | 'loading_model' | 'framing' | 'active' | 'paused' | 'completed' | 'fallback'`

## 3. Functional Requirements

### FR-1: Dashboard Alarm & Manajemen CRUD
- Menampilkan **kartu Next Alarm Countdown** berwarna biru langit cerah (`tabular-nums`) yang menghitung mundur real-time menuju jadwal alarm aktif terdekat (termasuk lintas hari/minggu).
- Menampilkan daftar alarm dengan waktu besar, label, chip hari berulang, badge jenis misi + target, nama nada, dan toggle hijau aktif/nonaktif (`>= 44×44px`).
- Modal **Tambah / Edit Alarm** lengkap dengan pemilih waktu, label, hari berulang, pemilih 4 misi mandiri + tombol preset target, pemilih nada (8 bawaan + pustaka audio kustom), dan tombol hapus alarm.
- Semua perubahan alarm tersimpan otomatis ke `localStorage` dengan validasi aman.
- **Scheduler Alarm:** Memeriksa waktu setiap detik dan memicu layar alarm otomatis tepat saat jam/menit & hari cocok (dengan proteksi agar tidak memicu ganda di menit yang sama).

### FR-2: Sistem Audio Fleksibel (Bawaan + Kustom IndexedDB)
- **8 Variasi Nada Sintetis Bawaan (Web Audio API, 100% Offline):**
  1. *Sunrise Chime*
  2. *Energetic Beat*
  3. *Classic Bell*
  4. *Upbeat Marimba*
  5. *Radar Pulse*
  6. *Digital Beep*
  7. *Lo-Fi Morning*
  8. *Soft Harp*
- **Pustaka Audio Kustom (IndexedDB):**
  - Pengguna dapat mengunggah banyak file audio lokal (`accept="audio/*"`: `MP3`, `WAV`, `M4A`, `OGG`, `AAC`) dari penyimpanan HP / folder *Download*, dengan batas validasi `<= 15 MB` per file.
  - Mendukung simpan persisten offline di IndexedDB, daftar pratinjau (*play/stop preview*), hapus file, dan pilih untuk alarm mana pun.
- **Perilaku Pemutaran Alarm:**
  - Loop otomatis hingga tantangan selesai.
  - **Gentle Fade-in (5 detik):** Volume naik halus dari `0.1` ke `1.0` selama 5 detik pertama.
  - **Smart Audio Ducking:** Saat misi kamera aktif mendeteksi gerakan/progres, volume otomatis mengecil (`~0.25`) dengan transisi halus; jika tubuh diam/pause, volume naik kembali (`~0.95`).
  - **Audio Fallback Aman:** Jika file audio kustom korup/gagal decode, otomatis beralih ke *Sunrise Chime* tanpa membuat alarm bisu.
  - Bunyi selebrasi singkat saat misi berhasil diselesaikan.

### FR-3: Cek Posisi Kamera & Mode Standby (Nightstand)
- **Cek Posisi Kamera (Fullscreen):** Membuka pratinjau kamera depan (*mirrored*) + overlay *skeleton* MediaPipe tanpa membunyikan alarm, menampilkan indikator realtime apakah bahu & tubuh bagian atas terbaca jelas (*"Mantap, posisi sandaran HP udah pas!"* vs *"Mundur dikit atau tambah cahaya ya"*), dengan tombol langsung masuk **Mode Standby**.
- **Mode Standby / Jam Meja Tidur (Fullscreen):**
  - Jam digital raksasa redup ramah malam hari (`tabular-nums`), info alarm aktif terdekat & misi yang akan dihadapi.
  - Meminta **Screen Wake Lock API** (`navigator.wakeLock.request('screen')`) dan membuka kunci `AudioContext` saat pengguna menekan tombol masuk Standby, dengan badge status Wake Lock yang jelas (serta peringatan ramah jika browser tidak mendukung Wake Lock).

### FR-4: Layar Pemicu Alarm & 4 Misi Kamera (MediaPipe Pose)
- **Layar Pemicu (*Ringing Prompt*):** Latar gelap pekat, ikon Matahari Tersenyum animasi halus, jam aktif, nama misi, dan teks playful (*"Goyang dulu bos! Alarm gak bakal mati sendiri 🕺"*) dengan tombol besar **"Mulai Tantangan"**.
- **Pemuatan Model AI:** Memuat `PoseLandmarker` (MediaPipe Pose Lite) dari CDN resmi dengan indikator progress pemuatan jelas dan caching otomatis lewat Service Worker PWA agar cepat & siap offline setelah kunjungan pertama.
  - **Kamera, Lampu Layar & Skeleton Dinamis:**
    - Feed kamera depan dicerminkan (`scaleX(-1)`) di dalam kartu membulat dengan header **MoveWake**, jam saat ini, dan lencana timer gelap kontras tinggi di tengah atas (`15s` / `4/10` / `2/3`).
    - **Lampu Layar (Screen Fill-Light):** Tombol toggle untuk menerangi bingkai sekeliling layar kamera dengan cahaya putih hangat dari layar HP/laptop saat kamar redup/gelap (tersedia di Cek Posisi Kamera dan Tantangan Kamera).
  - **Framing Cepat:** Menampilkan pesan *"Mundur dikit dong, bahu sama badan belum masuk frame!"*; begitu landmark tubuh utama terdeteksi jelas, misi otomatis dimulai.
  - **Warna Skeleton Dinamis:** Biru langit saat pose terdeteksi/diam, berubah hijau/kuning menyala saat gerakan terhitung aktif, dan coral/redup saat keluar frame.
- **4 Misi Mandiri (Pure Logic Modules, Unit-Testable):**
  1. **Dance / Gerak Bebas (`10` / `15` / `30` detik):** Menghitung kecepatan perpindahan *relatif* pergelangan tangan/siku/bahu terhadap pusat torso (dinormalisasi terhadap lebar bahu) dengan *EMA smoothing* & *deadzone* agar getaran kecil (*jitter*) maupun curang menggoyang-goyangkan HP diabaikan; menampilkan **Groove / Energy Meter** real-time; timer hanya berkurang saat di atas ambang gerak dan **otomatis pause** saat diam (*"Eh kok diem? Jangan rebahan lagi woy, gerak!"*).
  2. **Squat (`5` / `10` / `15` repetisi):** Mendeteksi transisi berdiri → jongkok → berdiri kembali berdasarkan sudut lutut/pinggul (atau penurunan vertikal pinggul & bahu yang terkalibrasi) dengan *hysteresis* anti-penghitungan ganda.
  3. **Jumping Jack (`5` / `10` / `15` repetisi):** Mendeteksi siklus posisi tertutup ↔ terbuka (kedua pergelangan naik melewati bahu/kepala + bukaan kaki/bahu) dengan *hysteresis*.
  4. **Ikuti Pose Target (`3` / `5` pose):** Memilih secara acak dari 5 pose tubuh atas akurat jarak 1–2m (*Angkat Kedua Tangan*, *Rentang Tangan / T-Pose*, *Tangan Kanan di Atas*, *Tangan Kiri di Atas*, *Tangan di Pinggang*); setiap pose wajib ditahan `1,5 detik` (dengan ring/progress hold) sebelum lanjut ke pose berikutnya.
- **Layar Selebrasi:** Ikon Matahari Tersenyum, ucapan *"Gokil, melek juga akhirnya! Selamat pagi ☀️"*, ringkasan misi selesai, dan tombol kembali ke Dashboard.

### FR-5: Mode Darurat (Emergency Fallback — Non-Kamera)
- **Pemicu Anti-Curang:** Muncul otomatis jika izin kamera ditolak/perangkat tanpa kamera/error kamera, **ATAU** muncul otomatis tombol *"Ruangan gelap / kamera bermasalah? Pakai Mode Darurat"* setelah **10 detik** tubuh gagal terdeteksi.
- **2 Mode Tantangan Pengganti:**
  1. **3 Soal Matematika Ringan** (penjumlahan/pengurangan 2 digit acak, wajib 3 jawaban benar).
  2. **Tap Urutan Angka** (grid 1–9 acak yang harus ditekan berurutan dari 1 sampai 9).
- Menyelesaikan tantangan darurat menghentikan alarm dan menuju layar selebrasi.

### FR-6: Tombol "Tes Alarm" Cepat
- Di Dashboard tersedia tombol **"Tes Alarm"** yang membuka drawer/modal cepat: pengguna bisa memilih mengetes salah satu alarm yang sudah dibuat **atau** langsung memilih salah satu dari 4 misi kamera / Mode Darurat lengkap dengan audio terpilihnya tanpa menunggu jam alarm.

## 4. Non-Functional Requirements
- **Desain & Anti-Slop:** Mengikuti palet *Dawn Dark* (`conductor/product-guidelines.md`), kontras teks WCAG AA (`>= 4.5:1`), angka besar `tabular-nums` terbaca dari jarak 1–2m, target sentuh minimal `44×44px`, navigasi keyboard + `focus-visible`, menghormati `prefers-reduced-motion`.
- **Bahasa & UX Writing:** 100% Bahasa Indonesia — playful & kocak untuk motivasi bangun pagi, namun ringkas, empatik, dan langsung memberi solusi untuk pesan error/izin kamera.
- **PWA & Performa:** `vite-plugin-pwa` dengan Web App Manifest + Service Worker runtime caching untuk aset MediaPipe CDN; deteksi pose berjalan lancar (target `>= 15–30 FPS` di perangkat mobile modern) dan selalu membersihkan stream kamera (`track.stop()`) serta `WakeLock` saat layar ditutup agar tidak menguras baterai/memori.
- **Kualitas & Testing:** TDD dengan Vitest + React Testing Library, cakupan tes `>80%` untuk seluruh modul logika inti (scheduler, 4 pose detectors, audio controller, IndexedDB/localStorage repository, fallback math/sequence logic).

## 5. Acceptance Criteria
1. Pengguna dapat membuat, mengedit, menghapus, dan mengaktifkan/menonaktifkan alarm dengan 4 misi + target kustom + 8 nada bawaan maupun file audio unggahan dari perangkat.
2. File audio lokal (`<= 15 MB`) tersimpan di IndexedDB, bertahan setelah reload halaman, dapat dipratinjau, diputar dengan *fade-in* 5 detik + *smart ducking*, dan otomatis *fallback* jika gagal dimuat.
3. Kartu countdown dashboard akurat menampilkan sisa waktu menuju alarm aktif terdekat; Mode Standby mengaktifkan jam redup + Wake Lock; Cek Posisi Kamera menampilkan skeleton framing real-time.
4. Keempat misi (*Dance*, *Squat*, *Jumping Jack*, *Ikuti Pose Target*) berjalan dengan overlay skeleton dinamis yang berubah warna saat aktif bergerak dan mematikan alarm saat target terpenuhi.
5. Jika kamera ditolak/error atau tubuh tidak terdeteksi selama 10 detik, Mode Darurat (3 soal matematika / tap urutan angka) muncul dan berhasil mematikan alarm.
6. Seluruh unit & component test lulus (`CI=true npm test`), typecheck & lint bersih, dan build produksi (`npm run build`) sukses tanpa error.

## 6. Out of Scope (MVP)
- Autentikasi pengguna, sinkronisasi cloud, atau backend server.
- Akses langsung daftar system ringtone privat OS (batasan browser web).
- Riwayat statistik/streak jangka panjang dan opsi snooze berantai.
