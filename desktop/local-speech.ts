import { Model } from 'vosk-browser';
import processorUrl from '../public/pcm-worklet.js?url&no-inline';

let loading: Promise<Model> | undefined;
export function prepareSpeech() {
  if (!loading) loading = new Promise<Model>((resolve, reject) => {
    const model = new Model('smiles://desktop/model-en-us-0.15.tar.gz', -1);
    const failed = () => { model.terminate(); reject(Error('Offline speech model could not load.')); };
    const timeout = window.setTimeout(failed, 60000);
    model.on('error', event => { console.error('Offline speech initialization:',event); clearTimeout(timeout); failed(); });
    model.on('load', message => {
      clearTimeout(timeout);
      if ('result' in message && message.result) resolve(model);
      else failed();
    });
  }).catch(error => { loading = undefined; throw error; });
  return loading;
}

export async function startLocalSpeech(stream: MediaStream) {
  const model = await prepareSpeech();
  const context = new AudioContext({ sampleRate: 16000 });
  try {
    await context.audioWorklet.addModule(processorUrl);
    await context.resume();
    const source = context.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(context, 'pcm-capture');
    const recognizer = new model.KaldiRecognizer(16000);
    const words: string[] = [];
    let pending = 0, flushed = false, finalRequested = false;
    let finish!: (text: string) => void, fail!: (error: Error) => void;
    const done = new Promise<string>((resolve,reject) => {finish=resolve; fail=reject;});
    // An asynchronous worker failure may arrive before the user presses Stop.
    void done.catch(()=>{});
    function finalize() {
      if (flushed && pending === 0 && !finalRequested) {
        finalRequested = true;
        recognizer.retrieveFinalResult();
      }
    }
    recognizer.on('result', message => {
      if ('result' in message && 'text' in message.result && message.result.text) words.push(message.result.text);
      if (finalRequested) finish(words.join(' '));
      else { pending--; finalize(); }
    });
    recognizer.on('partialresult', () => { pending--; finalize(); });
    recognizer.on('error', () => fail(Error('Local recognition failed.')));
    node.port.onmessage = ({data}) => {
      if (data === 'flushed') { flushed=true; finalize(); return; }
      pending++;
      recognizer.acceptWaveformFloat(Float32Array.from(new Int16Array(data), n=>n/32768),16000);
    };
    source.connect(node);
    node.connect(context.destination); // processor emits silence
    return async () => {
      source.disconnect();
      node.port.postMessage('stop');
      const timeout=window.setTimeout(()=>fail(Error('Local recognition timed out.')),10000);
      try {return await done;}
      finally {
        clearTimeout(timeout);
        recognizer.remove();
        node.disconnect();
        await context.close();
      }
    };
  } catch(error) { await context.close(); throw error; }
}
