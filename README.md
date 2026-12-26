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
| Admin | `admin` | `033sdngraha5` | Semua halaman, tap kartu, mode waktu, ekspor CSV, kelola akun login lewat CSV, reset simulasi |
| Guru | NIP 18 digit guru | Kata terakhir nama guru | Rincian per kelas, surat sakit, tambah keterangan izin/sakit |
| Orang Tua | NISN 10 digit anak | Kata terakhir nama anak | Statistik anak sendiri sesuai NISN yang dipakai saat masuk |

Contoh akun bawaan:

| Peran | Nama | Username | Password |
| --- | --- | --- | --- |
| Admin | Admin Sekolah | `admin` | `033sdngraha5` |
| Guru | Dewi Anggraini (Kelas 1) | `198504122010012005` | `Anggraini` |
| Guru | Wulandari (Kelas 6, nama satu kata) | `198105252009022004` | `Wulandari` |
| Orang Tua | Aisyah Putri Ramadhani (Kelas 1) | `0078123456` | `Ramadhani` |
| Orang Tua | Fathan Mubarak (Kelas 3) | `0078123463` | `Mubarak` |

Password memakai kata terakhir nama; nama satu kata memakai kata tersebut. Ada 6 akun guru contoh dan 15 akun orang tua contoh (satu per siswa). Daftar lengkap akun aktif dapat dilihat dan diunduh sebagai template CSV di menu **Akun Login** setelah masuk sebagai admin. Di menu tersebut, daftar akun dapat difilter berdasarkan peran; saat peran **Orang Tua** dipilih, tersedia filter kelas anak (Kelas 1 sampai 6) beserta pembagian kelas (misalnya `2A`, `2B`, `2C`).

### Mengubah akun lewat CSV

Admin dapat mengunggah file CSV di menu **Akun Login** (format koma, titik koma, atau tab). Kolom wajib: `peran`, `username`, `password`. Kolom penunjuk akun: `nisn` untuk peran `ortu`, `nip` untuk peran `guru` (kosongkan untuk `admin`); kolom `nama` hanya informasi. Satu baris mewakili satu akun, username dan password tanpa spasi, serta username harus unik di semua akun. Baris yang tidak disertakan tetap memakai data sebelumnya. Jika ada baris tidak valid, seluruh unggahan ditolak dan pesan kesalahan ditampilkan per baris.

Akun ini hanya untuk demonstrasi di server lokal (`127.0.0.1`), bukan sistem autentikasi produksi. Token sesi disimpan di `sessionStorage` browser dan divalidasi di server (koleksi Firestore `sessions` saat mode Firestore).

## API lokal

| Metode | Endpoint | Hak | Fungsi |
| --- | --- | --- | --- |
| GET | `/api/health` | Publik | Status server |
| GET | `/api/public` | Publik | Statistik sekolah & rekap agregat real-time |
| POST | `/api/login` | Publik | Verifikasi akun tersimpan sesuai peran, mengembalikan token + state sesuai peran |
| GET | `/api/state` | Token | Data sesuai peran (guru tanpa UID/WA, orang tua hanya anak sesuai NISN) |
| POST | `/api/logout` | Token | Menghapus token sesi |
| POST | `/api/tap` | Admin | Memproses tap kartu, mengubah status/jam, menambah pesan WA & log |
| PATCH | `/api/settings` | Admin | Mengubah mode waktu (`ontime`/`late`/`pulang`), suara beep, dan jadwal `jamMasuk`/`jamPulang` |
| POST | `/api/notes` | Admin, Guru | Menambah keterangan izin/sakit dan mengubah status siswa |
| GET | `/api/export.csv` | Admin | Mengunduh CSV sesuai filter aktif (`q`, `grade`, `status`) |
| POST | `/api/accounts/import` | Admin | Mengubah username/password akun dari teks CSV (`{ "csv": "..." }`) |
| POST | `/api/reset` | Admin | Mengembalikan data simulasi dan akun ke kondisi awal |

Data tersimpan di `data/state.json` (dibuat otomatis saat pertama kali berjalan). Untuk mengembalikan ke awal lewat terminal: `npm run reset-data`.

## Koneksi Cloud Firestore (Opsi 1: via backend Express)

Project Firebase yang sudah dibuat: **`sdn033-absensi-iot-bpn`** (konfigurasi CLI di `.firebaserc` dan `firebase.json`, rules di `firestore.rules`, index di `firestore.indexes.json`).

Frontend React tetap berkomunikasi lewat `/api/*` di server Node/Express. Server mengakses Cloud Firestore memakai `firebase-admin`, sehingga aturan keamanan client di `firestore.rules` menutup seluruh akses langsung dari browser (`allow read, write: if false`).

Langkah aktivasi koneksi Firestore:

1. **Aktifkan Cloud Firestore API** di project `sdn033-absensi-iot-bpn`:
   https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=sdn033-absensi-iot-bpn
2. **Buat database Firestore** `sdn033-db` (Edition Enterprise, lokasi `asia-southeast2` Jakarta):
   ```powershell
   npx.cmd -y firebase-tools@latest firestore:databases:create sdn033-db --project sdn033-absensi-iot-bpn --location="asia-southeast2" --edition="enterprise" --firestore-data-access="ENABLED" --mongodb-compatible-data-access="DISABLED"
   ```
   *(Jika Anda memakai database `(default)` Standard di Firebase Console, ubah `FIREBASE_DATABASE_ID=(default)` di `.env` dan sesuaikan `firebase.json`.)*
3. **Deploy rules & index:**
   ```powershell
   npx.cmd -y firebase-tools@latest deploy --only firestore --project sdn033-absensi-iot-bpn
   ```
4. **Unduh Service Account JSON** dari Firebase Console (`Project Settings > Service accounts > Generate new private key`), simpan sebagai `serviceAccountKey.json` di root project (file ini sudah masuk `.gitignore`, jangan pernah di-commit).
5. **Jalankan server** (`npm run dev` atau `npm run build && npm start`). Saat berhasil terhubung, endpoint `GET /api/health` menampilkan `"storage": "firestore"` dan footer menampilkan `Cloud Firestore via API Node`. Data awal 15 siswa, pengaturan, dan daftar akun login (`meta/app.accounts`) akan dibuat otomatis ke koleksi `meta/app` dan `students` jika database masih kosong.

Jika `serviceAccountKey.json` belum ada atau Firestore belum aktif, server otomatis kembali ke `data/state.json` lokal agar demo tetap berjalan tanpa error.

## Deploy ke Vercel (Fullstack + Cloud Firestore)

Proyek sudah menyiapkan `vercel.json` dan serverless function `api/index.js` yang memakai ulang Express app di `server/app.js` (dengan sesi login disimpan di koleksi Firestore `sessions` agar tetap konsisten antar-instance serverless).

1. **Commit & push** semua perubahan terbaru ke repository GitHub yang terhubung ke Vercel (pastikan `.env` dan `serviceAccountKey.json` tidak ikut ter-commit).
2. Di dashboard Vercel (`Project Settings > Environment Variables`), tambahkan:
   - `FIREBASE_PROJECT_ID` = `sdn033-absensi-iot-bpn`
   - `FIREBASE_DATABASE_ID` = `sdn033-db`
   - `FIREBASE_SERVICE_ACCOUNT_JSON` = isi file `serviceAccountKey.json` dalam satu baris JSON (tanpa tanda kutip pembungkus tambahan)
3. **Redeploy** proyek di Vercel.
4. Verifikasi lewat `https://<domain-vercel-anda>/api/health` (harus menampilkan `"storage": "firestore"`).

Jika API tidak berjalan, frontend otomatis beralih ke mode offline yang menyimpan data di `localStorage` browser agar demo tetap bisa berlanjut. Jika server dimuat ulang saat sesi sedang aktif (HTTP `401`), aplikasi akan mengembalikan Anda ke halaman login agar tidak terjadi perbedaan data antara browser dan server.

Setelah mengubah file di folder `src/`, jalankan kembali `npm run build` sebelum memakai `npm start` agar folder `dist/` ikut diperbarui.
