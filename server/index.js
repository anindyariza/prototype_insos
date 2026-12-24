import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { ROLE_META, PARENT_DEMOS } from '../src/data.js';
import {
  loadState, saveState, resetState, publicSummary, scopedState,
  applyTap, filterStudents, toCsv, addNote
} from './store.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';

let state = loadState();
const sessions = new Map();

const app = express();
app.use(express.json({ limit: '1mb' }));

function auth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const session = sessions.get(token);
  if (!session) return res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk kembali.' });
  req.session = session;
  req.token = token;
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.session.role !== role) return res.status(403).json({ error: 'Aksi ini hanya tersedia untuk peran ' + ROLE_META[role].label + '.' });
    next();
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'sdn033-absensi-iot', time: new Date().toISOString() });
});

app.get('/api/public', (_req, res) => {
  res.json(publicSummary(state));
});

app.post('/api/login', (req, res) => {
  const { role, username, password, parentId } = req.body || {};
  const meta = ROLE_META[role];
  if (!meta) return res.status(400).json({ error: 'Peran tidak dikenal.' });
  if (username !== meta.account || password !== meta.pass) {
    return res.status(401).json({ error: 'Username atau password tidak cocok dengan akun demo ' + meta.label + '. Gunakan ' + meta.account + ' / ' + meta.pass + '.' });
  }
  const session = { role };
  if (role === 'ortu') {
    const valid = PARENT_DEMOS.some(p => p.studentId === Number(parentId));
    if (!valid) return res.status(400).json({ error: 'Pilih anak yang tersedia pada akun demo orang tua.' });
    session.parentId = Number(parentId);
  }
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, session);
  res.json({ token, session, state: scopedState(state, session), public: publicSummary(state) });
});

app.get('/api/state', auth, (req, res) => {
  res.json({ state: scopedState(state, req.session), public: publicSummary(state) });
});

app.post('/api/logout', auth, (req, res) => {
  sessions.delete(req.token);
  res.json({ ok: true });
});

app.post('/api/tap', auth, requireRole('admin'), (req, res) => {
  const result = applyTap(state, req.body && req.body.studentId);
  if (!result) return res.status(404).json({ error: 'Siswa tidak ditemukan.' });
  res.json({ tap: result.tap, state: scopedState(state, req.session), public: publicSummary(state) });
});

app.patch('/api/settings', auth, requireRole('admin'), (req, res) => {
  const { mode, soundOn } = req.body || {};
  if (mode !== undefined) {
    if (mode !== 'ontime' && mode !== 'late') return res.status(400).json({ error: 'Mode waktu tidak valid.' });
    state.mode = mode;
  }
  if (soundOn !== undefined) {
    if (typeof soundOn !== 'boolean') return res.status(400).json({ error: 'Nilai suara tidak valid.' });
    state.soundOn = soundOn;
  }
  saveState(state);
  res.json({ state: scopedState(state, req.session), public: publicSummary(state) });
});

app.post('/api/reset', auth, requireRole('admin'), (req, res) => {
  state = resetState();
  res.json({ state: scopedState(state, req.session), public: publicSummary(state) });
});

app.get('/api/export.csv', auth, requireRole('admin'), (req, res) => {
  const rows = filterStudents(state, req.query);
  const filename = 'rekap-absen-sdn033-' + new Date().toISOString().slice(0, 10) + '.csv';
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(toCsv(rows));
});

app.post('/api/notes', auth, (req, res) => {
  if (req.session.role !== 'admin' && req.session.role !== 'guru') {
    return res.status(403).json({ error: 'Aksi ini hanya tersedia untuk admin atau guru.' });
  }
  const result = addNote(state, req.body || {});
  if (result.error) return res.status(result.status || 400).json({ error: result.error });
  res.status(201).json({ note: result.note, state: scopedState(state, req.session), public: publicSummary(state) });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed' && req.path.startsWith('/api/')) {
    return res.status(400).json({ error: 'Format JSON tidak valid.' });
  }
  if (err && req.path.startsWith('/api/')) {
    return res.status(500).json({ error: 'Terjadi kesalahan pada server lokal.' });
  }
  next(err);
});

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

app.listen(PORT, HOST, () => {
  console.log('API SDN 033 berjalan di http://' + HOST + ':' + PORT);
});
