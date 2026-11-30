export const SAMPLE_RATE = 16000;
const SILENCE_THRESHOLD = 0.004;
const CONTEXT_SAMPLES = Math.round(SAMPLE_RATE * 0.08);
const LEAD_PAD_SAMPLES = Math.round(SAMPLE_RATE * 0.1);
const TAIL_PAD_SAMPLES = Math.round(SAMPLE_RATE * 0.22);
const MIN_VOICE_SAMPLES = Math.round(SAMPLE_RATE * 0.02);
const MIN_PEAK = 0.004;
const TARGET_PEAK = 0.45;
const MAX_GAIN = 6;

/**
 * Prepares 16 kHz mono PCM samples for Moonshine by trimming long edge silence
 * (excessive leading silence causes early EOS on short words), gently lifting
 * quiet microphone signals, and adding asymmetric silence padding (100ms lead,
 * 220ms tail) so both start/end phonemes and punctuation settle cleanly.
 */
export function prepareSpeechAudio(samples) {
  if (!(samples instanceof Float32Array) || samples.length < MIN_VOICE_SAMPLES) {
    return null;
  }

  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  if (peak < MIN_PEAK) {
    return null;
  }

  let start = 0;
  while (start < samples.length && Math.abs(samples[start]) < SILENCE_THRESHOLD) start++;
  let end = samples.length;
  while (end > start && Math.abs(samples[end - 1]) < SILENCE_THRESHOLD) end--;

  if (end - start < MIN_VOICE_SAMPLES) {
    return null;
  }

  const sliceStart = Math.max(0, start - CONTEXT_SAMPLES);
  const sliceEnd = Math.min(samples.length, end + CONTEXT_SAMPLES);
  const voiceLen = sliceEnd - sliceStart;

  const gain = peak < 0.25 ? Math.min(MAX_GAIN, TARGET_PEAK / peak) : 1;
  const out = new Float32Array(LEAD_PAD_SAMPLES + voiceLen + TAIL_PAD_SAMPLES);
  for (let i = 0; i < voiceLen; i++) {
    const scaled = samples[sliceStart + i] * gain;
    out[LEAD_PAD_SAMPLES + i] = Math.max(-1, Math.min(1, scaled));
  }
  return out;
}
