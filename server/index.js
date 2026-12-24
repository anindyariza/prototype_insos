import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { app, ensureReady, getStorageInfo } from './app.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

async function bootstrap() {
  await ensureReady();
  const { storage } = getStorageInfo();
  app.listen(PORT, HOST, () => {
    console.log('API SDN 033 berjalan di http://' + HOST + ':' + PORT + ' [' + storage + ']');
  });
}

bootstrap();
