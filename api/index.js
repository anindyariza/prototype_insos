import { app, ensureReady } from '../server/app.js';

export default async function handler(req, res) {
  await ensureReady();
  return app(req, res);
}
