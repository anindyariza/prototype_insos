import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, applicationDefault, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function resolveCredentialPath(rawPath) {
  if (!rawPath) return null;
  return path.isAbsolute(rawPath) ? rawPath : path.resolve(ROOT, rawPath);
}

function loadCredential() {
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson && inlineJson.trim()) {
    const parsed = JSON.parse(inlineJson);
    if (parsed && typeof parsed.private_key === 'string') {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    return { credential: cert(parsed), source: 'env:FIREBASE_SERVICE_ACCOUNT_JSON' };
  }

  const keyPath = resolveCredentialPath(process.env.GOOGLE_APPLICATION_CREDENTIALS);
  if (keyPath && fs.existsSync(keyPath)) {
    const parsed = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    return { credential: cert(parsed), source: 'file:' + path.basename(keyPath) };
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return { error: 'File GOOGLE_APPLICATION_CREDENTIALS tidak ditemukan: ' + keyPath };
  }

  const defaultKey = path.join(ROOT, 'serviceAccountKey.json');
  if (fs.existsSync(defaultKey)) {
    const parsed = JSON.parse(fs.readFileSync(defaultKey, 'utf8'));
    return { credential: cert(parsed), source: 'file:serviceAccountKey.json' };
  }

  return { credential: applicationDefault(), source: 'adc' };
}

export function initFirestoreClient() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || '';
  const databaseId = process.env.FIREBASE_DATABASE_ID || '(default)';

  if (!projectId && !process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.FIREBASE_SERVICE_ACCOUNT_JSON && !fs.existsSync(path.join(ROOT, 'serviceAccountKey.json'))) {
    return {
      enabled: false,
      projectId: '',
      databaseId,
      reason: 'Kredensial Firebase belum dikonfigurasi (.env atau serviceAccountKey.json).'
    };
  }

  try {
    const cred = loadCredential();
    if (cred.error) {
      return { enabled: false, projectId, databaseId, reason: cred.error };
    }

    const app = getApps().length
      ? getApps()[0]
      : initializeApp({
          credential: cred.credential,
          ...(projectId ? { projectId } : {})
        });

    const db = databaseId && databaseId !== '(default)'
      ? getFirestore(app, databaseId)
      : getFirestore(app);

    db.settings({ ignoreUndefinedProperties: true });

    return {
      enabled: true,
      db,
      projectId: app.options.projectId || projectId,
      databaseId: databaseId || '(default)',
      credentialSource: cred.source
    };
  } catch (err) {
    return {
      enabled: false,
      projectId,
      databaseId,
      reason: 'Gagal inisialisasi Firebase Admin SDK: ' + (err && err.message ? err.message : String(err))
    };
  }
}
