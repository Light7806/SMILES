import test from 'node:test';
import assert from 'node:assert/strict';
import {readExactNotation, resolveLocalChemistry} from '../server/exact-notation.mjs';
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

test('spaced CuCl2 and "and a o h" recovery parse cleanly in formulas and equations', () => {
  const fromSpoken = readExactNotation(
    'C u c l2 plus 2 and a o h equals to c u open parenthesis o h close parenthesis 2 plus 2 n a c l as formula'
  );
  assert.deepEqual(fromSpoken.reactants, ['CuCl2', 'NaOH']);
  assert.deepEqual(fromSpoken.reactantCoeffs, [1, 2]);
  assert.deepEqual(fromSpoken.products, ['Cu(OH)2', 'NaCl']);
  assert.deepEqual(fromSpoken.productCoeffs, [1, 2]);

  const withSubscript = readExactNotation(
    'C u c l 2 plus 2 n a o h equal to Cu(OH)₂ + 2NaCl as equation'
  );
  assert.deepEqual(withSubscript.reactants, ['CuCl2', 'NaOH']);
  assert.deepEqual(withSubscript.reactantCoeffs, [1, 2]);
  assert.deepEqual(withSubscript.products, ['Cu(OH)2', 'NaCl']);
  assert.deepEqual(withSubscript.productCoeffs, [1, 2]);

  const hyphenated = readExactNotation(
    'B a c l 2 plus n a 2 so4 Arrow b-a-so4 plus 2 NaCl as formula'
  );
  assert.deepEqual(hyphenated.reactants, ['BaCl2', 'Na2SO4']);
  assert.deepEqual(hyphenated.products, ['BaSO4', 'NaCl']);
  assert.deepEqual(hyphenated.productCoeffs, [1, 2]);
  assert.equal(hyphenated.arrow, 'forward');
});

test('local chemistry resolver handles named salts, ionic formulas, lowercase, parentheses, and phonetic digits', () => {
  assert.deepEqual(resolveLocalChemistry('zinc chloride as formula').reactants, ['ZnCl2']);
  assert.deepEqual(resolveLocalChemistry('sodium sulfide as formula').reactants, ['Na2S']);
  assert.deepEqual(resolveLocalChemistry('zinc chloride plus sodium sulfide as formula').reactants, ['ZnCl2', 'Na2S']);
  const rxn = resolveLocalChemistry('zinc chloride and sodium sulfide equals zinc sulfide and sodium chloride as equation');
  assert.deepEqual(rxn.reactants, ['ZnCl2', 'Na2S']);
  assert.deepEqual(rxn.products, ['ZnS', 'NaCl']);

  assert.deepEqual(resolveLocalChemistry('iron three chloride as formula').reactants, ['FeCl3']);
  assert.equal(resolveLocalChemistry('iron chloride as formula'), null);
  assert.equal(readExactNotation('water as formula'), null);

  assert.deepEqual(readExactNotation('zncl2 as formula').reactants, ['ZnCl2']);
  assert.deepEqual(readExactNotation('n a 2 s as formula').reactants, ['Na2S']);
  assert.deepEqual(readExactNotation('Mg parenthesis O H 2 as formula').reactants, ['Mg(OH)2']);
  assert.deepEqual(readExactNotation('Al 2 parenthesis S O 4 3 as formula').reactants, ['Al2(SO4)3']);
  assert.deepEqual(readExactNotation('H to O as formula').reactants, ['H2O']);
  assert.deepEqual(readExactNotation('H 2 S O for as formula').reactants, ['H2SO4']);
  const leadingNaoh = readExactNotation('2 and a o h plus CuCl2 equals Cu(OH)2 plus 2 NaCl as equation');
  assert.deepEqual(leadingNaoh.reactants, ['NaOH', 'CuCl2']);
  assert.deepEqual(leadingNaoh.reactantCoeffs, [2, 1]);
});
