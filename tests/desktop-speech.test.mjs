import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_RATE, prepareSpeechAudio } from '../desktop/speech-audio.mjs';

test('prepareSpeechAudio discards pure silence and near-zero background hiss', () => {
  assert.equal(prepareSpeechAudio(new Float32Array(SAMPLE_RATE)), null);
  const hiss = new Float32Array(SAMPLE_RATE);
  for (let i = 0; i < hiss.length; i++) hiss[i] = 0.002 * Math.sin(i);
  assert.equal(prepareSpeechAudio(hiss), null);
});

test('prepareSpeechAudio trims edge silence, lifts quiet short utterances, and pads lead/tail cleanly', () => {
  const raw = new Float32Array(SAMPLE_RATE * 2);
  // Short 150ms quiet word at offset 0.8s with peak 0.04
  const start = Math.round(SAMPLE_RATE * 0.8);
  const len = Math.round(SAMPLE_RATE * 0.15);
  for (let i = 0; i < len; i++) {
    raw[start + i] = 0.04 * Math.sin(i * 0.15);
  }
  const out = prepareSpeechAudio(raw);
  assert.ok(out instanceof Float32Array);
  const leadPad = Math.round(SAMPLE_RATE * 0.1);
  const tailPad = Math.round(SAMPLE_RATE * 0.22);
  const context = Math.round(SAMPLE_RATE * 0.08);
  assert.ok(out.length > leadPad + tailPad + len);
  assert.ok(out.length <= leadPad + tailPad + len + context * 2 + 16);
  for (let i = 0; i < leadPad; i++) assert.equal(out[i], 0);
  for (let i = out.length - tailPad; i < out.length; i++) assert.equal(out[i], 0);
  let outPeak = 0;
  for (let i = 0; i < out.length; i++) outPeak = Math.max(outPeak, Math.abs(out[i]));
  assert.ok(outPeak > 0.2 && outPeak <= 1);
});
