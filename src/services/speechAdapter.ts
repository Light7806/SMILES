import { createSpeechSession, speechErrorMessage } from '../speech.mjs';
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

function isMobileDevice(): boolean {
  return typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function pickAudioMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  if (typeof MediaRecorder.isTypeSupported !== 'function') return '';
  for (const candidate of [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ]) {
    if (MediaRecorder.isTypeSupported(candidate)) return candidate;
  }
  return undefined;
}

function isMediaRecorderSupported(): boolean {
  return (
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    pickAudioMimeType() !== undefined
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  }
  return btoa(chunks.join(''));
}

async function queryMicPermissionState(): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
  try {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return 'unknown';
    const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return status.state;
  } catch {
    return 'unknown';
  }
}

type MicProbeResult =
  | { ok: true }
  | { ok: false; reason: 'insecure' | 'unsupported' | 'no-device' | 'denied' | 'dismissed' };

async function requestMicrophoneAccess(): Promise<MicProbeResult> {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return { ok: false, reason: 'insecure' };
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return { ok: false, reason: 'unsupported' };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return { ok: true };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return { ok: false, reason: 'no-device' };
    }
    const perm = await queryMicPermissionState();
    if (perm === 'denied') {
      return { ok: false, reason: 'denied' };
    }
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return { ok: false, reason: perm === 'prompt' ? 'dismissed' : 'denied' };
    }
    return { ok: false, reason: 'dismissed' };
  }
}

function micFailureMessage(reason: Exclude<MicProbeResult, { ok: true }>['reason'], mobile: boolean): string {
  if (reason === 'insecure') {
    return 'Microphone access requires HTTPS (or localhost). Open this site over HTTPS and try again.';
  }
  if (reason === 'no-device') {
    return 'No microphone was detected on this device. Connect or enable a microphone and try again.';
  }
  if (reason === 'denied') {
    return mobile
      ? 'Microphone access is blocked for this site. Tap the lock or settings icon in your browser address bar, set Microphone to Allow, and try again.'
      : 'Microphone access was blocked. Allow microphone access in your browser and system settings, then try again.';
  }
  return mobile
    ? 'Microphone permission was not granted. Tap the mic button to allow access and try again.'
    : 'Microphone permission was not granted. Tap the mic button and choose Allow when your browser prompts.';
}

function createMediaRecorderSession(handlers: SpeechStartHandlers): ActiveSpeechSession {
  let recorder: MediaRecorder | undefined;
  let stream: MediaStream | undefined;
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const controller = new AbortController();
  const mobile = isMobileDevice();
  const release = () => {
    clearTimeout(timer);
    stream?.getTracks().forEach((track) => track.stop());
  };

  function stop() {
    if (recorder?.state === 'recording') {
      handlers.onState('stopping');
      handlers.onMessage('Finishing dictation…');
      recorder.stop();
    } else if (!recorder) {
      cancelled = true;
      handlers.onState('idle');
    }
  }

  async function start() {
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      handlers.onMessage(micFailureMessage('insecure', mobile));
      handlers.onState('idle');
      return;
    }
    handlers.onState('starting');
    handlers.onMessage('Starting microphone — allow access if your browser asks.');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (cancelled) {
        release();
        return;
      }
      const chosenMime = pickAudioMimeType();
      recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onstop = async () => {
        release();
        if (cancelled) return;
        try {
          const blobType = (chunks[0]?.type || recorder?.mimeType || chosenMime || 'audio/webm').split(';')[0];
          const bytes = new Uint8Array(await new Blob(chunks, { type: blobType }).arrayBuffer());
          if (bytes.length < 100) {
            handlers.onState('idle');
            handlers.onMessage("Didn't catch anything. Try again.");
            return;
          }
          const response = await fetch('/api/v1/speech/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audio: bytesToBase64(bytes), mimeType: blobType }),
            signal: controller.signal,
          });
          const data = (await response.json()) as { transcript?: string; error?: string };
          if (response.status === 422 || (response.ok && !data.transcript?.trim())) {
            handlers.onState('idle');
            handlers.onMessage("Didn't catch anything. Try again.");
            return;
          }
          if (!response.ok || !data.transcript) {
            throw Error(data.error || 'No transcript received.');
          }
          if (!cancelled) {
            handlers.onState('idle');
            handlers.onComplete(data.transcript);
          }
        } catch (err) {
          const detail = err instanceof Error ? err.message : String(err);
          if (!cancelled) {
            handlers.onMessage('Could not transcribe: ' + detail);
            handlers.onState('idle');
          }
        }
      };
      recorder.start(250);
      handlers.onState('listening');
      handlers.onMessage('Listening — speak your request, then tap Stop.');
      timer = setTimeout(stop, 25000);
    } catch (err) {
      release();
      if (cancelled) return;
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        handlers.onMessage(micFailureMessage('no-device', mobile));
      } else if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        const perm = await queryMicPermissionState();
        handlers.onMessage(micFailureMessage(perm === 'prompt' ? 'dismissed' : 'denied', mobile));
      } else {
        const detail = err instanceof Error ? err.message : String(err);
        handlers.onMessage('Could not start microphone: ' + detail);
      }
      handlers.onState('idle');
    }
  }

  return {
    start,
    stop,
    dispose() {
      cancelled = true;
      controller.abort();
      if (recorder?.state === 'recording') recorder.stop();
      release();
    },
  };
}

export function createPlaygroundSpeechAdapter({
  speechConfigured = false,
}: { speechConfigured?: boolean } = {}): SpeechProviderAdapter {
  const hasRecognition = Boolean(getBrowserRecognitionCtor());
  const hasRecorderFallback = speechConfigured && isMediaRecorderSupported();

  return {
    providerId: hasRecognition ? 'web-speech' : 'gemini-audio',
    label: hasRecognition ? 'Browser Speech (en-IN)' : 'Recorded Speech',
    isSupported: () => hasRecognition || hasRecorderFallback,
    createSession(handlers) {
      const mobile = isMobileDevice();
      const Recognition = getBrowserRecognitionCtor();

      if (!Recognition) {
        if (!hasRecorderFallback) {
          throw new Error(
            'Speech recognition is unavailable in this browser. Open this page in Google Chrome, or type your notes directly below.'
          );
        }
        return createMediaRecorderSession(handlers);
      }

      let disposed = false;
      let active: ActiveSpeechSession;

      const startRecorderFallback = () => {
        if (disposed) return;
        active.dispose();
        active = createMediaRecorderSession(handlers);
        active.start();
      };

      const startRecognition = (allowPermissionProbe: boolean) => {
        active = createSpeechSession({
          Recognition,
          continuous: !mobile,
          mobile,
          onUnavailable: hasRecorderFallback
            ? startRecorderFallback
            : undefined,
          onPermissionBlocked: async (code) => {
            if (disposed) return;
            active.dispose();
            if (!allowPermissionProbe) {
              if (hasRecorderFallback) {
                startRecorderFallback();
                return;
              }
              handlers.onState('idle');
              handlers.onMessage(speechErrorMessage(code, { mobile }));
              return;
            }
            const probe = await requestMicrophoneAccess();
            if (disposed) return;
            if (probe.ok) {
              // Permission was granted via getUserMedia; retry speech recognition,
              // or fall back to recorded speech if this browser blocks Recognition itself.
              startRecognition(false);
              active.start();
              return;
            }
            handlers.onState('idle');
            handlers.onMessage(micFailureMessage(probe.reason, mobile));
          },
          onState: handlers.onState,
          onMessage: handlers.onMessage,
          onTranscript: handlers.onTranscript,
          onComplete: handlers.onComplete,
        });
      };

      startRecognition(true);

      return {
        start() {
          if (typeof window !== 'undefined' && !window.isSecureContext) {
            handlers.onState('idle');
            handlers.onMessage(micFailureMessage('insecure', mobile));
            return;
          }
          active.start();
        },
        stop() {
          active.stop();
        },
        dispose() {
          disposed = true;
          active.dispose();
        },
      };
    },
  };
}

export const webSpeechAdapter: SpeechProviderAdapter = {
  providerId: 'web-speech',
  label: 'Browser Speech (en-IN)',
  isSupported() {
    return Boolean(getBrowserRecognitionCtor());
  },
  createSession(handlers) {
    return createPlaygroundSpeechAdapter({ speechConfigured: false }).createSession(handlers);
  },
};
