const elements = new Set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' '));

// First milestone: neutral formulas with nested groups. Reject unsupported syntax
// instead of silently stripping it before the legacy renderer/solver sees it.
export function validateFormula(formula) {
  if (typeof formula !== 'string' || !formula.length || formula.length > 160) throw new Error('Invalid formula.');
  if (formula.includes('·')) {
    const [base, ...hydrates] = formula.split('·');
    validateFormula(base);
    for (const hydrate of hydrates) {
      const match = hydrate.match(/^([1-9]\d*)?([A-Z].*)$/);
      if (!match || Number(match[1] || 1) > 10000) throw new Error('Invalid hydrate multiplier.');
      validateFormula(match[2]);
    }
    return formula;
  }
  let i = 0;
  function count() {
    const match = formula.slice(i).match(/^\d+/);
    if (!match) return;
    const n = Number(match[0]);
    if (match[0][0] === '0' || !Number.isSafeInteger(n) || n > 10000) throw new Error('Invalid atom count.');
    i += match[0].length;
  }
  function group(close) {
    let terms = 0;
    while (i < formula.length && formula[i] !== close) {
      const ch = formula[i];
      if (ch === '(' || ch === '[') {
        i++;
        group(ch === '(' ? ')' : ']');
      } else {
        const match = formula.slice(i).match(/^[A-Z][a-z]?/);
        if (!match || !elements.has(match[0])) throw new Error('Unknown element or unsupported formula notation.');
        i += match[0].length;
      }
      count();
      terms++;
    }
    if (!terms) throw new Error('Empty formula group.');
    if (close) {
      if (formula[i] !== close) throw new Error('A bracket is missing or mismatched.');
      i++;
    }
  }
  group(undefined);
  return formula;
}

export const conversionTrigger = /\bas\s+(?:a\s+|an\s+)?(?:formula|equation)\b/i;

// Recover case only when element segmentation has exactly one interpretation.
// 'so' -> S O; 'co' remains ambiguous (Co versus C O).
export function normalizeFormulaCase(formula) {
  try { validateFormula(formula); return formula; } catch { /* attempt case recovery */ }
  if (typeof formula !== 'string') return formula;
  // Plain names such as "water" must never become an element sequence.
  if (!/\d/.test(formula) || /[a-z]{4,}/.test(formula)) return formula;
  const normalized = formula.replace(/[A-Za-z]+/g, run => {
    const memo = new Map();
    function split(index) {
      if (index === run.length) return [''];
      if (memo.has(index)) return memo.get(index);
      const results = [];
      for (const length of [1, 2]) {
        if (index + length > run.length) continue;
        const raw = run.slice(index, index + length);
        const symbol = raw[0].toUpperCase() + raw.slice(1).toLowerCase();
        if (elements.has(symbol)) for (const tail of split(index + length)) {
          results.push(symbol + tail);
          if (results.length > 1) break;
        }
        if (results.length > 1) break;
      }
      memo.set(index, results);
      return results;
    }
    const candidates = split(0);
    return candidates.length === 1 ? candidates[0] : run;
  });
  return normalized;
}

export function formulaLatex(formula) {
  return formula.split('·').map((part, index) => {
    const match = index ? part.match(/^(\d+)(.*)$/) : null;
    const body = match ? match[2] : part;
    return (match ? match[1] : '') + '\\mathrm{' + body.replace(/(\d+)/g, '_{$1}') + '}';
  }).join(' \\cdot ');
}

export function validateInterpretation(value) {
  if (!value || !['formula', 'clarification'].includes(value.kind)) throw new Error('Invalid model response.');
  if (value.kind === 'clarification') {
    if (typeof value.question !== 'string' || !value.question.trim() || value.question.length > 500) throw new Error('Invalid clarification.');
    return {kind: 'clarification', question: value.question};
  }
  if (!Array.isArray(value.reactants) || !value.reactants.length || value.reactants.length > 20 || !Array.isArray(value.products) || value.products.length > 20) throw new Error('Invalid formula list.');
  function side(items, supplied) {
    const coefficients = [];
    if (supplied !== undefined && (!Array.isArray(supplied) || supplied.length !== items.length)) throw new Error('Invalid coefficients.');
    const formulas = items.map((item, index) => {
      if (typeof item !== 'string') throw new Error('Invalid species.');
      const match = item.trim().match(/^(\d+)\s*(.*)$/);
      const count = match ? Number(match[1]) : supplied?.[index] ?? 1;
      if (!Number.isSafeInteger(count) || count < 1 || count > 10000 || (match && match[1].startsWith('0'))) throw new Error('Invalid coefficient.');
      if (match && supplied && supplied[index] !== count) throw new Error('Conflicting coefficients.');
      coefficients.push(count);
      return normalizeFormulaCase(match ? match[2] : item);
    });
    return {formulas, coefficients};
  }
  const left = side(value.reactants, value.reactantCoeffs);
  const right = side(value.products, value.productCoeffs);
  const reactants = left.formulas;
  const products = right.formulas;
  reactants.forEach(validateFormula);
  products.forEach(validateFormula);
  if (!['forward', 'reversible'].includes(value.arrow)) throw new Error('Invalid reaction arrow.');
  return {kind: 'formula', reactants, products, arrow: value.arrow,
    ...(left.coefficients.some(n => n !== 1) || right.coefficients.some(n => n !== 1) ? {reactantCoeffs: left.coefficients, productCoeffs: right.coefficients} : {}),
    ...(typeof value.assumption === 'string' && value.assumption.trim() ? {assumption: value.assumption.slice(0, 500)} : {})};
}
