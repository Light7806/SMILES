import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewReactionAtoms } from '../server/chemistry.mjs';
import {readExactNotation, resolveLocalChemistry} from '../server/exact-notation.mjs';
import {
  applySpanReplacements,
  extractMarkedSpans,
  getTrailingEquationContinuation,
} from '../src/services/spanEngine.ts';
import {
  detectOperatorPreference,
  formatExpressionLatex,
  formatExpressionUnicode,
  formatFormulaUnicode,
  unicodeDocumentToLatex,
} from '../src/lib/chemFormat.ts';

test('spoken correction replaces just the restarted term in an equation', () => {
  const phrase = 'Calcium carbonate yields Calcium oxide plus calcium I mean carbon dioxide as an equation';
  const [span] = extractMarkedSpans('My notes. ' + phrase);
  assert.equal(span.original, phrase);
  const result = resolveLocalChemistry(span.queryText);
  assert.deepEqual(result.reactants, ['CaCO3']);
  assert.deepEqual(result.products, ['CaO', 'CO2']);
  assert.deepEqual(extractMarkedSpans('Calcium, I mean carbon dioxide.'), []);
});

test('reported playground transcripts convert locally and preserve the first mention of a salt', () => {
  for (const [text, expected] of [
    ['2 sodium plus chlorine yields to sodium chloride as an equation', '2Na + Cl₂ → 2NaCl'],
    ['Magnesium carbonate yields magnesium oxide plus calcium I mean carbon dioxide as an equation', 'MgCO₃ → MgO + CO₂'],
    ...['. ', ' '].map(gap => [
      'We studied copper sulfate' + gap + 'Copper sulfate pentahydrate as a formula was the example.',
      'We studied copper sulfate' + gap + 'CuSO₄·5H₂O was the example.',
    ]),
  ]) {
    const [span] = extractMarkedSpans(text);
    const parsed = resolveLocalChemistry(span.queryText);
    assert.ok(parsed, span.queryText);
    const replacement = formatExpressionUnicode({...parsed, kind: parsed.products.length ? 'equation' : 'formula',
      operator: detectOperatorPreference(span.queryText, parsed.arrow)});
    assert.equal(applySpanReplacements(text, [{...span, replacement}]), expected);
  }
});

test('magnesium dictation preserves the product coefficient and flags a mismatched reading', () => {
  const [span] = extractMarkedSpans('Two M G plus O two equals two M G O as an equation');
  const result = resolveLocalChemistry(span.queryText);
  assert.equal(formatExpressionUnicode({...result, kind: 'equation', operator: 'equals'}), '2Mg + O₂ = 2MgO');
  assert.equal(reviewReactionAtoms(result.reactants, result.products, result.reactantCoeffs, result.productCoeffs).message, undefined);
  assert.match(reviewReactionAtoms(['Mg','O'], ['MgO'], [2,4], [1]).message, /counts differ/);
});

test('spoken group descriptions, coefficients and nested letters survive paragraph conversion', () => {
  for (const [speech, expected] of [
    ['Calcium with two hydroxide groups, as a formula', 'Ca(OH)₂'],
    ['aluminium with 3 nitrate groups as formula', 'Al(NO₃)₃'],
    ['Two H two plus O two equals two H two O as formula', '2H₂ + O₂ = 2H₂O'],
    ['Two H two plus O two equals too H two O as formula', '2H₂ + O₂ = 2H₂O'],
    ['K four, open square bracket, F E, open parenthesis, C and, close parenthesis six, close square bracket, dot three H two O, as a formula', 'K₄[Fe(CN)₆]·3H₂O'],
  ]) {
    const prefix = 'Today I studied ';
    const [span] = extractMarkedSpans(prefix + speech);
    assert.equal(span.start, prefix.length, speech);
    const parsed = resolveLocalChemistry(span.queryText);
    assert.ok(parsed, speech);
    assert.equal(formatExpressionUnicode({ ...parsed, kind: parsed.products.length ? 'equation' : 'formula',
      operator: detectOperatorPreference(span.queryText, parsed.arrow) }), expected);
  }
});

test('as formula preserves the full spoken equals equation after an unmarked sentence', () => {
  const prefix = 'An earlier attempt. ';
  const phrase = 'Mgcl2 plus 2 and aoh equals to mg parenthesis oh 2 plus 2 NaCl as formula';
  const [span] = extractMarkedSpans(prefix + phrase);
  assert.equal(span.original, phrase);
  const result = readExactNotation(span.queryText);
  const notation = formatExpressionUnicode({...result, kind: 'equation', operator: detectOperatorPreference(span.queryText, result.arrow)});
  assert.equal(notation, 'MgCl₂ + 2NaOH = Mg(OH)₂ + 2NaCl');
  assert.equal(applySpanReplacements(prefix + phrase, [{...span, replacement: notation}]), prefix + notation);
});

test('extractMarkedSpans isolates inline marked phrases without rewriting surrounding prose', () => {
  const input =
    'Today I learnt about sulfuric acid and sulfuric acid as a formula. Glucose as a formula is also important.';
  const spans = extractMarkedSpans(input);
  assert.equal(spans.length, 2);
  assert.equal(spans[0].original, 'sulfuric acid as a formula');
  assert.equal(spans[0].queryText, 'sulfuric acid as a formula');
  assert.equal(spans[1].original, 'Glucose as a formula');

  const out = applySpanReplacements(input, [
    { start: spans[0].start, end: spans[0].end, original: spans[0].original, replacement: 'H₂SO₄' },
    { start: spans[1].start, end: spans[1].end, original: spans[1].original, replacement: 'C₆H₁₂O₆' },
  ]);
  assert.equal(
    out,
    'Today I learnt about sulfuric acid and H₂SO₄. C₆H₁₂O₆ is also important.'
  );
});

test('standalone example prompts strip sentence-end period cleanly while mixed prose keeps punctuation', () => {
  const glucoseSpans = extractMarkedSpans('Glucose as a formula.');
  assert.equal(glucoseSpans.length, 1);
  assert.equal(glucoseSpans[0].original, 'Glucose as a formula.');
  assert.equal(glucoseSpans[0].queryText, 'Glucose as a formula');

  const commaStandalone = extractMarkedSpans('Water as a formula,');
  assert.equal(commaStandalone.length, 1);
  assert.equal(commaStandalone[0].original, 'Water as a formula,');
  assert.equal(commaStandalone[0].queryText, 'Water as a formula');

  const mixedSpans = extractMarkedSpans(
    'Today I learnt about sulfuric acid and sulfuric acid as a formula.'
  );
  assert.equal(mixedSpans.length, 1);
  assert.equal(mixedSpans[0].original, 'sulfuric acid as a formula');
});

test('formatters produce accurate Unicode and LaTeX for hydrates, coefficients, and equals equations', () => {
  assert.equal(formatFormulaUnicode('Al2(SO4)3'), 'Al₂(SO₄)₃');
  assert.equal(formatFormulaUnicode('CuSO4·5H2O'), 'CuSO₄·5H₂O');
  assert.equal(formatFormulaUnicode('H2O', 2), '2H₂O');

  const operator = detectOperatorPreference(
    'Calcium oxide plus water equals calcium hydroxide as an equation',
    'forward'
  );
  assert.equal(operator, 'equals');

  const eqUnicode = formatExpressionUnicode({
    kind: 'equation',
    reactants: ['CaO', 'H2O'],
    products: ['Ca(OH)2'],
    operator,
  });
  assert.equal(eqUnicode, 'CaO + H₂O = Ca(OH)₂');

  const eqLatex = formatExpressionLatex({
    kind: 'equation',
    reactants: ['CaO', 'H2O'],
    products: ['Ca(OH)2'],
    operator,
  });
  assert.equal(eqLatex, '\\mathrm{CaO} + \\mathrm{H_{2}O} = \\mathrm{Ca(OH)_{2}}');

  const mixedLatex = unicodeDocumentToLatex(
    'Today I learnt about sulfuric acid and H₂SO₄.',
    [
      {
        id: '1',
        original: 'sulfuric acid as a formula',
        unicode: 'H₂SO₄',
        latex: '\\mathrm{H_{2}SO_{4}}',
        expression: {
          kind: 'formula',
          reactants: ['H2SO4'],
          products: [],
          operator: 'none',
        },
      },
    ]
  );
  assert.equal(
    mixedLatex,
    'Today I learnt about sulfuric acid and $\\mathrm{H_{2}SO_{4}}$.'
  );
});

test('unmarked prose produces zero marked spans', () => {
  assert.deepEqual(extractMarkedSpans('Today I learnt about sulfuric acid.'), []);
});

test('both formula commands convert only the marked expression in a paragraph', () => {
  for (const command of ['as formula', 'as a formula']) {
    const input = `We learned about H2SO4 and H2SO4 ${command} today.`;
    const spans = extractMarkedSpans(input);
    assert.equal(spans.length, 1);
    const [span] = spans;
    assert.equal(span.requestedKind, 'formula');
    const parsed = readExactNotation(span.queryText);
    assert.deepEqual(parsed.reactants, ['H2SO4']);
    const replacement = formatFormulaUnicode(parsed.reactants[0]);
    assert.equal(applySpanReplacements(input, [{...span, replacement}]), 'We learned about H2SO4 and H₂SO₄ today.');
  }
});

test('equal to, equation commas, and multi-turn trailing equations preserve the full left-hand side', () => {
  for (const input of [
    'C u c l2 plus 2 and a o h equal to c u open parenthesis o h close parenthesis 2 plus 2 n a c l as formula',
    'C u c l2 plus 2 and a o h equals to, Cu(OH)2 plus 2 NaCl as formula',
  ]) {
    const spans = extractMarkedSpans(input);
    assert.equal(spans.length, 1);
    assert.equal(spans[0].original, input);
    const parsed = readExactNotation(spans[0].queryText);
    const operator = detectOperatorPreference(spans[0].queryText, parsed.arrow);
    const unicode = formatExpressionUnicode({ ...parsed, kind: 'equation', operator });
    assert.equal(unicode, 'CuCl₂ + 2NaOH = Cu(OH)₂ + 2NaCl');
  }

  const continued = getTrailingEquationContinuation(
    'Notes on copper. C u c l2 plus 2 and a o h equals to',
    'Cu(OH)2 plus 2 NaCl as formula'
  );
  assert.ok(continued);
  assert.equal(continued.replaceFrom, 17);
  assert.equal(
    continued.combinedInput,
    'C u c l2 plus 2 and a o h equals to Cu(OH)2 plus 2 NaCl as formula'
  );
});

test('element symbols and speech digit homophones are not truncated as prose stopwords', () => {
  for (const [phrase, expectedFormula] of [
    ['K I as a formula', 'KI'],
    ['I two as a formula', 'I2'],
    ['Be Cl 2 as a formula', 'BeCl2'],
    ['H to O as a formula', 'H2O'],
    ['H 2 S O for as a formula', 'H2SO4'],
    ['H 2 so 4 as a formula', 'H2SO4'],
  ]) {
    const spans = extractMarkedSpans(phrase);
    assert.equal(spans.length, 1, `Expected 1 span for "${phrase}"`);
    assert.equal(spans[0].original, phrase);
    const parsed = resolveLocalChemistry(spans[0].queryText);
    assert.ok(parsed, `Expected local parse for "${phrase}"`);
    assert.equal(formatFormulaUnicode(parsed.reactants[0]), expectedFormula.replace(/\d/g, d => ({'2':'₂','4':'₄'}[d] || d)));
  }

  const eq = 'zinc chloride and sodium sulfide equals zinc sulfide and sodium chloride as equation';
  const [eqSpan] = extractMarkedSpans(eq);
  assert.equal(eqSpan.original, eq);
  const parsedEq = resolveLocalChemistry(eqSpan.queryText);
  const formattedEq = formatExpressionUnicode({
    ...parsedEq,
    kind: 'equation',
    operator: detectOperatorPreference(eqSpan.queryText, parsedEq.arrow),
  });
  assert.equal(formattedEq, 'ZnCl₂ + Na₂S = ZnS + NaCl');
});
