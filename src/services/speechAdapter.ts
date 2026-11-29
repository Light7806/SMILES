import { createSpeechSession } from '../speech.mjs';
// Sarvam speech adapters disabled:
// import { createLiveSpeechAdapter, liveSpeechAdapter } from './liveSpeechAdapter.ts';
import type {
  ActiveSpeechSession,
  SpeechProviderAdapter,
  SpeechStartHandlers,
} from '../types/smiles.ts';

function getBrowserRecognitionCtor(): unknown {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as Record<string, unknown>;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

/* Sarvam adapters disabled:
function bytesToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  }
  return btoa(chunks.join(''));
}

export function preferredSpeechAdapter(sarvamConfigured: boolean): SpeechProviderAdapter {
  if (!sarvamConfigured) return webSpeechAdapter;
  if (!liveSpeechAdapter.isSupported()) return browserFirstSpeechAdapter(true);
  const fallback = browserFirstSpeechAdapter(true);
  return {
    providerId: 'sarvam-ai',
    label: 'Live dictation (Sarvam)',
    isSupported: () => true,
    createSession(handlers) {
      let active: ActiveSpeechSession;
      const live = createLiveSpeechAdapter(() => {
        live.dispose();
        if (fallback.isSupported()) {
          active = fallback.createSession(handlers);
          active.start();
        } else {
          handlers.onMessage('Live speech connection failed. Please retry.');
          handlers.onState('idle');
        }
      }).createSession(handlers);
      active = live;
      return {
        start: () => active.start(),
        stop: () => active.stop(),
        dispose: () => active.dispose(),
      };
    },
  };
}

export function browserFirstSpeechAdapter(allowFallback: boolean): SpeechProviderAdapter {
  if (!allowFallback) return webSpeechAdapter;
  if (!webSpeechAdapter.isSupported()) return sarvamSpeechAdapter;
  return {
    ...webSpeechAdapter,
    createSession(handlers) {
      const browser = createBrowserSession(handlers, () => {
        browser.dispose();
        active = sarvamSpeechAdapter.createSession(handlers);
        active.start();
      });
      let active = browser;
      return {start: () => active.start(), stop: () => active.stop(), dispose: () => active.dispose()};
    },
  };
}
*/

export const webSpeechAdapter: SpeechProviderAdapter = {
  providerId: 'web-speech',
  label: 'Browser Speech (en-IN)',
  isSupported() {
    return Boolean(getBrowserRecognitionCtor());
  },
  createSession: createBrowserSession,
};

function createBrowserSession(handlers: SpeechStartHandlers, onUnavailable?: () => void): ActiveSpeechSession {
    const Recognition = getBrowserRecognitionCtor();
    if (!Recognition) {
      throw new Error(
        'Speech recognition is unavailable in this browser. Open this page in Google Chrome, or type your notes directly below.'
      );
    }
    return createSpeechSession({
      Recognition,
      onUnavailable,
      continuous: !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent),
      onState: handlers.onState,
      onMessage: handlers.onMessage,
      onTranscript: handlers.onTranscript,
      onComplete: handlers.onComplete,
    });
}

/* Sarvam REST speech adapter disabled:
export const sarvamSpeechAdapter: SpeechProviderAdapter = {
  providerId: 'sarvam-ai',
  label: 'Sarvam speech',
  isSupported: () => typeof MediaRecorder !== 'undefined' &&
    MediaRecorder.isTypeSupported('audio/webm') && Boolean(navigator.mediaDevices?.getUserMedia),
  createSession(handlers) {
    let recorder: MediaRecorder | undefined;
    let stream: MediaStream | undefined;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    const release = () => {
      clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
    };
    function stop() {
      if (recorder?.state === 'recording') {
        handlers.onState('stopping');
        recorder.stop();
      } else if (!recorder) {
        cancelled = true;
        handlers.onState('idle');
      }
    }
    async function start() {
      handlers.onState('starting');
      try {
        stream = await navigator.mediaDevices.getUserMedia({audio:true});
        if (cancelled) { release(); return; }
        recorder = new MediaRecorder(stream, {mimeType:'audio/webm'});
        const chunks: Blob[] = [];
        recorder.ondataavailable = event => chunks.push(event.data);
        recorder.onstop = async () => {
          release();
          if (cancelled) return;
          try {
            const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
            const response = await fetch('/api/v1/speech/transcribe', {
              method:'POST', headers:{'Content-Type':'application/json'},
              body:JSON.stringify({audio:bytesToBase64(bytes),mimeType:'audio/webm'}),
              signal:controller.signal
            });
            const data = await response.json();
            if (!response.ok || !data.transcript) throw Error(data.error || 'No transcript received.');
            if (!cancelled) { handlers.onState('idle'); handlers.onComplete(data.transcript); }
          } catch (err) {
            const detail = err instanceof Error ? err.message : String(err);
            if (!cancelled) { handlers.onMessage('Could not transcribe: ' + detail); handlers.onState('idle'); }
          }
        };
        recorder.start(250);
        handlers.onState('listening');
        handlers.onMessage('Listening. Press Stop to transcribe.');
        timer = setTimeout(stop,25000);
      } catch (err) {
        release();
        const detail = err instanceof Error ? err.message : String(err);
        if (!cancelled) { handlers.onMessage('Could not start microphone: ' + detail); handlers.onState('idle'); }
      }
    }
    return {start,stop,dispose(){cancelled=true; controller.abort(); if(recorder?.state==='recording')recorder.stop();release();}};
  }
};
*/
