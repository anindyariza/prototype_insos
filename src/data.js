export const SCHOOL = {
  name: 'SD Negeri 033 Balikpapan Utara',
  short: 'SDN 033 Balikpapan Utara',
  address: 'Jl. Projakal Km 5,5, Komp. Graha Indah RT 06, Kec. Balikpapan Utara, Kota Balikpapan, Prov. Kalimantan Timur, Kode Pos 76129',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('-1.19657,116.8523733'),
  sourceName: 'Sekolah Kita Kemendikdasmen',
  sourceUrl: 'https://sekolah.data.kemendikdasmen.go.id/profil-sekolah/E0D66C7E-30F5-E011-9FBA-459A868B66FC',
  npsn: '30401396',
  akreditasi: 'A',
  email: 'sd033grahaindah@gmail.com',
  semester: '2026/2027 Gasal',
  kurikulum: 'Kurikulum SD Merdeka',
  penyelenggaraan: 'Sore/6 hari',
  siswa: 941,
  siswaL: 506,
  siswaP: 435,
  rombel: 31,
  guru: 37,
  ruangKelas: 18,
  ruangBaik: 7,
  ruangRusakSedang: 11,
  lab: 1,
  perpustakaan: 1,
  rasioSiswaGuru: 26,
  persentaseKualifikasi: '97,3%',
  persentaseSertifikasi: '94,59%',
  persentasePns: '100%',
  luasTanah: '5.244 m²',
  dayaListrik: '6.600 VA',
  internet: 'Fibre Optic / Broadband',
  koordinat: '-1.19657, 116.8523733'
};

export const INITIAL_STUDENTS = [
  { id: 1,  name: 'Aisyah Putri Ramadhani',   nisn: '0078123456', grade: 1, section: 'A', uid: 'E2:80:11:60', parent: 'Ibu Siti Rahmawati',     wa: '0812-3411-6021', time: '06:58', status: 'hadir',     waStatus: 'terkirim' },
  { id: 2,  name: 'Muhammad Rizky Pratama',    nisn: '0078123457', grade: 1, section: 'B', uid: 'E2:80:11:61', parent: 'Bapak Ahmad Fauzi',     wa: '0812-5520-1178', time: '07:06', status: 'hadir',     waStatus: 'terkirim' },
  { id: 3,  name: 'Nur Azzahra binti Hasan',   nisn: '0078123458', grade: 2, section: 'A', uid: 'E2:80:22:40', parent: 'Ibu Nurhayati',         wa: '0813-4412-9087', time: '07:24', status: 'terlambat', waStatus: 'terkirim' },
  { id: 4,  name: 'Daffa Alfarizi',            nisn: '0078123459', grade: 2, section: 'B', uid: 'E2:80:22:41', parent: 'Bapak Hendra Wijaya',   wa: '0812-7781-3340', time: '06:52', status: 'hadir',     waStatus: 'terkirim' },
  { id: 5,  name: 'Keisha Nadia Salsabila',    nisn: '0078123460', grade: 2, section: 'C', uid: 'E2:80:22:42', parent: 'Ibu Dewi Lestari',      wa: '0812-9034-6621', time: null,   status: 'belum',     waStatus: 'menunggu' },
  { id: 6,  name: 'Arka Mahendra Putra',       nisn: '0078123461', grade: 3, section: 'A', uid: 'E2:80:33:20', parent: 'Bapak Bayu Santoso',    wa: '0813-1122-7745', time: '07:32', status: 'terlambat', waStatus: 'terkirim' },
  { id: 7,  name: 'Siti Aulia Rahma',          nisn: '0078123462', grade: 3, section: 'B', uid: 'E2:80:33:21', parent: 'Ibu Rina Marlina',      wa: '0812-6678-1123', time: '07:09', status: 'hadir',     waStatus: 'terkirim' },
  { id: 8,  name: 'Fathan Mubarak',            nisn: '0078123463', grade: 3, section: 'C', uid: 'E2:80:33:22', parent: 'Bapak Syahrul',         wa: '0812-8890-4456', time: null,   status: 'izin',      waStatus: 'terkirim',
    note: { no: 'SIM-033/IZN/008', date: '24 Des 2026', from: 'Bapak Syahrul', reason: 'Demam dan istirahat di rumah',
      text: 'Kepada Wali Kelas SD Negeri 033 Balikpapan Utara,\n\nDengan ini kami sampaikan bahwa siswa atas nama Fathan Mubarak (Kelas 3, NISN 0078123463) tidak dapat mengikuti kegiatan belajar di sekolah hari ini karena demam dan sedang istirahat di rumah.\n\nIsi surat ini merupakan contoh untuk prototipe presentasi, bukan dokumen resmi sekolah.\n\nHormat kami,\nBapak Syahrul' } },
  { id: 9,  name: 'Zahra Kurniawati',          nisn: '0078123464', grade: 4, section: 'A', uid: 'E2:80:44:10', parent: 'Ibu Yulianti',          wa: '0812-2245-9980', time: '07:01', status: 'hadir',     waStatus: 'terkirim' },
  { id: 10, name: 'Bagas Dimas Saputra',       nisn: '0078123465', grade: 4, section: 'B', uid: 'E2:80:44:11', parent: 'Bapak Agus Setiawan',   wa: '0813-7789-0012', time: null,   status: 'belum',     waStatus: 'menunggu' },
  { id: 11, name: 'Nabila Syahira',            nisn: '0078123466', grade: 4, section: 'C', uid: 'E2:80:44:12', parent: 'Ibu Mardiyah',          wa: '0812-4456-7789', time: '07:18', status: 'terlambat', waStatus: 'terkirim' },
  { id: 12, name: 'Rafa Pratama Wijaya',       nisn: '0078123467', grade: 5, section: 'A', uid: 'E2:80:55:30', parent: 'Bapak Budi Hartono',    wa: '0812-9901-2233', time: '06:55', status: 'hadir',     waStatus: 'terkirim' },
  { id: 13, name: 'Alya Nurhaliza',            nisn: '0078123468', grade: 5, section: 'B', uid: 'E2:80:55:31', parent: 'Ibu Lina Oktaviani',    wa: '0812-3312-4455', time: null,   status: 'izin',      waStatus: 'terkirim',
    note: { no: 'SIM-033/IZN/013', date: '24 Des 2026', from: 'Ibu Lina Oktaviani', reason: 'Sakit gigi dan kontrol ke klinik',
      text: 'Kepada Wali Kelas SD Negeri 033 Balikpapan Utara,\n\nDengan ini kami sampaikan bahwa siswa atas nama Alya Nurhaliza (Kelas 5, NISN 0078123468) izin tidak masuk sekolah hari ini karena sakit gigi dan perlu kontrol ke klinik.\n\nIsi surat ini merupakan contoh untuk prototipe presentasi, bukan dokumen resmi sekolah.\n\nHormat kami,\nIbu Lina Oktaviani' } },
  { id: 14, name: 'Gilang Ramadhan',           nisn: '0078123469', grade: 6, section: 'A', uid: 'E2:80:66:50', parent: 'Bapak Dedi Kurniawan',  wa: '0813-5567-8890', time: '07:27', status: 'terlambat', waStatus: 'terkirim' },
  { id: 15, name: 'Putri Cahaya Anggraini',    nisn: '0078123470', grade: 6, section: 'B', uid: 'E2:80:66:51', parent: 'Ibu Sri Wahyuni',       wa: '0812-1109-8877', time: null,   status: 'izin',      waStatus: 'terkirim',
    note: { no: 'SIM-033/IZN/015', date: '24 Des 2026', from: 'Ibu Sri Wahyuni', reason: 'Batuk dan istirahat di rumah',
      text: 'Kepada Wali Kelas SD Negeri 033 Balikpapan Utara,\n\nDengan ini kami sampaikan bahwa siswa atas nama Putri Cahaya Anggraini (Kelas 6, NISN 0078123470) tidak hadir di sekolah hari ini karena batuk dan sedang istirahat di rumah.\n\nIsi surat ini merupakan contoh untuk prototipe presentasi, bukan dokumen resmi sekolah.\n\nHormat kami,\nIbu Sri Wahyuni' } }
];

export const STATUS_META = {
  hadir:     { label: 'Hadir',       detail: 'Hadir Tepat Waktu' },
  terlambat: { label: 'Terlambat',   detail: 'Terlambat' },
  pulang:    { label: 'Pulang',      detail: 'Pulang Sekolah' },
  izin:      { label: 'Izin/Sakit',  detail: 'Izin/Sakit' },
  belum:     { label: 'Belum Absen', detail: 'Belum Absen' }
};

export function classLabel(student) {
  return String(student.grade) + (student.section || '');
}

export function sectionsForGrade(students, grade) {
  const seen = new Set();
  students.forEach(function (st) {
    if (String(st.grade) === String(grade) && st.section) seen.add(st.section);
  });
  return Array.from(seen).sort();
}

export const DEFAULT_JADWAL = { jamMasuk: '07:15', jamPulang: '12:00' };

const ONTIME_OFFSETS = [21, 17, 14, 11, 8, 5, 3];
const LATE_OFFSETS = [2, 6, 9, 13, 18, 23];
const CHECKOUT_OFFSETS = [0, 3, 5, 8, 12, 16];

export function normalizeTime(value) {
  const text = String(value == null ? '' : value).trim().replace('.', ':');
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(text);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
}

export function scheduleOrDefault(schedule) {
  const source = schedule || {};
  return {
    jamMasuk: normalizeTime(source.jamMasuk) || DEFAULT_JADWAL.jamMasuk,
    jamPulang: normalizeTime(source.jamPulang) || DEFAULT_JADWAL.jamPulang
  };
}

export function clockToMinutes(value) {
  const parts = value.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function minutesToClock(total) {
  const wrapped = ((Math.round(total) % 1440) + 1440) % 1440;
  const hour = Math.floor(wrapped / 60);
  const minute = wrapped % 60;
  return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
}

export function simulateTapTime(mode, schedule, studentId, seq) {
  const active = scheduleOrDefault(schedule);
  const masuk = clockToMinutes(active.jamMasuk);
  const pulang = clockToMinutes(active.jamPulang);
  const seed = Math.max(0, Number(studentId) || 0) + Math.max(0, Number(seq) || 0);
  if (mode === 'pulang') {
    const offset = CHECKOUT_OFFSETS[seed % CHECKOUT_OFFSETS.length];
    return minutesToClock(pulang + offset);
  }
  if (mode === 'late') {
    const offset = LATE_OFFSETS[seed % LATE_OFFSETS.length];
    let target = masuk + offset;
    if (pulang > masuk && target > pulang) target = pulang;
    return minutesToClock(target);
  }
  return minutesToClock(masuk - ONTIME_OFFSETS[seed % ONTIME_OFFSETS.length]);
}

export const ROLE_META = {
  admin: { label: 'Admin', user: 'Admin Sekolah', account: 'admin', pass: 'admin123',
    scope: 'Kontrol penuh: profil sekolah, dashboard, simulator, surat sakit, ekspor CSV, dan reset simulasi.' },
  guru: { label: 'Guru', user: 'Guru Wali Kelas', account: 'guru', pass: 'guru123',
    scope: 'Melihat rincian kehadiran tiap kelas dan membaca surat sakit siswa.' },
  ortu: { label: 'Orang Tua', user: 'Orang Tua Siswa', account: 'ortu', pass: 'ortu123',
    scope: 'Melihat statistik kehadiran anak sendiri saja.' }
};

export const PARENT_DEMOS = [
  { studentId: 1, label: 'Ibu Siti Rahmawati · Aisyah (Kelas 1)' },
  { studentId: 5, label: 'Ibu Dewi Lestari · Keisha (Kelas 2)' },
  { studentId: 8, label: 'Bapak Syahrul · Fathan (Kelas 3)' }
];

export function cloneInitial() {
  return INITIAL_STUDENTS.map(function (s) { return Object.assign({}, s); });
}

export function buildWaMessage(student, status, time) {
  const isCheckout = status === 'pulang';
  const timeLabel = isCheckout ? 'Jam Pulang' : 'Jam Kehadiran';
  const infoLine = isCheckout
    ? 'Notifikasi kepulangan dari ' + SCHOOL.short + ':'
    : 'Notifikasi kehadiran dari ' + SCHOOL.short + ':';
  return [
    "Assalamu'alaikum Wr. Wb.",
    'Yth. ' + student.parent + ',',
    '',
    infoLine,
    'Nama Siswa : ' + student.name + ' (Kelas ' + classLabel(student) + ')',
    timeLabel + ' : ' + time + ' WITA',
    'Status : ' + STATUS_META[status].detail,
    '',
    'Terima kasih atas perhatian dan kerja samanya.',
    "Wassalamu'alaikum Wr. Wb."
  ].join('\n');
}
