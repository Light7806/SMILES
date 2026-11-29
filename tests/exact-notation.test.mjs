import test from 'node:test';
import assert from 'node:assert/strict';
import {readExactNotation} from '../server/exact-notation.mjs';
import {validateInterpretation} from '../server/chemistry.mjs';
test('leading coefficients survive validation twice and remain separate from subscripts', () => {
  const result = readExactNotation('2 H2 + O2 equals to 2 H2O as equation');
  assert.deepEqual(result.reactants, ['H2', 'O2']);
  assert.deepEqual(result.reactantCoeffs, [2, 1]);
  assert.deepEqual(result.productCoeffs, [2]);
  assert.deepEqual(validateInterpretation(result), result);
  const recovered = readExactNotation('2 H2 O2 equals to H2O as equation');
  assert.deepEqual(recovered.reactants, ['H2', 'O2']);
  assert.deepEqual(recovered.reactantCoeffs, [2, 1]);
  assert.deepEqual(recovered.productCoeffs, [1]);
  assert.match(recovered.assumption, /missing plus/);
  assert.equal(readExactNotation('2H2O2 gives H2O as equation').reactants[0], 'H2O2');
  assert.equal(readExactNotation('0H2 + O2 gives H2O as equation'), null);
});
test('explicit symbols and spoken numbers preserve counts', () => {
  assert.equal(readExactNotation('H2so4 as formula').reactants[0], 'H2SO4');
  assert.equal(readExactNotation('h2so4 as formula').reactants[0], 'H2SO4');
  assert.equal(readExactNotation('co as formula'), null);
  assert.deepEqual(readExactNotation('H two S O four as formula').reactants, ['H2SO4']);
  assert.deepEqual(readExactNotation('C twelve H twenty O four as formula').reactants, ['C12H20O4']);
});
test('nested groups and hydrate dictated explicitly survive intact', () => {
  const text = 'K four open square bracket Fe open parenthesis C N close parenthesis six close square bracket dot three H two O as formula';
  assert.equal(readExactNotation(text).reactants[0], 'K4[Fe(CN)6]·3H2O');
});
test('full equations preserve species and arrow without balancing', () => {
  assert.deepEqual(readExactNotation('FeCl3 plus NaOH gives Fe(OH)3 plus NaCl as equation'), {kind:'formula',reactants:['FeCl3','NaOH'],products:['Fe(OH)3','NaCl'],arrow:'forward'});
  assert.equal(readExactNotation('N2 + H2 reversible arrow NH3 as equation').arrow, 'reversible');
});
test('ordinary text, compound names, missing brackets and unknown words are not guessed', () => {
  for (const text of ['H2SO4', 'water as formula', 'Ca(OH2 as formula', 'H two banana O as formula']) assert.equal(readExactNotation(text), null);
});

test('equations accept spoken letters, names and mixed species', () => {
  const examples = [
    'F E C L three plus N A O H arrow F E open bracket O H close bracket three plus N A C L',
    'ferric chloride and sodium hydroxide giving ferric hydroxide plus sodium chloride',
    'FeCl3 plus sodium hydroxide gives ferric hydroxide plus NaCl'
  ];
  for (const example of examples) {
    const result = readExactNotation(example + ' as equation');
    assert.deepEqual(result.reactants, ['FeCl3','NaOH']);
    assert.deepEqual(result.products, ['Fe(OH)3','NaCl']);
  }
});
