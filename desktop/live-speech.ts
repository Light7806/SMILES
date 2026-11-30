import { createSpeechSession } from '../src/speech.mjs';
import { startLocalSpeech } from './local-speech';

let browserUnavailable = false;

export async function startDesktopSpeech(stream: MediaStream) {
  // Keep a local transcript of the same utterance in case Electron exposes
  // the browser API but cannot reach its recognition service.
  const finishLocal = await startLocalSpeech(stream);
  const browser = window as any;
  const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
  if (browserUnavailable || !Recognition) return finishLocal;

  let latest = '';
  let complete!: (text: string) => void;
  const result = new Promise<string>(resolve => { complete = resolve; });
  let session;
  try {
    session = createSpeechSession({
      Recognition,
      onTranscript: (text: string) => { latest = text; },
      onComplete: complete,
      onState: (state: string) => {
        if (state === 'idle') queueMicrotask(() => complete(latest));
      },
      onUnavailable: () => { browserUnavailable = true; complete(''); },
      onMessage: () => {},
    });
    session.start();
  } catch {
    browserUnavailable = true;
    return finishLocal;
  }
  return async () => {
    session.stop();
    try {
      const local = finishLocal();
      const preferred = await Promise.race([result, local.then(() => latest)]);
      const fallback = await local;
      return preferred || fallback;
    } finally { session.dispose(); }
  };
}
