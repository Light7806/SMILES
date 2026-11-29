import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createQuotaFetch} from '../server/daily-quota.mjs';

test('daily allowances are separate, persistent, and reset at midnight India time', async () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'smiles-quota-'));
  try {
    let calls = 0;
    let date = new Date('2026-11-29T18:29:00Z');
    const settings = {file: path.join(directory, 'usage.json'), now: () => date, fetchImpl: async () => { calls++; return {}; }};
    const limited = createQuotaFetch(settings);
    await Promise.all(Array.from({length: 30}, () => limited('https://generativelanguage.googleapis.com/test')));
    await assert.rejects(createQuotaFetch(settings)('https://generativelanguage.googleapis.com/test'), {quotaStatus: 429});
    assert.equal(calls, 30);
    await limited('https://api.sarvam.ai/test');
    date = new Date('2026-11-29T18:30:00Z');
    await limited('https://generativelanguage.googleapis.com/test');
    assert.equal(calls, 32);
  } finally { rmSync(directory, {recursive: true, force: true}); }
});

test('missing storage blocks provider calls', async () => {
  const limited = createQuotaFetch({fetchImpl: () => assert.fail('Provider must not be called')});
  await assert.rejects(limited('https://api.sarvam.ai/test'), {quotaStatus: 503});
});
