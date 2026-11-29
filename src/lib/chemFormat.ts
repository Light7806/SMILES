import { formulaLatex } from '../../server/chemistry.mjs';
import type {
  AppliedExpression,
  ReactionOperator,
  StructuredExpression,
} from '../types/smiles.ts';

const SUBSCRIPT_DIGITS: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

const REVERSE_SUBSCRIPT_DIGITS: Record<string, string> = Object.fromEntries(
  Object.entries(SUBSCRIPT_DIGITS).map(([digit, sub]) => [sub, digit])
);

export function toSubscriptDigits(value: string): string {
  return value.replace(/\d/g, (digit) => SUBSCRIPT_DIGITS[digit] ?? digit);
}

/**
 * Formats an ASCII chemical formula (e.g. "Al2(SO4)3", "CuSO4·5H2O") into
 * clean typographic Unicode while keeping leading coefficients and hydrate
 * multipliers at baseline.
 */
export function formatFormulaUnicode(formula: string, coefficient = 1): string {
  const formattedBody = formula
    .split('·')
    .map((part, index) => {
      if (index === 0) {
        return toSubscriptDigits(part);
      }
      const match = part.match(/^(\d+)(.*)$/);
      if (!match) {
        return toSubscriptDigits(part);
      }
      return match[1] + toSubscriptDigits(match[2]);
    })
    .join('·');

  return `${coefficient > 1 ? String(coefficient) : ''}${formattedBody}`;
}

/**
 * Preserves explicit "equals" operators in dictated equations while respecting
 * reversible arrows returned by the interpreter.
 */
export function detectOperatorPreference(
  spanText: string,
  serverArrow: 'forward' | 'reversible'
): ReactionOperator {
  if (serverArrow === 'reversible') {
    return 'reversible';
  }
  const hasExplicitEquals =
    /\bequals?(?:\s+to)?\b|=/i.test(spanText) &&
    !/\b(?:gives|give|yields|yield|produces|produce|forms|form|arrow)\b|->|→|⇌/i.test(
      spanText
    );
  return hasExplicitEquals ? 'equals' : 'forward';
}

export function formatExpressionUnicode(expr: StructuredExpression): string {
  const lhs = expr.reactants
    .map((formula, idx) =>
      formatFormulaUnicode(formula, expr.reactantCoeffs?.[idx] ?? 1)
    )
    .join(' + ');

  if (expr.products.length === 0) {
    return lhs;
  }

  const rhs = expr.products
    .map((formula, idx) =>
      formatFormulaUnicode(formula, expr.productCoeffs?.[idx] ?? 1)
    )
    .join(' + ');

  const operatorGlyph =
    expr.operator === 'equals'
      ? ' = '
      : expr.operator === 'reversible'
        ? ' ⇌ '
        : ' → ';

  return `${lhs}${operatorGlyph}${rhs}`;
}

export function formatExpressionLatex(expr: StructuredExpression): string {
  const lhs = expr.reactants
    .map((formula, idx) => {
      const c = expr.reactantCoeffs?.[idx] ?? 1;
      return `${c > 1 ? c : ''}${formulaLatex(formula)}`;
    })
    .join(' + ');

  if (expr.products.length === 0) {
    return lhs;
  }

  const rhs = expr.products
    .map((formula, idx) => {
      const c = expr.productCoeffs?.[idx] ?? 1;
      return `${c > 1 ? c : ''}${formulaLatex(formula)}`;
    })
    .join(' + ');

  const operatorTex =
    expr.operator === 'equals'
      ? ' = '
      : expr.operator === 'reversible'
        ? ' \\rightleftharpoons '
        : ' \\rightarrow ';

  return `${lhs}${operatorTex}${rhs}`;
}

/**
 * Converts a plain document (potentially containing inline Unicode formulas
 * and prose) into clean LaTeX for Copy LaTeX.
 */
export function unicodeDocumentToLatex(
  documentText: string,
  expressions: AppliedExpression[]
): string {
  const trimmed = documentText.trim();
  if (!trimmed) return '';

  // If the whole document matches a single converted expression, return raw equation/formula LaTeX.
  const exactMatch = expressions.find((item) => item.unicode === trimmed);
  if (exactMatch) {
    return exactMatch.latex;
  }

  // Replace known converted Unicode snippets inline with $...$.
  let out = documentText;
  const sorted = [...expressions].sort(
    (a, b) => b.unicode.length - a.unicode.length
  );
  const placeholders = new Map<string, string>();
  let counter = 0;

  for (const item of sorted) {
    if (!item.unicode || !out.includes(item.unicode)) continue;
    const token = `__SMILES_TEX_${counter++}__`;
    placeholders.set(token, `$${item.latex}$`);
    out = out.split(item.unicode).join(token);
  }

  // Fallback for any manually edited Unicode subscript formulas left in prose.
  out = out.replace(
    /\b([A-Z][A-Za-z0-9()[\]·₀₁₂₃₄₅₆₇₈₉]*[₀₁₂₃₄₅₆₇₈₉][A-Za-z0-9()[\]·₀₁₂₃₄₅₆₇₈₉]*)/g,
    (match) => {
      const ascii = match.replace(/[₀-₉]/g, (ch) => REVERSE_SUBSCRIPT_DIGITS[ch] ?? ch);
      try {
        return `$${formulaLatex(ascii)}$`;
      } catch {
        return match;
      }
    }
  );

  for (const [token, tex] of placeholders.entries()) {
    out = out.split(token).join(tex);
  }

  return out;
}
