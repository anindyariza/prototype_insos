import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FieldValue } from 'firebase-admin/firestore';
import { SCHOOL, INITIAL_STUDENTS, STATUS_META, DEFAULT_JADWAL, normalizeTime, scheduleOrDefault, simulateTapTime, buildWaMessage, createDefaultAccounts, normalizeAccounts } from '../src/data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

export function createSeedState() {
  return {
    students: INITIAL_STUDENTS.map(s => ({ ...s })),
    accounts: createDefaultAccounts(),
    mode: 'ontime',
    jamMasuk: DEFAULT_JADWAL.jamMasuk,
    jamPulang: DEFAULT_JADWAL.jamPulang,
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
    parsed.mode = (parsed.mode === 'late' || parsed.mode === 'pulang') ? parsed.mode : 'ontime';
    parsed.jamMasuk = normalizeTime(parsed.jamMasuk) || DEFAULT_JADWAL.jamMasuk;
    parsed.jamPulang = normalizeTime(parsed.jamPulang) || DEFAULT_JADWAL.jamPulang;
    parsed.soundOn = Boolean(parsed.soundOn);
    parsed.reader = parsed.reader || null;
    parsed.messages = Array.isArray(parsed.messages) ? parsed.messages : [];
    parsed.logs = Array.isArray(parsed.logs) ? parsed.logs : [];
    parsed.seq = Number.isFinite(parsed.seq) ? parsed.seq : parsed.logs.length;
    parsed.noteSeq = Number.isFinite(parsed.noteSeq) ? parsed.noteSeq : 0;
    parsed.accounts = normalizeAccounts(parsed.accounts);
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
      accounts: normalizeAccounts(state.accounts),
      mode: state.mode,
      jamMasuk: state.jamMasuk,
      jamPulang: state.jamPulang,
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

export function applyTap(state, studentId, { persist = true } = {}) {
  const student = state.students.find(st => st.id === Number(studentId));
  if (!student) return null;
  const isCheckout = state.mode === 'pulang';
  const status = isCheckout ? 'pulang' : (state.mode === 'ontime' ? 'hadir' : 'terlambat');
  const time = simulateTapTime(state.mode, state, student.id, state.seq);
  const createdAt = Date.now();
  const entryId = createdAt + '-' + student.id + '-' + state.seq;
  state.seq += 1;

  if (isCheckout) {
    Object.assign(student, { checkoutTime: time, waStatus: 'terkirim' });
  } else {
    Object.assign(student, { time, status, waStatus: 'terkirim' });
    delete student.checkoutTime;
    delete student.note;
  }
  const reader = {
    studentId: student.id,
    name: student.name,
    grade: student.grade,
    section: student.section || '',
    uid: student.uid,
    time,
    status
  };
  const message = {
    id: entryId, studentId: student.id, name: student.name, grade: student.grade,
    section: student.section || '',
    parent: student.parent, wa: student.wa, status, time,
    text: buildWaMessage(student, status, time),
    createdAt
  };
  const log = {
    id: entryId, name: student.name, grade: student.grade, section: student.section || '', uid: student.uid,
    status, time, parent: student.parent,
    createdAt
  };
  state.reader = reader;
  state.messages.push(message);
  state.logs.unshift(log);
  if (persist) saveState(state);
  return { tap: reader, student, message, log };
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

export function addNote(state, payload, { persist = true } = {}) {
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
  if (persist) saveState(state);
  return { note: student.note, student };
}

export function cloneState(state) {
  return {
    students: state.students.map(st => ({ ...st, ...(st.note ? { note: { ...st.note } } : {}) })),
    accounts: normalizeAccounts(state.accounts),
    mode: state.mode,
    jamMasuk: state.jamMasuk,
    jamPulang: state.jamPulang,
    soundOn: state.soundOn,
    reader: state.reader ? { ...state.reader } : null,
    messages: state.messages.map(m => ({ ...m })),
    logs: state.logs.map(l => ({ ...l })),
    seq: Number.isFinite(state.seq) ? state.seq : state.logs.length,
    noteSeq: Number.isFinite(state.noteSeq) ? state.noteSeq : 0
  };
}

async function deleteCollectionDocs(db, collectionName) {
  const snap = await db.collection(collectionName).get();
  if (snap.empty) return;
  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const batch = db.batch();
    docs.slice(i, i + 400).forEach(doc => batch.delete(doc.ref));
    await batch.commit();
  }
}

export async function seedFirestore(db, freshState = createSeedState()) {
  await deleteCollectionDocs(db, 'messages');
  await deleteCollectionDocs(db, 'logs');

  const batch = db.batch();
  batch.set(db.collection('meta').doc('app'), {
    accounts: normalizeAccounts(freshState.accounts),
    mode: freshState.mode,
    jamMasuk: freshState.jamMasuk,
    jamPulang: freshState.jamPulang,
    soundOn: freshState.soundOn,
    reader: freshState.reader || null,
    seq: freshState.seq,
    noteSeq: freshState.noteSeq,
    updatedAt: new Date().toISOString()
  });

  const existingStudents = await db.collection('students').get();
  const validIds = new Set(freshState.students.map(st => String(st.id)));
  existingStudents.docs.forEach(doc => {
    if (!validIds.has(doc.id)) batch.delete(doc.ref);
  });

  freshState.students.forEach(st => {
    batch.set(db.collection('students').doc(String(st.id)), { ...st });
  });

  await batch.commit();
  return freshState;
}

export async function loadStateFromFirestore(db) {
  const [metaSnap, studentsSnap, messagesSnap, logsSnap] = await Promise.all([
    db.collection('meta').doc('app').get(),
    db.collection('students').get(),
    db.collection('messages').get(),
    db.collection('logs').get()
  ]);

  if (!metaSnap.exists || studentsSnap.size !== INITIAL_STUDENTS.length) {
    return seedFirestore(db, createSeedState());
  }

  const meta = metaSnap.data() || {};
  const byId = new Map(INITIAL_STUDENTS.map(base => [base.id, base]));
  const students = studentsSnap.docs
    .map(doc => {
      const data = doc.data() || {};
      const id = Number(data.id || doc.id);
      const base = byId.get(id);
      if (!base) return null;
      const merged = { ...base, ...data, id };
      if (merged.status !== 'izin') delete merged.note;
      else if (base.note && !merged.note) merged.note = base.note;
      return merged;
    })
    .filter(Boolean)
    .sort((a, b) => a.id - b.id);

  if (students.length !== INITIAL_STUDENTS.length) {
    return seedFirestore(db, createSeedState());
  }

  const messages = messagesSnap.docs
    .map(doc => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

  const logs = logsSnap.docs
    .map(doc => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const schedule = scheduleOrDefault(meta);
  return {
    students,
    accounts: normalizeAccounts(meta.accounts),
    mode: (meta.mode === 'late' || meta.mode === 'pulang') ? meta.mode : 'ontime',
    jamMasuk: schedule.jamMasuk,
    jamPulang: schedule.jamPulang,
    soundOn: typeof meta.soundOn === 'boolean' ? meta.soundOn : true,
    reader: meta.reader || null,
    messages,
    logs,
    seq: Number.isFinite(meta.seq) ? meta.seq : logs.length,
    noteSeq: Number.isFinite(meta.noteSeq) ? meta.noteSeq : 0
  };
}

export async function syncTapToFirestore(db, nextState, result) {
  const batch = db.batch();
  batch.set(db.collection('meta').doc('app'), {
    mode: nextState.mode,
    jamMasuk: nextState.jamMasuk,
    jamPulang: nextState.jamPulang,
    soundOn: nextState.soundOn,
    reader: nextState.reader || null,
    seq: nextState.seq,
    noteSeq: nextState.noteSeq,
    updatedAt: new Date().toISOString()
  }, { merge: true });

  const studentPayload = { ...result.student };
  if (result.tap.status !== 'pulang') {
    studentPayload.note = FieldValue.delete();
    studentPayload.checkoutTime = FieldValue.delete();
  }
  batch.set(db.collection('students').doc(String(result.student.id)), studentPayload, { merge: true });

  batch.set(db.collection('messages').doc(String(result.message.id)), result.message);
  batch.set(db.collection('logs').doc(String(result.log.id)), result.log);
  await batch.commit();
}

export async function syncSettingsToFirestore(db, nextState) {
  await db.collection('meta').doc('app').set({
    mode: nextState.mode,
    jamMasuk: nextState.jamMasuk,
    jamPulang: nextState.jamPulang,
    soundOn: nextState.soundOn,
    updatedAt: new Date().toISOString()
  }, { merge: true });
}

export async function syncAccountsToFirestore(db, nextState) {
  await db.collection('meta').doc('app').set({
    accounts: normalizeAccounts(nextState.accounts),
    updatedAt: new Date().toISOString()
  }, { merge: true });
}

export async function syncNoteToFirestore(db, nextState, student) {
  const batch = db.batch();
  batch.set(db.collection('meta').doc('app'), {
    noteSeq: nextState.noteSeq,
    updatedAt: new Date().toISOString()
  }, { merge: true });

  batch.set(db.collection('students').doc(String(student.id)), {
    ...student
  }, { merge: true });

  await batch.commit();
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export async function createFirestoreSession(db, token, session) {
  const now = Date.now();
  const payload = {
    role: session.role,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS
  };
  if (session.parentId !== undefined) payload.parentId = Number(session.parentId);
  if (session.teacherId !== undefined) payload.teacherId = String(session.teacherId);
  if (session.displayName !== undefined) payload.displayName = String(session.displayName);
  await db.collection('sessions').doc(token).set(payload);
}

export async function getFirestoreSession(db, token) {
  if (!token) return null;
  const ref = db.collection('sessions').doc(token);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const data = snap.data() || {};
  if (data.expiresAt && Date.now() > data.expiresAt) {
    await ref.delete().catch(() => {});
    return null;
  }
  const session = { role: data.role };
  if (data.parentId !== undefined) session.parentId = Number(data.parentId);
  if (data.teacherId !== undefined) session.teacherId = String(data.teacherId);
  if (data.displayName !== undefined) session.displayName = String(data.displayName);
  return session;
}

export async function deleteFirestoreSession(db, token) {
  if (!token) return;
  await db.collection('sessions').doc(token).delete().catch(() => {});
}

export { STATE_FILE };
