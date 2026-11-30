import processorUrl from '../public/pcm-worklet.js?url&no-inline';

const bridge = (window as any).smilesDesktop;
const SAMPLE_RATE = 16000;
const MAX_SAMPLES = SAMPLE_RATE * 30;
const STOP_DRAIN_MS = 140;

let modelLoading: Promise<void> | undefined;
let audioSetup: Promise<{ context: AudioContext }> | undefined;

async function createWorkletContext() {
  const context = new AudioContext({ sampleRate: SAMPLE_RATE });
  try {
    await context.audioWorklet.addModule(processorUrl);
    return { context };
  } catch (error) {
    await context.close().catch(() => {});
    throw error;
  }
}

async function ensureWorkletContext() {
  if (audioSetup) {
    try {
      const entry = await audioSetup;
      if (entry.context.state !== 'closed') return entry;
    } catch {
      audioSetup = undefined;
    }
  }
  audioSetup = createWorkletContext().catch(error => {
    audioSetup = undefined;
    throw error;
  });
  return audioSetup;
}

export function prepareSpeech(): Promise<void> {
  if (!modelLoading) {
    modelLoading = Promise.resolve(bridge.prepareSpeech()).catch(error => {
      modelLoading = undefined;
      throw error;
    });
  }
  void ensureWorkletContext().catch(() => {});
  return modelLoading;
}

export type LocalSpeechSession = {
  finish: (releaseStream?: () => void) => Promise<string>;
  dispose: () => void;
};

export async function startLocalSpeech(stream: MediaStream): Promise<LocalSpeechSession> {
  void prepareSpeech().catch(() => {});
  const { context } = await ensureWorkletContext();
  await context.resume();

  let source: MediaStreamAudioSourceNode;
  let activeContext = context;
  let temporaryContext = false;
  try {
    source = activeContext.createMediaStreamSource(stream);
  } catch {
    const fresh = await createWorkletContext();
    activeContext = fresh.context;
    temporaryContext = true;
    await activeContext.resume();
    source = activeContext.createMediaStreamSource(stream);
  }

  const node = new AudioWorkletNode(activeContext, 'pcm-capture');
  const zeroGain = activeContext.createGain();
  zeroGain.gain.value = 0;

  const chunks: ArrayBuffer[] = [];
  let totalSamples = 0;
  let flushed = false;
  let resolveFlush!: () => void;
  const flushedPromise = new Promise<void>(resolve => {
    resolveFlush = resolve;
  });

  node.port.onmessage = ({ data }) => {
    if (data === 'flushed') {
      flushed = true;
      resolveFlush();
      return;
    }
    if (!(data instanceof ArrayBuffer) || totalSamples >= MAX_SAMPLES) return;
    chunks.push(data);
    totalSamples += data.byteLength >> 1;
  };

  source.connect(node);
  node.connect(zeroGain);
  zeroGain.connect(activeContext.destination);

  let disposed = false;
  const cleanupNodes = () => {
    if (disposed) return;
    disposed = true;
    node.port.onmessage = null;
    try { source.disconnect(); } catch {}
    try { node.disconnect(); } catch {}
    try { zeroGain.disconnect(); } catch {}
    if (temporaryContext && activeContext.state !== 'closed') {
      void activeContext.close().catch(() => {});
    }
  };

  return {
    async finish(releaseStream?: () => void): Promise<string> {
      if (disposed) return '';
      // Let trailing mic frames (e.g. final consonant of short words) reach the worklet.
      await new Promise(resolve => window.setTimeout(resolve, STOP_DRAIN_MS));
      if (!flushed) {
        node.port.postMessage('stop');
        await Promise.race([
          flushedPromise,
          new Promise<void>(resolve => window.setTimeout(resolve, 1500)),
        ]);
      }
      cleanupNodes();
      releaseStream?.();

      if (!totalSamples) return '';
      const samples = new Float32Array(Math.min(totalSamples, MAX_SAMPLES));
      let offset = 0;
      for (const chunk of chunks) {
        const view = new Int16Array(chunk);
        const take = Math.min(view.length, samples.length - offset);
        for (let i = 0; i < take; i++) {
          samples[offset++] = view[i] / 32768;
        }
        if (offset >= samples.length) break;
      }

      await prepareSpeech();
      const text = await bridge.transcribe(samples);
      return typeof text === 'string' ? text.trim() : '';
    },
    dispose() {
      cleanupNodes();
    },
  };
}
