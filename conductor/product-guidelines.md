# MoveWake — Product & UX Guidelines

## 1. Visual Direction — "Dawn Dark" (Wayk-Inspired)
Dirancang khusus untuk dipakai di ruangan redup menjelang tidur hingga pagi hari yang masih setengah sadar, tanpa menyilaukan mata namun tetap terbaca jelas dari jarak 1–2 meter saat HP disandarkan.

- **Canvas & Surfaces:**
  - Background utama gelap pekat (deep midnight slate `#0B0F19`, permukaan kartu `#131A2A`, permukaan elevasi `#1B2438`, border halus kontras terjaga).
  - Mode Standby / Nightstand meredupkan aksen ke kontras malam hari yang nyaman di mata agar tidak mengganggu tidur.
- **Accent Palette (Terinspirasi Wayk, Anti-Slop):**
  - **Sky Blue (`#7CC4FA` / `#38BDF8`):** Kartu hitung mundur utama (*Next Alarm Countdown*), garis *skeleton* default saat pose terdeteksi, dan aksen interaktif sekunder.
  - **Solar Sun (`#FBBF24` / `#FDE047`):** Ikon matahari tersenyum saat alarm berbunyi & selesai, angka hitung mundur misi (`15s`), dan status aktif/selebrasi.
  - **Active Emerald (`#34D399`):** Sakelar toggle alarm aktif dan indikator warna *skeleton* saat gerakan/repetisi terhitung aktif.
  - **Alert Coral (`#FB7185`):** Peringatan keluar frame, tubuh diam/pause, atau tombol hapus/batal destruktif.
- **Typography & Distance Legibility:**
  - Angka jam, countdown, dan timer misi menggunakan `tabular-nums` (angka tidak bergeser/goyang saat berubah setiap detik) dengan ukuran besar kontras tinggi agar mudah dibaca dari jarak 1–2 meter.
  - Rasio kontras minimum WCAG AA (`>= 4.5:1` teks normal, `>= 3:1` angka besar & elemen UI).

## 2. Voice & Tone (Playful & Kocak Pagi Hari)
Nada bahasa **Bahasa Indonesia yang santai, playful, dan sedikit kocak** seperti teman sekamar yang membangunkan dengan humor ringan—tetap sopan, hangat, dan tidak pernah menghina.

- **Saat Alarm Berbunyi (Prompt):**
  - *"Goyang dulu bos! Alarm gak bakal mati sendiri 🕺"*
  - *"Bangun woy, matahari udah senyum tuh ☀️"*
- **Saat Framing Kamera:**
  - *"Mundur dikit dong, bahu sama badan belum masuk frame!"*
  - *"Sip, badan kebaca! Langsung gerak ya!"*
- **Saat Misi Berlangsung (Active vs Paused):**
  - Aktif bergerak: *"Mantap, lanjut goyang! 5 detik lagi!"* / *"Asik, squat ke-4 masuk!"*
  - Berhenti bergerak (Pause): *"Eh kok diem? Jangan rebahan lagi woy, gerak!"*
- **Saat Selesai (Celebration):**
  - *"Gokil, melek juga akhirnya! Selamat pagi ☀️"*
- **Error / Fallback (Tetap Empatik & Jelas — Aturan UX Writing):**
  - Untuk izin kamera ditolak atau error teknis, nada beralih menjadi **ringkas, membantu, dan langsung beri solusi** (misalnya: *"Kamera belum diizinkan. Aktifkan izin kamera di browser, atau pakai Mode Darurat biar alarm bisa dimatikan."*).

## 3. Camera, Skeleton & Motion UX Principles
- **Video Cermin (Mirrored):** Feed kamera depan selalu dicerminkan (`scaleX(-1)`) agar gerakan kiri/kanan terasa alami seperti bercermin.
- **Dynamic Skeleton Feedback:**
  - **Biru Langit:** Tubuh terdeteksi, menunggu gerakan atau sedang jeda.
  - **Hijau / Kuning Menyala:** Gerakan terdeteksi aktif (Dance) atau repetisi/pose target valid terhitung.
  - **Merah Lembut / Redup:** Tubuh keluar frame atau terlalu gelap, disertai pesan posisi singkat di bawah badge timer.
- **Badge Timer Kontras Tinggi:** Lencana gelap sudut membulat (*rounded square*) di bagian tengah atas kartu kamera dengan angka kuning besar (`15s`, `4/10`, `2/3`) + label status misi tepat di bawahnya.
- **Audio Feedback Transparan:** Indikator visual halus menunjukkan kapan suara mengecil otomatis (*ducking* saat aktif bergerak) dan kapan kembali keras saat diam.

## 4. Mobile-First & Accessibility Standards
- Semua target sentuh tombol utama, toggle alarm, dan pemilih hari minimal `44×44px`.
- Fokus keyboard (`focus-visible`) dan `aria-label` lengkap untuk kontrol alarm, pratinjau audio, serta fallback non-kamera.
- Menghormati `prefers-reduced-motion` untuk transisi dekoratif tanpa mengganggu responsivitas deteksi pose real-time.
