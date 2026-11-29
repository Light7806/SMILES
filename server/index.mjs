import {existsSync} from 'node:fs';
import os from 'node:os';
import 'dotenv/config';
import { createApp } from './app.mjs';
import {createQuotaFetch} from './daily-quota.mjs';
// Sarvam live WebSocket streaming disabled:
// import {installSpeechStream} from './speech-stream.mjs';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const quotaLimit = Number(process.env.SMILES_DAILY_QUOTA || 500);
const quotaFile = process.env.SMILES_QUOTA_FILE || (process.env.RENDER ? path.join(os.tmpdir(), 'smiles-usage', 'daily.json') : path.join(root, '.usage', 'daily.json'));
const apiApp = createApp({apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || 'gemini-2.5-flash', fetchImpl: createQuotaFetch({file: quotaFile, limit: quotaLimit})});
const app = express();
const downloadFile = path.join(root, 'release', 'SMILES-Setup.exe');
const releaseUrl = process.env.SMILES_INSTALLER_URL;
if (releaseUrl && new URL(releaseUrl).protocol !== 'https:') throw Error('Installer URL must use HTTPS');
app.get('/api/desktop', (_req,res)=>res.json({
  available:Boolean(releaseUrl) || existsSync(downloadFile),
  url:'/downloads/SMILES-Setup.exe', localPreview:!releaseUrl
}));
app.get('/downloads/SMILES-Setup.exe', (_req,res)=>{
  if (releaseUrl) return res.redirect(302,releaseUrl);
  if (existsSync(downloadFile)) return res.download(downloadFile);
  return res.status(404).send('The Windows installer is unavailable on this server.');
});
app.use(apiApp);
if (process.argv.includes('--production')) {
  app.use(express.static(path.join(root, 'dist')));
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(root, 'dist/index.html')));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({root, server: {middlewareMode: true, watch: {ignored: ['**/release/**', '**/desktop-dist/**']}}, appType: 'spa'});
  app.use(vite.middlewares);
}
const port = Number(process.env.PORT || 3000);
app.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`SMILES ready at http://localhost:${port}`));
// Sarvam live WebSocket streaming disabled:
// const reserveSpeech = createQuotaFetch({file: quotaFile, limit: quotaLimit, fetchImpl: async () => {}});
// installSpeechStream(server, {reserve: () => reserveSpeech('https://api.sarvam.ai/speech-to-text-realtime/ws')});
