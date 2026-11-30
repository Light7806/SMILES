import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.mjs';
import { validateFormula } from '../server/chemistry.mjs';

async function withServer(options, run) {
  const server = createApp(options).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(async text => {
    const response = await fetch(`${base}/api/interpret`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text})});
    return {status: response.status, data: await response.json()};
  }); } finally { await new Promise(resolve => server.close(resolve)); }
}

test('ordinary chemistry words never call Gemini', async () => {
  await withServer({apiKey: 'test-secret', fetchImpl: () => {throw new Error('Must not call model');}}, async post => {
    assert.deepEqual(await post('Sulphuric acid'), {status: 200, data: {kind: 'text', text: 'Sulphuric acid'}});
  });
});
test('app works without a key and reports limited mode', async () => {
  await withServer({}, async post => assert.equal((await post('Sulphuric acid as formula')).data.code, 'KEY_NOT_SET'));
});
test('valid model output passes through without automatic balancing', async () => {
  const result = {kind: 'formula', reactants: ['FeCl3', 'NaOH'], products: ['Fe(OH)3', 'NaCl'], arrow: 'forward'};
  await withServer({apiKey: 'test-secret', fetchImpl: async (_url, options) => {
    assert.equal(options.headers['x-goog-api-key'], 'test-secret');
    assert.ok(JSON.parse(options.body).generationConfig.responseSchema);
    return Response.json({candidates: [{content: {parts: [{text: JSON.stringify(result)}]}}]});
  }}, async post => assert.deepEqual((await post('iron trichloride plus caustic soda yields iron trihydroxide plus table salt as equation')).data, result));
});
test('invalid model formula cannot reach the canvas', async () => {
  await withServer({apiKey: 'test-secret', fetchImpl: async () => Response.json({candidates: [{content: {parts: [{text: JSON.stringify({kind: 'formula', reactants: ['Ca(OH]2'], products: [], arrow: 'forward'})}]}}]})}, async post => {
    const result = await post('the hydroxide of slaked lime as formula');
    assert.equal(result.status, 502);
    assert.ok(!JSON.stringify(result).includes('test-secret'));
  });
});
test('provider error bodies never expose keys', async () => {
  await withServer({apiKey: 'test-secret', fetchImpl: async () => new Response('test-secret provider details', {status: 403})}, async post => {
    const result = await post('dihydrogen monoxide molecule as formula');
    assert.equal(result.status, 502);
    assert.ok(!JSON.stringify(result).includes('test-secret'));
  });
});
test('formula checker accepts nested groups and rejects malformed/unsupported notation', () => {
  for (const value of ['H2SO4', 'Ca(OH)2', 'K4[Fe(CN)6]', 'Fe2(SO4)3', 'CuSO4·5H2O', 'K4[Fe(CN)6]·3H2O']) assert.equal(validateFormula(value), value);
  for (const value of ['Ca(OH]2', 'H0', 'Xx2', 'H2O!', '(OH', '()', '2H2O', 'CuSO4·0H2O', 'CuSO4·', 'SO4^2-']) assert.throws(() => validateFormula(value), value);
});
test('interpret sets zero thinking budget for speed and deduplicates simultaneous identical calls', async () => {
  let calls = 0;
  const result = {kind: 'formula', reactants: ['CuSO4'], products: [], arrow: 'forward'};
  await withServer({apiKey: 'test-secret', fetchImpl: async (_url, options) => {
    calls++;
    const body = JSON.parse(options.body);
    assert.equal(body.generationConfig.thinkingConfig.thinkingBudget, 0);
    await new Promise(r => setTimeout(r, 20));
    return Response.json({candidates: [{content: {parts: [{text: JSON.stringify(result)}]}}]});
  }}, async post => {
    const [a, b] = await Promise.all([post('copper blue salt as formula'), post('copper blue salt as formula')]);
    assert.deepEqual(a, {status: 200, data: result});
    assert.deepEqual(b, {status: 200, data: result});
    assert.equal(calls, 1);
  });
});
