import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {validateFormula, formulaLatex, parseFormulaAtoms, reviewReactionAtoms} from '../server/chemistry.mjs';
const source = readFileSync(new URL('../smiles_voice_first_stem_notation_canvas.tsx', import.meta.url), 'utf8');
const start = source.indexOf('function parseCompoundAtoms(');
const end = source.indexOf('function gcd(', start);
const parse = vm.runInNewContext(source.slice(start, end) + '; parseCompoundAtoms');
test('trihydrate preserves all groups and counts all three waters', () => {
  const formula = 'K4[Fe(CN)6]·3H2O';
  assert.equal(validateFormula(formula), formula);
  assert.deepEqual(JSON.parse(JSON.stringify(parse(formula))), {K: 4, Fe: 1, C: 6, N: 6, H: 6, O: 3});
  assert.equal(formulaLatex(formula), '\\mathrm{K_{4}[Fe(CN)_{6}]} \\cdot 3\\mathrm{H_{2}O}');
});
test('hydrate checker rejects missing and zero counts', () => {
  for (const formula of ['K4[Fe(CN)6]·', 'CuSO4·0H2O', 'CuSO4··5H2O']) assert.throws(() => validateFormula(formula));
  assert.deepEqual(JSON.parse(JSON.stringify(parse('CuSO4·5H2O'))), {Cu: 1, S: 1, O: 9, H: 10});
});
test('in-memory formula atom review validates nested hydrates and mismatches instantly', () => {
  assert.deepEqual(parseFormulaAtoms('K4[Fe(CN)6]·3H2O'), {K: 4, Fe: 1, C: 6, N: 6, H: 6, O: 3});
  assert.deepEqual(parseFormulaAtoms('CuSO4·5H2O'), {Cu: 1, S: 1, O: 9, H: 10});
  const okReport = reviewReactionAtoms(['CuCl2', 'NaOH'], ['Cu(OH)2', 'NaCl']);
  assert.equal(okReport.ok, true);
  assert.equal(okReport.message, undefined);
  const mismatch = reviewReactionAtoms(['FeCl3', 'NaOH'], ['Al(OH)3', 'NaCl']);
  assert.match(mismatch.message, /Fe appears only on the left/);
  assert.deepEqual(mismatch.suggestion, {index: 0, from: 'Al(OH)3', to: 'Fe(OH)3'});
});
