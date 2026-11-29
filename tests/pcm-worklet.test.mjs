import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('audio capture resamples to 16 kHz and flushes the final short chunk', () => {
  let Processor;
  const messages = [];
  class AudioWorkletProcessor {
    constructor() { this.port = {postMessage: value => messages.push(value)}; }
  }
  vm.runInNewContext(readFileSync(new URL('../public/pcm-worklet.js', import.meta.url), 'utf8'), {
    AudioWorkletProcessor, sampleRate: 48000,
    registerProcessor: (_name, implementation) => { Processor = implementation; },
  });
  const processor = new Processor();
  for (let i = 0; i < 40; i++) processor.process([[new Float32Array(128).fill(0.5)]]);
  processor.port.onmessage({data: 'flush'});
  assert.equal(messages[0].byteLength, 3200);
  assert.ok(messages[1].byteLength > 0 && messages[1].byteLength < 3200);
  assert.equal(messages[2], 'flushed');
  assert.equal(new DataView(messages[0]).getInt16(0, true), 16384);
  processor.process([[new Float32Array(128)]]);
  assert.equal(messages.length, 3);
});
