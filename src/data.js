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

export const TEACHERS = [
  { id: 'g1', name: 'Dewi Anggraini', nip: '198504122010012005', grade: 1 },
  { id: 'g2', name: 'Budi Santoso',   nip: '198211052008011004', grade: 2 },
  { id: 'g3', name: 'Siti Nurhaliza', nip: '198607172012012003', grade: 3 },
  { id: 'g4', name: 'Ahmad Fauzan',   nip: '198009232006041002', grade: 4 },
  { id: 'g5', name: 'Rina Kartika',   nip: '198903102014022006', grade: 5 },
  { id: 'g6', name: 'Wulandari',      nip: '198105252009022004', grade: 6 }
];

export const DEFAULT_ADMIN = { username: 'admin', password: '033sdngraha5' };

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
  admin: { label: 'Admin', user: 'Admin Sekolah',
    scope: 'Kontrol penuh: profil sekolah, dashboard, simulator, surat sakit, ekspor CSV, akun login, dan reset simulasi.' },
  guru: { label: 'Guru', user: 'Guru Wali Kelas',
    scope: 'Melihat rincian kehadiran tiap kelas dan membaca surat sakit siswa.' },
  ortu: { label: 'Orang Tua', user: 'Orang Tua Siswa',
    scope: 'Melihat statistik kehadiran anak sendiri sesuai NISN yang dipakai saat masuk.' }
};

export function derivePassword(name) {
  const parts = String(name == null ? '' : name).trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : '';
}

export function createDefaultAccounts() {
  const accounts = [{ role: 'admin', username: DEFAULT_ADMIN.username, password: DEFAULT_ADMIN.password }];
  TEACHERS.forEach(function (teacher) {
    accounts.push({ role: 'guru', teacherId: teacher.id, username: teacher.nip, password: derivePassword(teacher.name) });
  });
  INITIAL_STUDENTS.forEach(function (student) {
    accounts.push({ role: 'ortu', studentId: student.id, username: student.nisn, password: derivePassword(student.name) });
  });
  return accounts;
}

function accountTargetKey(account) {
  if (!account) return '';
  if (account.role === 'admin') return 'admin';
  if (account.role === 'guru') return 'guru:' + account.teacherId;
  if (account.role === 'ortu') return 'ortu:' + account.studentId;
  return '';
}

export function normalizeAccounts(raw) {
  const defaults = createDefaultAccounts();
  const stored = new Map();
  if (Array.isArray(raw)) {
    raw.forEach(function (item) {
      if (!item || typeof item !== 'object') return;
      const role = String(item.role || '').trim().toLowerCase();
      let key = '';
      if (role === 'admin') key = 'admin';
      else if (role === 'guru') {
        const teacherId = String(item.teacherId || '');
        if (TEACHERS.some(function (t) { return t.id === teacherId; })) key = 'guru:' + teacherId;
      } else if (role === 'ortu') {
        const studentId = Number(item.studentId);
        if (INITIAL_STUDENTS.some(function (st) { return st.id === studentId; })) key = 'ortu:' + studentId;
      }
      if (!key || stored.has(key)) return;
      const username = typeof item.username === 'string' ? item.username.trim() : '';
      const password = typeof item.password === 'string' ? item.password.trim() : '';
      if (!username || !password) return;
      stored.set(key, { username, password });
    });
  }
  const used = new Set();
  return defaults.map(function (def) {
    const over = stored.get(accountTargetKey(def));
    let username = over ? over.username : def.username;
    let password = over ? over.password : def.password;
    if (!username || /\s/.test(username) || used.has(username.toLowerCase())) username = def.username;
    used.add(username.toLowerCase());
    return Object.assign({}, def, { username, password });
  });
}

export function findAccount(accounts, role, username, password) {
  const user = String(username == null ? '' : username).trim().toLowerCase();
  const pass = String(password == null ? '' : password).trim();
  if (!user || !pass || !Array.isArray(accounts)) return null;
  return accounts.find(function (account) {
    return account.role === role
      && String(account.username || '').toLowerCase() === user
      && String(account.password || '') === pass;
  }) || null;
}

export function sessionForAccount(account) {
  if (!account) return null;
  if (account.role === 'admin') {
    return { role: 'admin', displayName: ROLE_META.admin.user };
  }
  if (account.role === 'guru') {
    const teacher = TEACHERS.find(function (t) { return t.id === account.teacherId; });
    return { role: 'guru', teacherId: account.teacherId, displayName: teacher ? teacher.name : ROLE_META.guru.user };
  }
  if (account.role === 'ortu') {
    const student = INITIAL_STUDENTS.find(function (st) { return st.id === Number(account.studentId); });
    return { role: 'ortu', parentId: Number(account.studentId), displayName: student ? student.parent : ROLE_META.ortu.user };
  }
  return null;
}

export function sessionDisplayName(session) {
  if (!session) return '';
  if (typeof session.displayName === 'string' && session.displayName.trim()) return session.displayName.trim();
  if (session.role === 'ortu') {
    const student = INITIAL_STUDENTS.find(function (st) { return st.id === Number(session.parentId); });
    return student ? student.parent : ROLE_META.ortu.user;
  }
  if (session.role === 'guru') {
    const teacher = TEACHERS.find(function (t) { return t.id === session.teacherId; });
    return teacher ? teacher.name : ROLE_META.guru.user;
  }
  if (session.role === 'admin') return ROLE_META.admin.user;
  return '';
}

function parseCsvTable(text) {
  const source = String(text == null ? '' : text).replace(/^\uFEFF/, '');
  let firstLine = '';
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '"') {
      if (quoted && source[i + 1] === '"') { i += 1; continue; }
      quoted = !quoted;
      continue;
    }
    if (!quoted && (ch === '\n' || ch === '\r')) break;
    firstLine += ch;
  }
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let scanningQuote = false;
  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i];
    if (ch === '"') {
      if (scanningQuote && firstLine[i + 1] === '"') i += 1;
      else scanningQuote = !scanningQuote;
    } else if (!scanningQuote && counts[ch] !== undefined) {
      counts[ch] += 1;
    }
  }
  let delimiter = ',';
  if (counts[';'] > counts[delimiter]) delimiter = ';';
  if (counts['\t'] > counts[delimiter]) delimiter = '\t';

  const rows = [];
  let row = [];
  let field = '';
  let inQuote = false;
  let recordStarted = false;
  let line = 1;
  let rowLine = 1;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (inQuote) {
      if (ch === '"') {
        if (source[i + 1] === '"') { field += '"'; i += 1; }
        else inQuote = false;
      } else {
        if (ch === '\n') line += 1;
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === '') {
      inQuote = true;
      recordStarted = true;
      continue;
    }
    if (ch === delimiter) {
      row.push(field);
      field = '';
      recordStarted = true;
      continue;
    }
    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && source[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push({ cells: row, line: rowLine });
      row = [];
      field = '';
      line += 1;
      rowLine = line;
      recordStarted = false;
      continue;
    }
    field += ch;
    recordStarted = true;
  }
  if (field !== '' || row.length > 0 || recordStarted) {
    row.push(field);
    rows.push({ cells: row, line: rowLine });
  }
  return {
    rows: rows.filter(function (entry) { return entry.cells.some(function (cell) { return String(cell).trim() !== ''; }); }),
    delimiter,
    unclosedQuote: inQuote
  };
}

export function parseAccountsCsv(csvText, currentAccounts) {
  const table = parseCsvTable(csvText);
  if (table.unclosedQuote) {
    return { ok: false, error: 'Format CSV belum valid.', errors: ['Ada tanda kutip ganda yang tidak ditutup.'] };
  }
  const rows = table.rows;
  if (rows.length === 0) {
    return { ok: false, error: 'CSV kosong.', errors: ['CSV tidak berisi header atau data akun.'] };
  }
  const headerRow = rows[0];
  const headers = headerRow.cells.map(function (h) { return String(h).replace(/^\uFEFF/, '').trim().toLowerCase(); });
  const required = ['peran', 'username', 'password'];
  const missing = required.filter(function (h) { return !headers.includes(h); });
  if (missing.length) {
    return { ok: false, error: 'Header CSV belum lengkap.', errors: ['Baris ' + headerRow.line + ': kolom wajib tidak ditemukan: ' + missing.join(', ') + '.'] };
  }
  const index = {};
  headers.forEach(function (h, i) { if (h && index[h] === undefined) index[h] = i; });
  const dataRows = rows.slice(1);
  if (dataRows.length === 0) {
    return { ok: false, error: 'CSV tidak berisi data akun.', errors: ['Tambahkan minimal satu baris akun di bawah header.'] };
  }

  const errors = [];
  const candidates = [];
  const seenTargets = new Map();
  dataRows.forEach(function (entry) {
    const cells = entry.cells;
    const prefix = 'Baris ' + entry.line + ': ';
    if (cells.length > headers.length && cells.slice(headers.length).some(function (cell) { return String(cell).trim() !== ''; })) {
      errors.push(prefix + 'jumlah kolom melebihi header (' + cells.length + ' kolom). Periksa koma atau tanda kutip.');
      return;
    }
    const cell = function (name) {
      const i = index[name];
      return i === undefined || i >= cells.length ? '' : String(cells[i]).trim();
    };
    const rawRole = cell('peran').toLowerCase();
    const role = ['orang tua', 'orangtua', 'parent', 'wali'].includes(rawRole) ? 'ortu' : rawRole;
    if (!ROLE_META[role]) {
      errors.push(prefix + 'peran harus admin, guru, atau ortu.');
      return;
    }
    const username = cell('username');
    const password = cell('password');
    const nisn = cell('nisn');
    const nip = cell('nip');
    const rowErrors = [];
    if (!username || /\s/.test(username) || username.length > 64) rowErrors.push('username wajib diisi, tanpa spasi, maksimal 64 karakter.');
    if (!password || /\s/.test(password) || password.length > 128) rowErrors.push('password wajib diisi, tanpa spasi, maksimal 128 karakter.');
    let targetKey = '';
    if (role === 'admin') {
      targetKey = 'admin';
      if (nisn || nip) rowErrors.push('baris admin tidak memakai NISN atau NIP, kosongkan kedua kolom itu.');
    } else if (role === 'guru') {
      if (nisn) rowErrors.push('kolom nisn harus kosong untuk peran guru.');
      if (!nip) rowErrors.push('NIP wajib diisi untuk peran guru.');
      else {
        const teacher = TEACHERS.find(function (t) { return t.nip === nip; });
        if (!teacher) rowErrors.push('NIP ' + nip + ' tidak ada pada data guru contoh.');
        else targetKey = 'guru:' + teacher.id;
      }
    } else {
      if (nip) rowErrors.push('kolom nip harus kosong untuk peran ortu.');
      if (!nisn) rowErrors.push('NISN wajib diisi untuk peran ortu.');
      else {
        const student = INITIAL_STUDENTS.find(function (st) { return String(st.nisn) === nisn; });
        if (!student) rowErrors.push('NISN ' + nisn + ' tidak ada pada data siswa contoh.');
        else targetKey = 'ortu:' + student.id;
      }
    }
    if (rowErrors.length) {
      rowErrors.forEach(function (msg) { errors.push(prefix + msg); });
      return;
    }
    if (seenTargets.has(targetKey)) {
      errors.push(prefix + 'akun ini sudah muncul di baris ' + seenTargets.get(targetKey) + '. Satu akun hanya boleh satu baris.');
      return;
    }
    seenTargets.set(targetKey, entry.line);
    candidates.push({ line: entry.line, targetKey, username, password });
  });

  const base = normalizeAccounts(currentAccounts).map(function (account) { return Object.assign({}, account); });
  const byKey = new Map(base.map(function (account) { return [accountTargetKey(account), account]; }));
  candidates.forEach(function (candidate) {
    const target = byKey.get(candidate.targetKey);
    target.username = candidate.username;
    target.password = candidate.password;
  });

  const rowByKey = new Map(candidates.map(function (candidate) { return [candidate.targetKey, candidate.line]; }));
  const groups = new Map();
  base.forEach(function (account) {
    const lower = account.username.toLowerCase();
    if (!groups.has(lower)) groups.set(lower, { username: account.username, entries: [] });
    groups.get(lower).entries.push({ key: accountTargetKey(account), line: rowByKey.get(accountTargetKey(account)) });
  });
  const collisionErrors = [];
  groups.forEach(function (group) {
    if (group.entries.length < 2) return;
    const lines = [];
    group.entries.forEach(function (entry) {
      if (entry.line !== undefined && !lines.includes(entry.line)) lines.push(entry.line);
    });
    if (lines.length) {
      lines.forEach(function (line) {
        collisionErrors.push('Baris ' + line + ': username "' + group.username + '" sudah dipakai akun lain.');
      });
    } else {
      collisionErrors.push('Username "' + group.username + '" dipakai lebih dari satu akun.');
    }
  });
  if (errors.length || collisionErrors.length) {
    return {
      ok: false,
      error: errors.length
        ? 'CSV akun belum valid. Perbaiki baris berikut lalu unggah ulang.'
        : 'Username ganda ditemukan. Gunakan username unik untuk setiap akun.',
      errors: errors.concat(collisionErrors)
    };
  }

  return { ok: true, accounts: base, imported: candidates.length };
}

function csvCell(value) {
  const text = String(value == null ? '' : value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

export function accountsToCsv(accounts) {
  const list = normalizeAccounts(accounts);
  const lines = [['peran', 'nama', 'nisn', 'nip', 'username', 'password'].join(',')];
  list.forEach(function (account) {
    let nama = '';
    let nisn = '';
    let nip = '';
    if (account.role === 'admin') {
      nama = ROLE_META.admin.user;
    } else if (account.role === 'guru') {
      const teacher = TEACHERS.find(function (t) { return t.id === account.teacherId; });
      nama = teacher ? teacher.name : '';
      nip = teacher ? teacher.nip : '';
    } else {
      const student = INITIAL_STUDENTS.find(function (st) { return st.id === account.studentId; });
      nama = student ? student.parent + ' (' + student.name + ')' : '';
      nisn = student ? student.nisn : '';
    }
    lines.push([account.role, nama, nisn, nip, account.username, account.password].map(csvCell).join(','));
  });
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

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
