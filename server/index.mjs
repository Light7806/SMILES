import {existsSync} from 'node:fs';
import 'dotenv/config';
import { createApp } from './app.mjs';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiApp = createApp({apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || 'gemini-2.5-flash'});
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
