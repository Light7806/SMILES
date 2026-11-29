import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDictationSavings,
  countSpokenWords,
  formatSecondsCompact,
  STANDARD_TYPING_WPM,
} from '../src/lib/dictationStats.ts';

test('measures speaking WPM and time saved for a fast paragraph dictation', () => {
  const transcript = Array.from({ length: 90 }, (_, i) => `word${i + 1}`).join(' ');
  const words = countSpokenWords(transcript);
  assert.equal(words, 90);

  // 90 words: ~2m (120s) to type at 45 WPM vs 25s dictated -> 1m 35s saved
  const metrics = computeDictationSavings(words, 25);
  assert.equal(metrics.baselineTypingWpm, STANDARD_TYPING_WPM);
  assert.equal(metrics.speakingWpm, 216);
  assert.equal(metrics.estimatedTypingSeconds, 120);
  assert.equal(metrics.timeSavedSeconds, 95);
  assert.equal(formatSecondsCompact(metrics.timeSavedSeconds), '1m 35s');
});

test('averages speaking speed across slow and fast dictations automatically', () => {
  // Session 1: 45 words in 60s (45 WPM) + Session 2: 100 words in 60s (100 WPM)
  const metrics = computeDictationSavings(45 + 100, 60 + 60);
  assert.equal(metrics.speakingWpm, 73);
  assert.equal(metrics.timeSavedSeconds, 73);
  assert.equal(formatSecondsCompact(metrics.timeSavedSeconds), '1m 13s');
});

test('handles 45 words in 6 seconds, slow speech clamping, and empty input cleanly', () => {
  const quick = computeDictationSavings(45, 6);
  assert.equal(quick.estimatedTypingSeconds, 60);
  assert.equal(quick.timeSavedSeconds, 54);
  assert.equal(formatSecondsCompact(quick.timeSavedSeconds), '54s');

  assert.equal(countSpokenWords('   '), 0);
  const empty = computeDictationSavings(0, 0);
  assert.equal(empty.speakingWpm, 0);
  assert.equal(empty.timeSavedSeconds, 0);

  const slow = computeDictationSavings(5, 15);
  assert.equal(slow.speakingWpm, 20);
  assert.equal(slow.timeSavedSeconds, 0);
});
