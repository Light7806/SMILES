import test from 'node:test';
import assert from 'node:assert/strict';
import {readExactNotation} from '../server/exact-notation.mjs';
import {
  applySpanReplacements,
  extractMarkedSpans,
} from '../src/services/spanEngine.ts';
import {
  detectOperatorPreference,
  formatExpressionLatex,
  formatExpressionUnicode,
  formatFormulaUnicode,
  unicodeDocumentToLatex,
} from '../src/lib/chemFormat.ts';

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
