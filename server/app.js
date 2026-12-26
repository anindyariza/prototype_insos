import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import { ROLE_META, normalizeTime, findAccount, sessionForAccount, parseAccountsCsv } from '../src/data.js';
import { initFirestoreClient } from './firebase.js';
import {
  loadState, saveState, resetState, publicSummary, scopedState,
  applyTap, filterStudents, toCsv, addNote, cloneState,
  loadStateFromFirestore, seedFirestore,
  syncTapToFirestore, syncSettingsToFirestore, syncNoteToFirestore, syncAccountsToFirestore,
  createFirestoreSession, getFirestoreSession, deleteFirestoreSession
} from './store.js';

let state = loadState();
let db = null;
let storage = 'local-json';
let firebaseInfo = {
  projectId: process.env.FIREBASE_PROJECT_ID || '',
  databaseId: process.env.FIREBASE_DATABASE_ID || '(default)'
};
let readyPromise = null;
const memorySessions = new Map();

function buildPublic(currentState) {
  return {
    ...publicSummary(currentState),
    storage
  };
}

export async function ensureReady() {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    const client = initFirestoreClient();
    if (client.enabled) {
      try {
        state = await loadStateFromFirestore(client.db);
        db = client.db;
        storage = 'firestore';
        firebaseInfo = { projectId: client.projectId, databaseId: client.databaseId };
        console.log('Cloud Firestore terhubung: project=' + client.projectId + ' database=' + client.databaseId + ' (' + client.credentialSource + ')');
        return;
      } catch (err) {
        console.warn('Cloud Firestore gagal terhubung, beralih ke data/state.json:', err && err.message ? err.message : err);
        if (!process.env.VERCEL) {
          state = loadState();
        }
        storage = 'local-json';
        return;
      }
    }

    console.log('Mode penyimpanan lokal (data/state.json): ' + client.reason);
    if (!process.env.VERCEL) {
      state = loadState();
    }
    storage = 'local-json';
  })();
  return readyPromise;
}

export function getStorageInfo() {
  return { storage, ...firebaseInfo };
}

async function getCurrentState() {
  if (storage === 'firestore' && db) {
    state = await loadStateFromFirestore(db);
  }
  return state;
}

async function saveSession(token, session) {
  if (storage === 'firestore' && db) {
    await createFirestoreSession(db, token, session);
    return;
  }
  memorySessions.set(token, session);
}

async function readSession(token) {
  if (!token) return null;
  if (storage === 'firestore' && db) {
    return getFirestoreSession(db, token);
  }
  return memorySessions.get(token) || null;
}

async function removeSession(token) {
  if (!token) return;
  if (storage === 'firestore' && db) {
    await deleteFirestoreSession(db, token);
    return;
  }
  memorySessions.delete(token);
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

const auth = asyncHandler(async (req, res, next) => {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const session = await readSession(token);
  if (!session) return res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk kembali.' });
  req.session = session;
  req.token = token;
  next();
});

function requireRole(role) {
  return (req, res, next) => {
    if (req.session.role !== role) {
      return res.status(403).json({ error: 'Aksi ini hanya tersedia untuk peran ' + ROLE_META[role].label + '.' });
    }
    next();
  };
}

export const app = express();
app.use(express.json({ limit: '1mb' }));

app.use('/api', asyncHandler(async (_req, _res, next) => {
  await ensureReady();
  next();
}));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'sdn033-absensi-iot',
    storage,
    projectId: firebaseInfo.projectId || null,
    databaseId: storage === 'firestore' ? firebaseInfo.databaseId : null,
    time: new Date().toISOString()
  });
});

app.get('/api/public', asyncHandler(async (_req, res) => {
  const current = await getCurrentState();
  res.json(buildPublic(current));
}));

app.post('/api/login', asyncHandler(async (req, res) => {
  const { role, username, password } = req.body || {};
  if (!ROLE_META[role]) return res.status(400).json({ error: 'Peran tidak dikenal.' });
  const current = await getCurrentState();
  const account = findAccount(current.accounts, role, username, password);
  if (!account) {
    return res.status(401).json({ error: 'Username atau password tidak cocok untuk peran ' + ROLE_META[role].label + '.' });
  }
  const session = sessionForAccount(account);
  const token = crypto.randomBytes(24).toString('hex');
  await saveSession(token, session);
  res.json({ token, session, state: scopedState(current, session), public: buildPublic(current) });
}));

app.get('/api/state', auth, asyncHandler(async (req, res) => {
  const current = await getCurrentState();
  res.json({ state: scopedState(current, req.session), public: buildPublic(current) });
}));

app.post('/api/logout', auth, asyncHandler(async (req, res) => {
  await removeSession(req.token);
  res.json({ ok: true });
}));

app.post('/api/tap', auth, requireRole('admin'), asyncHandler(async (req, res) => {
  if (storage === 'firestore' && db) {
    const latest = await getCurrentState();
    const nextState = cloneState(latest);
    const result = applyTap(nextState, req.body && req.body.studentId, { persist: false });
    if (!result) return res.status(404).json({ error: 'Siswa tidak ditemukan.' });
    try {
      await syncTapToFirestore(db, nextState, result);
      state = nextState;
      res.json({ tap: result.tap, state: scopedState(state, req.session), public: buildPublic(state) });
    } catch (err) {
      console.error('Gagal menyimpan tap ke Firestore:', err && err.message ? err.message : err);
      res.status(500).json({ error: 'Gagal menyimpan tap kartu ke Cloud Firestore.' });
    }
    return;
  }

  const result = applyTap(state, req.body && req.body.studentId);
  if (!result) return res.status(404).json({ error: 'Siswa tidak ditemukan.' });
  res.json({ tap: result.tap, state: scopedState(state, req.session), public: buildPublic(state) });
}));

app.patch('/api/settings', auth, requireRole('admin'), asyncHandler(async (req, res) => {
  const { mode, soundOn, jamMasuk, jamPulang } = req.body || {};
  const latest = await getCurrentState();
  const nextState = cloneState(latest);
  if (mode !== undefined) {
    if (mode !== 'ontime' && mode !== 'late' && mode !== 'pulang') return res.status(400).json({ error: 'Mode waktu tidak valid.' });
    nextState.mode = mode;
  }
  if (soundOn !== undefined) {
    if (typeof soundOn !== 'boolean') return res.status(400).json({ error: 'Nilai suara tidak valid.' });
    nextState.soundOn = soundOn;
  }
  if (jamMasuk !== undefined) {
    const normalized = normalizeTime(jamMasuk);
    if (!normalized) return res.status(400).json({ error: 'Jam masuk harus memakai format 24 jam HH:MM, contoh 07:15.' });
    nextState.jamMasuk = normalized;
  }
  if (jamPulang !== undefined) {
    const normalized = normalizeTime(jamPulang);
    if (!normalized) return res.status(400).json({ error: 'Jam pulang harus memakai format 24 jam HH:MM, contoh 12:00.' });
    nextState.jamPulang = normalized;
  }

  if (storage === 'firestore' && db) {
    try {
      await syncSettingsToFirestore(db, nextState);
      state = nextState;
      res.json({ state: scopedState(state, req.session), public: buildPublic(state) });
    } catch (err) {
      console.error('Gagal menyimpan pengaturan ke Firestore:', err && err.message ? err.message : err);
      res.status(500).json({ error: 'Gagal menyimpan pengaturan ke Cloud Firestore.' });
    }
    return;
  }

  state = nextState;
  saveState(state);
  res.json({ state: scopedState(state, req.session), public: buildPublic(state) });
}));

app.post('/api/accounts/import', auth, requireRole('admin'), asyncHandler(async (req, res) => {
  const csv = req.body && req.body.csv;
  if (typeof csv !== 'string' || !csv.trim()) {
    return res.status(400).json({
      error: 'File CSV akun kosong.',
      errors: ['Unggah file CSV yang berisi header peran, username, dan password.']
    });
  }
  if (csv.length > 200000) {
    return res.status(413).json({
      error: 'File CSV terlalu besar (maksimal 200 KB).',
      errors: ['Pecah unggahan menjadi beberapa file yang lebih kecil.']
    });
  }
  const latest = await getCurrentState();
  const nextState = cloneState(latest);
  const parsed = parseAccountsCsv(csv, latest.accounts);
  if (!parsed.ok) {
    return res.status(400).json({ error: parsed.error, errors: parsed.errors });
  }
  nextState.accounts = parsed.accounts;
  const message = parsed.imported + ' akun diperbarui dari CSV.';

  if (storage === 'firestore' && db) {
    try {
      await syncAccountsToFirestore(db, nextState);
      state = nextState;
      res.json({ imported: parsed.imported, message, state: scopedState(state, req.session), public: buildPublic(state) });
    } catch (err) {
      console.error('Gagal menyimpan akun ke Firestore:', err && err.message ? err.message : err);
      res.status(500).json({ error: 'Gagal menyimpan akun login ke Cloud Firestore.' });
    }
    return;
  }

  state = nextState;
  saveState(state);
  res.json({ imported: parsed.imported, message, state: scopedState(state, req.session), public: buildPublic(state) });
}));

app.post('/api/reset', auth, requireRole('admin'), asyncHandler(async (req, res) => {
  if (storage === 'firestore' && db) {
    try {
      state = await seedFirestore(db);
      res.json({ state: scopedState(state, req.session), public: buildPublic(state) });
    } catch (err) {
      console.error('Gagal mereset Firestore:', err && err.message ? err.message : err);
      res.status(500).json({ error: 'Gagal mereset data pada Cloud Firestore.' });
    }
    return;
  }

  state = resetState();
  res.json({ state: scopedState(state, req.session), public: buildPublic(state) });
}));

app.get('/api/export.csv', auth, requireRole('admin'), asyncHandler(async (req, res) => {
  const current = await getCurrentState();
  const rows = filterStudents(current, req.query);
  const filename = 'rekap-absen-sdn033-' + new Date().toISOString().slice(0, 10) + '.csv';
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(toCsv(rows));
}));

app.post('/api/notes', auth, asyncHandler(async (req, res) => {
  if (req.session.role !== 'admin' && req.session.role !== 'guru') {
    return res.status(403).json({ error: 'Aksi ini hanya tersedia untuk admin atau guru.' });
  }

  if (storage === 'firestore' && db) {
    const latest = await getCurrentState();
    const nextState = cloneState(latest);
    const result = addNote(nextState, req.body || {}, { persist: false });
    if (result.error) return res.status(result.status || 400).json({ error: result.error });
    try {
      await syncNoteToFirestore(db, nextState, result.student);
      state = nextState;
      res.status(201).json({ note: result.note, state: scopedState(state, req.session), public: buildPublic(state) });
    } catch (err) {
      console.error('Gagal menyimpan surat izin ke Firestore:', err && err.message ? err.message : err);
      res.status(500).json({ error: 'Gagal menyimpan keterangan izin/sakit ke Cloud Firestore.' });
    }
    return;
  }

  const result = addNote(state, req.body || {});
  if (result.error) return res.status(result.status || 400).json({ error: result.error });
  res.status(201).json({ note: result.note, state: scopedState(state, req.session), public: buildPublic(state) });
}));

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed' && req.path.startsWith('/api/')) {
    return res.status(400).json({ error: 'Format JSON tidak valid.' });
  }
  if (err && req.path.startsWith('/api/')) {
    console.error('Error API:', err && err.message ? err.message : err);
    return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
  next(err);
});
