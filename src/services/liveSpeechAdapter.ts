/* Sarvam live WebSocket speech adapter disabled:
import type {ActiveSpeechSession, SpeechProviderAdapter, SpeechStartHandlers} from '../types/smiles';

function createLiveSession(
  handlers: SpeechStartHandlers,
  onUnavailable?: () => void
): ActiveSpeechSession {
  let socket: WebSocket | undefined;
  let stream: MediaStream | undefined;
  let context: AudioContext | undefined;
  let node: AudioWorkletNode | undefined;
  let zeroGain: GainNode | undefined;
  let ready = false;
  let receivedTranscript = false;
  let latestPartial = '';
  let finished = false;
  let stopping = false;
  let flushed = false;
  let timer: ReturnType<typeof setTimeout>;
  const pendingChunks: ArrayBuffer[] = [];

  const releaseAudio = () => {
    clearTimeout(timer);
    node?.disconnect();
    zeroGain?.disconnect();
    stream?.getTracks().forEach(track => track.stop());
    if (context && context.state !== 'closed') void context.close().catch(() => {});
  };

  const complete = (text: string) => {
    if (finished) return;
    finished = true;
    releaseAudio();
    socket?.close();
    handlers.onState('idle');
    const clean = text.trim();
    if (clean) handlers.onComplete(clean);
    else handlers.onMessage("Didn't catch anything. Try again.");
  };

  const fail = (message: string) => {
    if (finished) return;
    if (onUnavailable && !stopping && !receivedTranscript) {
      finished = true;
      releaseAudio();
      socket?.close();
      onUnavailable();
      return;
    }
    finished = true;
    releaseAudio();
    socket?.close();
    handlers.onMessage(message);
    handlers.onState('idle');
  };

  const flushAndFinishStop = () => {
    if (finished || !ready || !flushed) return;
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send('stop');
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (latestPartial.trim()) complete(latestPartial);
        else fail('Could not finish live transcription. Please retry.');
      }, 2800);
    } else if (latestPartial.trim()) {
      complete(latestPartial);
    } else {
      fail('Dictation cancelled.');
    }
  };

  function stop() {
    if (finished || stopping) return;
    stopping = true;
    handlers.onState('stopping');
    clearTimeout(timer);
    if (node) {
      node.port.postMessage('flush');
      timer = setTimeout(() => {
        if (latestPartial.trim()) complete(latestPartial);
        else fail('Could not finish live transcription. Please retry.');
      }, 2800);
    } else if (latestPartial.trim()) {
      complete(latestPartial);
    } else {
      fail('Dictation cancelled.');
    }
  }

  async function start() {
    handlers.onState('starting');
    try {
      const wsUrl = `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/api/v1/speech/live`;
      socket = new WebSocket(wsUrl);
      socket.binaryType = 'arraybuffer';

      timer = setTimeout(() => fail('Could not connect to live dictation.'), 8000);

      socket.onmessage = event => {
        if (finished) return;
        const message = JSON.parse(event.data);
        if (message.event === 'ready') {
          ready = true;
          clearTimeout(timer);
          while (pendingChunks.length && socket?.readyState === WebSocket.OPEN) {
            const chunk = pendingChunks.shift()!;
            if (socket.bufferedAmount > 128000) {
              fail('Connection too slow for live dictation. Please retry.');
              return;
            }
            socket.send(chunk);
          }
          if (stopping && flushed) {
            flushAndFinishStop();
          } else if (!stopping) {
            timer = setTimeout(stop, 25000);
          }
        } else if (message.event === 'transcript.partial') {
          receivedTranscript = true;
          if (typeof message.text === 'string' && message.text.trim()) {
            latestPartial = message.text.trim();
          }
          handlers.onTranscript(message.text || '');
        } else if (message.event === 'transcript.final') {
          receivedTranscript = true;
          complete(message.text || latestPartial);
        } else if (message.event === 'error') {
          if (stopping && latestPartial.trim()) complete(latestPartial);
          else fail(message.message);
        }
      };
      socket.onerror = () => {
        if (stopping && latestPartial.trim()) complete(latestPartial);
        else fail('Could not connect to live dictation.');
      };
      socket.onclose = () => {
        if (!finished) {
          if (stopping && latestPartial.trim()) complete(latestPartial);
          else fail('Live dictation disconnected. Please retry.');
        }
      };

      context = new AudioContext();
      const [micStream] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          audio: {channelCount: 1, echoCancellation: true, noiseSuppression: true},
        }),
        context.resume(),
        context.audioWorklet.addModule('/pcm-worklet.js'),
      ]);
      stream = micStream;
      if (finished) { releaseAudio(); return; }

      node = new AudioWorkletNode(context, 'pcm-capture');
      zeroGain = context.createGain();
      zeroGain.gain.value = 0;
      context.createMediaStreamSource(stream).connect(node);
      node.connect(zeroGain);
      zeroGain.connect(context.destination);

      node.port.onmessage = audio => {
        if (finished) return;
        if (audio.data === 'flushed') {
          flushed = true;
          releaseAudio();
          flushAndFinishStop();
          return;
        }
        if (!(audio.data instanceof ArrayBuffer)) return;
        if (!ready) {
          if (pendingChunks.length < 100) pendingChunks.push(audio.data);
          return;
        }
        if (socket?.readyState === WebSocket.OPEN) {
          if (socket.bufferedAmount > 128000) {
            fail('Connection too slow for live dictation. Please retry.');
            return;
          }
          socket.send(audio.data);
        }
      };

      if (!stopping) {
        handlers.onState('listening');
        handlers.onMessage('Listening…');
      }
    } catch {
      fail('Could not start live dictation. Check microphone access.');
    }
  }

  return {
    start,
    stop,
    dispose() {
      finished = true;
      releaseAudio();
      socket?.close();
    },
  };
}

export function createLiveSpeechAdapter(onUnavailable?: () => void): SpeechProviderAdapter {
  return {
    providerId: 'sarvam-ai',
    label: 'Live dictation',
    isSupported: () =>
      typeof window !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia && window.AudioContext && window.AudioWorkletNode && typeof WebSocket !== 'undefined'),
    createSession: handlers => createLiveSession(handlers, onUnavailable),
  };
}

export const liveSpeechAdapter: SpeechProviderAdapter = createLiveSpeechAdapter();
*/
export {};
