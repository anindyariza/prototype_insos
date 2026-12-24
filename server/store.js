import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCHOOL, INITIAL_STUDENTS, ONTIME_TIMES, LATE_TIMES, STATUS_META, buildWaMessage } from '../src/data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

export function createSeedState() {
  return {
    students: INITIAL_STUDENTS.map(s => ({ ...s })),
    mode: 'ontime',
    soundOn: true,
    reader: null,
    messages: [],
    logs: [],
    seq: 0,
    noteSeq: 0
  };
}

export function loadState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.students) || parsed.students.length !== INITIAL_STUDENTS.length) {
      return createSeedState();
    }
    const byId = new Map(INITIAL_STUDENTS.map(base => [base.id, base]));
    parsed.students = parsed.students.map(st => {
      const base = byId.get(st.id);
      if (!base) return st;
      const merged = { ...base, ...st };
      if (merged.status !== 'izin') {
        delete merged.note;
      } else if (base.note && !merged.note) {
        merged.note = base.note;
      }
      return merged;
    });
    parsed.mode = parsed.mode === 'late' ? 'late' : 'ontime';
    parsed.soundOn = Boolean(parsed.soundOn);
    parsed.reader = parsed.reader || null;
    parsed.messages = Array.isArray(parsed.messages) ? parsed.messages : [];
    parsed.logs = Array.isArray(parsed.logs) ? parsed.logs : [];
    parsed.seq = Number.isFinite(parsed.seq) ? parsed.seq : parsed.logs.length;
    parsed.noteSeq = Number.isFinite(parsed.noteSeq) ? parsed.noteSeq : 0;
    return parsed;
  } catch {
    return createSeedState();
  }
}

export function saveState(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = STATE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, STATE_FILE);
}

export function resetState() {
  const fresh = createSeedState();
  saveState(fresh);
  return fresh;
}

export function publicSummary(state) {
  const count = { hadir: 0, terlambat: 0, izin: 0, belum: 0 };
  state.students.forEach(st => { if (count[st.status] !== undefined) count[st.status] += 1; });
  const total = state.students.length;
  const hadirAll = count.hadir + count.terlambat;
  return {
    school: SCHOOL,
    total,
    grades: 6,
    count,
    hadirAll,
    rate: total ? Math.round(hadirAll / total * 100) : 0,
    readerOnline: true,
    tapCount: state.logs.length,
    lastTap: state.reader
      ? { name: state.reader.name, time: state.reader.time, status: state.reader.status }
      : null
  };
}

export function scopedState(state, session) {
  if (session.role === 'admin') {
    return {
      students: state.students.map(st => ({ ...st })),
      mode: state.mode,
      soundOn: state.soundOn,
      reader: state.reader ? { ...state.reader } : null,
      messages: state.messages.map(m => ({ ...m })),
      logs: state.logs.map(l => ({ ...l })),
      tapCount: state.logs.length
    };
  }
  if (session.role === 'guru') {
    return {
      students: state.students.map(st => {
        const { uid, wa, ...rest } = st;
        return { ...rest };
      }),
      tapCount: state.logs.length
    };
  }
  const own = state.students.filter(st => st.id === session.parentId);
  return {
    students: own.map(st => ({ ...st })),
    messages: state.messages.filter(m => m.studentId === session.parentId).map(m => ({ ...m })),
    tapCount: state.logs.length
  };
}

export function applyTap(state, studentId) {
  const student = state.students.find(st => st.id === Number(studentId));
  if (!student) return null;
  const status = state.mode === 'ontime' ? 'hadir' : 'terlambat';
  const times = state.mode === 'ontime' ? ONTIME_TIMES : LATE_TIMES;
  const time = times[(student.id + state.seq) % times.length];
  const entryId = Date.now() + '-' + student.id + '-' + state.seq;
  state.seq += 1;

  Object.assign(student, { time, status, waStatus: 'terkirim' });
  delete student.note;
  const reader = { studentId: student.id, name: student.name, grade: student.grade, uid: student.uid, time, status };
  state.reader = reader;
  state.messages.push({
    id: entryId, studentId: student.id, name: student.name, grade: student.grade,
    parent: student.parent, wa: student.wa, status, time,
    text: buildWaMessage(student, status, time)
  });
  state.logs.unshift({
    id: entryId, name: student.name, grade: student.grade, uid: student.uid,
    status, time, parent: student.parent
  });
  saveState(state);
  return { tap: reader };
}

export function filterStudents(state, query = {}) {
  const q = String(query.q || '').trim().toLowerCase();
  const grade = String(query.grade || 'all');
  const status = String(query.status || 'all');
  return state.students.filter(st => {
    const matchSearch = !q || st.name.toLowerCase().includes(q) || st.nisn.includes(q) || st.uid.toLowerCase().includes(q);
    const matchGrade = grade === 'all' || String(st.grade) === grade;
    const matchStatus = status === 'all' || st.status === status;
    return matchSearch && matchGrade && matchStatus;
  });
}

export function toCsv(rows) {
  const headers = ['Nama Siswa', 'NISN', 'Kelas', 'UID Kartu RFID', 'Waktu Tap (WITA)', 'Status', 'WA Ortu'];
  const safeValue = v => {
    const text = String(v == null ? '-' : v);
    return text.length > 1 && /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
  };
  const cell = v => '"' + safeValue(v).replace(/"/g, '""') + '"';
  const lines = [headers.map(cell).join(',')];
  rows.forEach(st => {
    lines.push([st.name, st.nisn, st.grade, st.uid, st.time || '-', STATUS_META[st.status].label,
      st.waStatus === 'terkirim' ? 'Terkirim' : 'Menunggu'].map(cell).join(','));
  });
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

export function addNote(state, payload) {
  const student = state.students.find(st => st.id === Number(payload.studentId));
  if (!student) return { error: 'Siswa tidak ditemukan.', status: 404 };
  const reason = String(payload.reason || '').trim();
  if (!reason) return { error: 'Isi alasan keterangan terlebih dahulu.', status: 400 };
  if (reason.length > 300) return { error: 'Alasan keterangan maksimal 300 karakter.', status: 400 };
  const rawFrom = String(payload.from || '').trim();
  if (rawFrom.length > 120) return { error: 'Nama orang tua/wali maksimal 120 karakter.', status: 400 };
  const from = rawFrom || student.parent;
  state.noteSeq = (Number.isFinite(state.noteSeq) ? state.noteSeq : 0) + 1;
  const no = 'SIM-033/IZN/' + String(student.id).padStart(3, '0') + '-' + state.noteSeq;
  const date = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  const text = [
    'Kepada Wali Kelas ' + SCHOOL.name + ',',
    '',
    'Dengan ini kami sampaikan bahwa siswa atas nama ' + student.name + ' (Kelas ' + student.grade + ', NISN ' + student.nisn + ') izin tidak masuk sekolah hari ini dengan keterangan: ' + reason + '.',
    '',
    'Isi surat ini merupakan contoh untuk prototipe presentasi, bukan dokumen resmi sekolah.',
    '',
    'Hormat kami,',
    from
  ].join('\n');
  student.status = 'izin';
  student.time = null;
  student.waStatus = 'terkirim';
  student.note = { no, date, from, reason, text };
  saveState(state);
  return { note: student.note };
}

export { STATE_FILE };
