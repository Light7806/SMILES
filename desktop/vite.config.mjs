import {defineConfig} from 'vite';

// Ship the pinned library's embedded worker as a separate local script. Its
// legacy WASM bindings need dynamic code generation only inside that worker.
const speechWorker = {
  name: 'local-speech-worker',
  enforce: 'pre',
  transform(source,id) {
    if (!id.replaceAll('\\','/').endsWith('/vosk-browser/dist/vosk.js')) return;
    const pattern = /var WorkerFactory = createBase64WorkerFactory\('([A-Za-z0-9+/=]+)'[^;]*\);/;
    const match = pattern.exec(source);
    if (!match) throw Error('Unexpected Vosk worker bundle');
    // The installer already stores the archive on disk. Keep the unpacked
    // model in the worker's in-memory filesystem for this app session.
    const worker = Buffer.from(match[1],'base64').toString('utf8')
      .replace('this.Vosk.FS.mount(this.Vosk.IDBFS, {}, storagePath);','')
      .replace(/return this\.Vosk\.syncFilesystem\((?:true|false)\);/g,'return;');
    this.emitFile({type:'asset',fileName:'assets/speech-worker.js',source:worker});
    return source.replace(pattern,"function WorkerFactory(){return new Worker('smiles://desktop/assets/speech-worker.js')}");
  }
};
export default defineConfig({root:'desktop',base:'./',plugins:[speechWorker],build:{outDir:'../desktop-dist',emptyOutDir:true}});
