import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeechSession} from '../src/speech.mjs';

function setup(options = {}) {
  let recognition;
  const states = [], messages = [], completed = [], transcripts = [];
  class Recognition {
    constructor() { recognition = this; }
    start() {}
    stop() { this.stopped = true; }
    abort() { this.aborted = true; }
  }
  const session = createSpeechSession({Recognition, onState: v => states.push(v), onMessage: v => messages.push(v), onComplete: v => completed.push(v), onTranscript: v => transcripts.push(v), ...options});
  return {session, recognition, states, messages, completed, transcripts};
}
const result = (text, isFinal) => Object.assign([{transcript: text}], {isFinal});

test('phone utterance replaces retained hypotheses and completes once', () => {
  const s = setup({continuous: false});
  s.session.start();
  assert.equal(s.recognition.continuous, false);
  s.recognition.onresult({results: [result('potassium', false)]});
  s.recognition.onresult({results: [result('potassium', false), result('potassium permanganate', false)]});
  s.recognition.onresult({results: [result('potassium', false), result('potassium permanganate as a formula', true)]});
  assert.equal(s.transcripts.at(-1), 'potassium permanganate as a formula');
  s.recognition.onend();
  s.recognition.onend();
  assert.deepEqual(s.completed, ['potassium permanganate as a formula']);
});

test('phone preserves repetition actually present in a single transcript', () => {
  const s = setup({continuous: false});
  s.recognition.onresult({results: [result('very very good', true)]});
  s.recognition.onend();
  assert.deepEqual(s.completed, ['very very good']);
});

test('network error stays visible after end and submits no formula', () => {
  const s = setup();
  s.session.start();
  s.recognition.onstart();
  s.recognition.onerror({error: 'network'});
  s.recognition.onend();
  assert.match(s.messages.at(-1), /speech service.*network/);
  assert.equal(s.states.at(-1), 'idle');
  assert.deepEqual(s.completed, []);
});
test('continuous listening collects segments and submits once on stop/end', () => {
  const s = setup();
  s.session.start();
  s.recognition.onstart();
  assert.equal(s.recognition.continuous, true);
  s.recognition.onresult({results: [result('H two', true), result('S O', false)]});
  s.recognition.onresult({results: [result('H two', true), result('S O four as formula', true)]});
  assert.deepEqual(s.completed, []);
  assert.equal(s.states.at(-1), 'listening');
  s.session.stop();
  s.recognition.onend();
  s.recognition.onend();
  assert.deepEqual(s.completed, ['H two S O four as formula']);
});
test('ending without words gives a message, not invented input', () => {
  const s = setup();
  s.session.start();
  s.recognition.onend();
  assert.match(s.messages.at(-1), /without recognized words/);
  assert.deepEqual(s.completed, []);
});
test('cancel while starting stops again when the service starts', () => {
  const s = setup();
  s.session.start();
  s.session.stop();
  s.recognition.onstart();
  assert.equal(s.recognition.stopped, true);
  assert.equal(s.states.at(-1), 'stopping');
});
test('disposing detaches callbacks and releases recognition', () => {
  const s = setup();
  s.session.start();
  s.session.dispose();
  assert.equal(s.recognition.onresult, null);
  assert.equal(s.recognition.aborted, true);
});
test('stop completes promptly with interim text if browser onend stalls', async () => {
  const s = setup({stopTimeoutMs: 25});
  s.session.start();
  s.recognition.onstart();
  s.recognition.onresult({results: [result('zinc chloride as formula', false)]});
  s.session.stop();
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.deepEqual(s.completed, ['zinc chloride as formula']);
  assert.equal(s.states.at(-1), 'idle');
});
test('mobile permission hook fires before showing blocked error, and mobile error omits Windows settings', () => {
  const blocked = [];
  const s = setup({mobile: true, onPermissionBlocked: code => blocked.push(code)});
  s.session.start();
  s.recognition.onerror({error: 'not-allowed'});
  assert.deepEqual(blocked, ['not-allowed']);
  assert.equal(s.messages.length, 1);

  const directMobile = setup({mobile: true});
  directMobile.session.start();
  directMobile.recognition.onerror({error: 'not-allowed'});
  assert.doesNotMatch(directMobile.messages.at(-1), /Windows/);
  assert.match(directMobile.messages.at(-1), /address bar/);
});
