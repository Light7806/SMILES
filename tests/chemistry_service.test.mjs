import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';

test('ChemPy bridge balances water', async () => {
  const child = spawn('python', ['chemistry_service.py'], {stdio: ['pipe', 'pipe', 'pipe']});
  const result = await new Promise((resolve, reject) => {
    let text = '';
    child.stdout.on('data', chunk => { text += chunk; if (text.includes('\n')) resolve(JSON.parse(text.trim())); });
    child.on('error', reject);
    child.stdin.write(JSON.stringify({reactants: ['H2', 'O2'], products: ['H2O']}) + '\n');
  });
  child.kill();
  assert.equal(result.ok, true);
  assert.deepEqual(result.reactants, {H2: 2, O2: 1});
  assert.deepEqual(result.products, {H2O: 2});
});
