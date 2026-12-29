# MoveWake — Product Definition

## Vision
**MoveWake** adalah aplikasi web progresif (PWA) alarm pagi berbasis kamera dan *pose tracking* real-time yang terinspirasi dari konsep *dance-to-dismiss* (seperti Wayk). Alih-alih mematikan alarm hanya dengan menekan tombol sambil setengah tidur, pengguna wajib benar-benar bangun dan menyelesaikan tantangan gerakan fisik di depan kamera dengan visualisasi kerangka tubuh (*skeleton overlay*) secara langsung.

## Target Users
- Orang yang sering ketiduran lagi (*oversleep*) atau menekan tombol *snooze* secara refleks.
- Pengguna HP (disandarkan di meja/nakas saat tidur) maupun pengguna laptop/desktop yang menginginkan cara bangun pagi yang aktif, seru, dan langsung bisa dijalankan di browser tanpa instalasi toko aplikasi.

## Core Features (MVP)
1. **Manajemen Alarm Lengkap**
   - Tambah, edit, hapus, dan aktifkan/nonaktifkan (toggle) daftar alarm.
   - Pengaturan label alarm, jam/menit, jadwal pengulangan hari (Senin–Minggu), pilihan **4 misi mandiri**, kustomisasi target per alarm, serta pilihan nada alarm (bawaan maupun audio kustom).
   - Kartu hitung mundur menuju alarm aktif terdekat (*Next Alarm Countdown*) di dashboard utama.
   - **Tombol "Tes Alarm" Instan** untuk langsung menguji alur bunyi alarm dan tantangan kamera kapan saja tanpa menunggu jam alarm.
   - Penyimpanan lokal persisten (`localStorage` untuk data alarm + `IndexedDB` untuk file audio kustom) & dukungan PWA dasar.
2. **Cek Posisi Kamera & Mode Standby / Jam Meja Tidur (Nightstand Mode)**
   - **Cek Posisi Kamera:** Pratinjau cepat kamera depan + skeleton sebelum tidur agar pengguna dapat memposisikan sandaran HP (di meja/nakas/sepatu) dan memastikan sudut pandang serta pencahayaan sudah pas.
   - **Mode Standby:** Tampilan jam digital besar berlatar gelap redup ramah malam hari menggunakan **Screen Wake Lock API** (dengan indikator status jika browser belum mendukung) serta pra-aktivasi audio (*audio unlock*) agar alarm pasti berbunyi tepat waktu saat tab terbuka.
3. **Sistem Audio Fleksibel (Variasi Nada Bawaan + Audio Kustom dari HP/Download)**
   - **8 Variasi Nada Sintetis Bawaan (Web Audio API, 100% Offline):** *Sunrise Chime*, *Energetic Beat*, *Classic Bell*, *Upbeat Marimba*, *Radar Pulse*, *Digital Beep*, *Lo-Fi Morning*, dan *Soft Harp* dengan tombol pratinjau nada.
   - **Pustaka Audio Kustom (Upload dari Penyimpanan HP / Folder Download):** Pengguna dapat mengimpor beberapa file audio lokal (`MP3`, `WAV`, `M4A`, `OGG`, `AAC`), menyimpannya secara lokal di **IndexedDB** agar dapat dipakai offline kapan saja, mempratinjau, menghapus, dan menetapkannya ke alarm mana pun. *(Catatan: browser web tidak dapat mengakses daftar ringtone sistem OS secara otomatis, sehingga impor file lokal + 8 variasi nada bawaan menjadi solusi lintas perangkat yang andal).*
   - **Gentle Fade-in (5 detik) & Smart Audio Ducking:** Berlaku untuk nada bawaan maupun audio kustom—volume naik bertahap 5 detik pertama, otomatis mengecil saat tubuh terdeteksi aktif bergerak/mengerjakan misi, dan kembali membesar saat diam.
   - **Audio Fallback Aman:** Jika file audio kustom gagal dimuat, alarm otomatis jatuh kembali (*fallback*) ke nada sintetis bawaan agar alarm tidak pernah bisu.
   - Efek bunyi selebrasi lembut saat tantangan tuntas.
4. **Alur Bangun & 4 Misi Tantangan Kamera (Pose Tracking Real-Time)**
   - **Layar Pemicu Alarm:** Layar gelap ramah mata pagi hari dengan ikon matahari tersenyum, jam aktif, dan ajakan energik Bahasa Indonesia (misalnya: *"Ayo goyang untuk matikan alarm!"*).
   - **Indikator Framing Cepat:** Begitu kamera depan aktif (mode cermin/*mirrored* + *skeleton overlay*), tampil panduan singkat (*"Mundur sedikit agar tubuh terlihat"*) dan misi otomatis berjalan begitu pose tubuh terdeteksi penuh.
   - **4 Misi Mandiri (target dapat diatur per alarm):**
     1. **Dance / Gerak Bebas** (`10` / `15` / `30` detik): Hitung mundur hanya berkurang saat tubuh terdeteksi aktif bergerak; **timer otomatis pause** jika pengguna diam, lalu berlanjut begitu bergerak lagi.
     2. **Squat** (`5` / `10` / `15` repetisi): Menghitung repetisi *squat* penuh secara real-time berdasarkan sudut lutut/pinggul.
     3. **Jumping Jack** (`5` / `10` / `15` repetisi): Menghitung repetisi *jumping jack* berdasarkan bukaan tangan di atas kepala dan kaki.
     4. **Ikuti Pose Target** (`3` / `5` pose): Menampilkan serangkaian pose target (misal angkat kedua tangan, pose T, tangan di pinggang, angkat satu tangan) yang harus ditirukan dan ditahan sejenak.
   - **Layar Selesai:** Feedback visual selebrasi (ikon matahari tersenyum + ucapan selamat pagi) saat alarm berhasil dimatikan.
5. **Mode Darurat (Emergency Fallback — Non-Kamera)**
   - Otomatis ditawarkan (atau dapat dipilih) jika izin kamera ditolak, perangkat tidak memiliki kamera, atau ruangan terlalu gelap untuk deteksi pose.
   - Menggunakan tantangan pengganti non-kamera (**3 soal matematika ringan** atau **tap urutan angka**) agar pengguna tetap benar-benar terjaga.

## Language & Platform
- **Bahasa UI:** Bahasa Indonesia yang santai, ramah, dan energik.
- **Prioritas Perangkat:** Mobile-First (nyaman saat HP disandarkan vertikal dari jarak 1–2 meter, teks & timer terbaca jelas dari jauh) sekaligus responsif dan rapi di Desktop/Laptop.

## Explicit Non-Goals (MVP)
- Tidak memerlukan akun login, backend server, atau database cloud (semua data alarm dan file audio kustom tersimpan lokal di perangkat).
- Tidak mengakses daftar ringtone internal OS secara langsung karena batasan sandbox browser web (digantikan oleh 8 variasi nada bawaan + impor file audio dari penyimpanan HP/folder Download).
- Tidak menyertakan sistem streak/analitik jangka panjang atau snooze kompleks di versi MVP (dapat ditambahkan pada track berikutnya).

## Active Skills for This Project
- `UI/UX Pro Max` — Token desain, ergonomi kontrol alarm/kamera & stack
- `Anti-Slop` — Filter kualitas UI, aksesibilitas & anti-slop
- `UX Writing` — Microcopy tombol, status tantangan, izin kamera & pesan error
- `Context7` — Dokumentasi API library pose-tracking (MediaPipe) & framework terbaru
- `Conductor` — Alur kerja Spec-Driven Development (`conductor/`)
