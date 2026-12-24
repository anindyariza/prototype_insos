# SD Negeri 033 Balikpapan Utara | Portal & Absensi IoT (React + Node)

Prototipe presentasi Inovasi Sosial: profil sekolah publik, dashboard absensi real-time, simulator tap kartu RFID dengan pratinjau WhatsApp orang tua, surat sakit/izin, dan tiga peran demo (Admin, Guru, Orang Tua).

Profil dan statistik resmi sekolah bersumber dari [Sekolah Kita Kemendikdasmen](https://sekolah.data.kemendikdasmen.go.id/profil-sekolah/E0D66C7E-30F5-E011-9FBA-459A868B66FC) semester 2026/2027 Gasal (NPSN 30401396). Data 15 siswa contoh, UID RFID, nomor WhatsApp, notifikasi, dan surat sakit adalah **simulasi**, bukan data asli atau pengiriman WhatsApp sungguhan.

## Menjalankan

Butuh Node.js 18 atau lebih baru.

```bash
npm install
npm run dev
```

Buka `http://127.0.0.1:5173`. Perintah `dev` menjalankan dua proses sekaligus:
- API Node/Express di `http://127.0.0.1:3001`
- Frontend React (Vite) di `http://127.0.0.1:5173` dengan proxy `/api` ke port 3001

Untuk mode satu port (build produksi lokal):

```bash
npm run build
npm start
```

Buka `http://127.0.0.1:3001`. Server menyajikan folder `dist` sekaligus API.

`standalone.html` adalah versi satu file offline (React di-inline) yang tetap bisa dibuka langsung dengan klik ganda tanpa server.

## Akun demo

| Peran | Username | Password | Hak akses |
| --- | --- | --- | --- |
| Admin | `admin` | `admin123` | Semua halaman, tap kartu, mode waktu, ekspor CSV, reset simulasi |
| Guru | `guru` | `guru123` | Rincian per kelas, surat sakit, tambah keterangan izin/sakit |
| Orang Tua | `ortu` | `ortu123` | Statistik anak sendiri saja (pilih Aisyah / Keisha / Fathan) |

Akun ini hanya untuk demonstrasi di server lokal (`127.0.0.1`), bukan sistem autentikasi produksi. Token sesi disimpan di `sessionStorage` browser dan divalidasi di memori server.

## API lokal

| Metode | Endpoint | Hak | Fungsi |
| --- | --- | --- | --- |
| GET | `/api/health` | Publik | Status server |
| GET | `/api/public` | Publik | Statistik sekolah & rekap agregat real-time |
| POST | `/api/login` | Publik | Validasi akun demo, mengembalikan token + state sesuai peran |
| GET | `/api/state` | Token | Data sesuai peran (guru tanpa UID/WA, orang tua hanya anaknya) |
| POST | `/api/logout` | Token | Menghapus token sesi |
| POST | `/api/tap` | Admin | Memproses tap kartu, mengubah status/jam, menambah pesan WA & log |
| PATCH | `/api/settings` | Admin | Mengubah mode waktu (`ontime`/`late`) dan suara beep |
| POST | `/api/notes` | Admin, Guru | Menambah keterangan izin/sakit dan mengubah status siswa |
| GET | `/api/export.csv` | Admin | Mengunduh CSV sesuai filter aktif (`q`, `grade`, `status`) |
| POST | `/api/reset` | Admin | Mengembalikan data simulasi ke kondisi awal |

Data tersimpan di `data/state.json` (dibuat otomatis saat pertama kali berjalan). Untuk mengembalikan ke awal lewat terminal: `npm run reset-data`.

Jika API tidak berjalan, frontend otomatis beralih ke mode offline yang menyimpan data di `localStorage` browser agar demo tetap bisa berlanjut. Jika server dimuat ulang saat sesi sedang aktif (HTTP `401`), aplikasi akan mengembalikan Anda ke halaman login agar tidak terjadi perbedaan data antara browser dan server.

Setelah mengubah file di folder `src/`, jalankan kembali `npm run build` sebelum memakai `npm start` agar folder `dist/` ikut diperbarui.
