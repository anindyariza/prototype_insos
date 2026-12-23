# Prompt Pembuatan Prototype Web & Sistem Absensi IoT — SD Negeri 033 Balikpapan Utara

> **Cara Penggunaan:** Salin seluruh isi di bawah garis ini, lalu tempelkan (*paste*) ke fitur **Canvas** di Gemini atau **Artifacts** di Claude.

---

Bertindaklah sebagai **Senior Full-Stack Developer dan UI/UX Designer**. Buatkan saya sebuah **aplikasi web interaktif satu file (single-file HTML/React lengkap dengan Tailwind CSS & ikon modern)** sebagai *prototype* siap presentasi untuk proyek Inovasi Sosial (Insos) di **SD Negeri 033 Balikpapan Utara**.

Aplikasi ini menggabungkan **Portal Profil Sekolah** dan **Sistem Manajemen Absensi Digital berbasis IoT (Tap Kartu ID/RFID)** yang terintegrasi dengan simulasi **Notifikasi WhatsApp otomatis ke Orang Tua**.

## 1. Identitas & Konteks Sekolah
- **Nama Sekolah:** SD Negeri 033 Balikpapan Utara
- **Alamat:** Jl. Projakal Km 5,5 Komp. Graha Indah RT 06, Kec. Balikpapan Utara, Kota Balikpapan, Prov. Kalimantan Timur
- **Suasana & Nuansa Desain:**
  - Modern, bersih, ramah anak & orang tua, namun tetap profesional untuk laporan manajemen sekolah dan dewan juri.
  - Palet warna: Biru Navy/Biru Laut lembut (melambangkan pendidikan & identitas Kota Balikpapan), aksen Merah-Putih halus khas SD atau Kuning/Oranye hangat (ceria), dengan latar belakang putih bersih.
  - Responsif (rapi saat ditampilkan di layar proyektor laptop maupun *smartphone*).

## 2. Struktur Navigasi & Fitur Utama (Interaktif / Tanpa Error)

Gunakan sistem tab/navigasi yang mulus antar halaman berikut:

### A. Beranda & Profil Sekolah
- **Hero Section:** Menampilkan nama **SD Negeri 033 Balikpapan Utara**, alamat lengkap, slogan inovasi digital, dan tombol aksi cepat menuju *Simulator IoT* & *Dashboard Absensi*.
- **Statistik Singkat:** Total Siswa, Jumlah Rombel (Kelas 1–6), Tingkat Kehadiran Hari Ini (terhubung secara *real-time* dengan data absensi), dan Status Perangkat IoT (*Online*).
- **Profil Singkat & Visi-Misi:** Informasi singkat sekolah, visi-misi, serta fasilitas/keunggulan (seperti Digitalisasi Absensi IoT).
- **Kontak & Lokasi:** Menampilkan alamat lengkap di Komp. Graha Indah RT 06, Balikpapan Utara.

### B. Dashboard Absensi Real-Time (Tampilan Guru / Admin)
- **Kartu Ringkasan Hari Ini:** Total Siswa, Hadir (Tepat Waktu), Terlambat, Izin/Sakit, dan Belum Absen. Angka harus otomatis berubah saat simulasi tap kartu dilakukan.
- **Grafik Visual Sederhana:** Progress bar atau grafik batang/donat untuk persentase kehadiran hari ini dan perbandingan per kelas.
- **Tabel Rekap Absensi Interaktif:**
  - Dilengkapi fitur **pencarian nama/NISN**, **filter berdasarkan Kelas (1–6)**, dan **filter Status Kehadiran**.
  - Kolom: Nama Siswa, Kelas, UID Kartu RFID, Waktu Tap, Status (badge warna: Hijau = Hadir, Kuning = Terlambat, Biru = Izin/Sakit, Abu-abu = Belum Absen), Status WA Ortu (badge *Terkirim*).
  - Fitur tombol **"Export CSV"** (simulasi/unduh data tabel asli ke `.csv` agar terlihat sangat matang saat presentasi).

### C. Simulator Alat IoT & Notifikasi WA Ortu (Fitur Kunci Presentasi!)
Buatkan halaman/panel khusus yang sangat menarik dan mudah didemonstrasikan di depan juri:
- **Mockup Perangkat Reader IoT (Virtual):**
  - Tampilan layaknya mesin absensi RFID di gerbang sekolah lengkap dengan indikator lampu LED (Standby / Hijau Berhasil / Kuning Terlambat) dan layar kecil yang menampilkan nama siswa serta jam saat kartu di-tap.
  - Efek suara *beep* singkat (menggunakan Web Audio API sederhana agar tidak butuh file audio eksternal) saat kartu berhasil di-tap.
- **Pilihan Mode Waktu Simulasi:** Toggle/pilihan **"Simulasi Tepat Waktu (< 07:15 WITA)"** vs **"Simulasi Terlambat (> 07:15 WITA)"** sehingga presenter bisa mendemonstrasikan kedua kondisi di depan juri dengan mudah.
- **Daftar Kartu ID Siswa Virtual:**
  - Tampilkan beberapa Kartu Pelajar SD Negeri 033 Balikpapan Utara yang bisa langsung **diklik (di-tap)** ke alat reader.
- **Simulasi Notifikasi WhatsApp ke Orang Tua (Live Preview):**
  - Setiap kali kartu siswa di-tap, munculkan panel/pop-up bergaya **bubble chat WhatsApp** yang menampilkan pesan otomatis yang terkirim ke nomor WA orang tua/wali, berisi:
    - Nama Sekolah (SDN 033 Balikpapan Utara)
    - Nama Siswa & Kelas
    - Jam Kehadiran (WITA)
    - Status (Hadir Tepat Waktu / Terlambat)
    - Kalimat penutup yang sopan.
  - Catat setiap tap ke dalam **Log Aktivitas Terbaru** dan otomatis memperbarui data di halaman **Dashboard Absensi**.

## 3. Data Dummy
- Buat **12–15 data siswa Indonesia yang realistis** tersebar di Kelas 1 sampai Kelas 6 lengkap dengan:
  - Nama Lengkap, NISN, Kelas, UID Kartu RFID (contoh: `E2:80:11:60`), Nama Orang Tua/Wali, No. WA dummy (`0812-xxxx-xxxx`), Jam Tap (WITA), Status Kehadiran awal (campuran: sudah hadir, terlambat, izin, dan beberapa yang *Belum Absen* agar siap di-tap saat demo).

## 4. Ketentuan Teknis Output
- Hasilkan dalam **satu file kode lengkap** yang langsung berjalan di Canvas/Artifacts tanpa perlu konfigurasi tambahan atau *broken link* gambar.
- Pastikan semua state (absensi baru, filter, pencarian, notifikasi WA, dan reset data simulasi) tersimpan dan berjalan mulus secara *real-time* di sisi klien.
- Tambahkan tombol kecil **"Reset Simulasi"** agar presenter bisa mengulang demo dari awal kapan saja.