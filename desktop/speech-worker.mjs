import path from 'node:path';
import { pipeline, env } from '@huggingface/transformers';
import { prepareSpeechAudio } from './speech-audio.mjs';

let recognizerPromise = null;
let queue = Promise.resolve();

function loadRecognizer(modelDir) {
  if (!recognizerPromise) {
    env.allowRemoteModels = false;
    env.allowLocalModels = true;
    env.localModelPath = modelDir.endsWith(path.sep) ? modelDir : modelDir + path.sep;
    recognizerPromise = pipeline('automatic-speech-recognition', 'moonshine-tiny-ONNX', {
      dtype: 'q8',
    }).catch(error => {
      recognizerPromise = null;
      throw error;
    });
  }
  return recognizerPromise;
}

process.parentPort.on('message', event => {
  const payload = event.data || {};
  queue = queue.then(async () => {
    try {
      if (payload.op === 'prepare') {
        await loadRecognizer(payload.modelDir);
        process.parentPort.postMessage({ id: payload.id, ok: true });
        return;
      }
      if (payload.op === 'transcribe') {
        const raw = payload.samples instanceof Float32Array
          ? payload.samples
          : new Float32Array(payload.samples);
        const audio = prepareSpeechAudio(raw);
        if (!audio) {
          process.parentPort.postMessage({ id: payload.id, text: '' });
          return;
        }
        const asr = await loadRecognizer(payload.modelDir);
        const result = await asr(audio);
        const text = typeof result?.text === 'string' ? result.text.trim() : '';
        process.parentPort.postMessage({ id: payload.id, text });
        return;
      }
      process.parentPort.postMessage({ id: payload.id, error: 'Unsupported speech operation.' });
    } catch (error) {
      process.parentPort.postMessage({
        id: payload.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });
});
