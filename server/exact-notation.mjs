import {COMPOUND_NAMES} from './compound-names.mjs';
import {conversionTrigger, validateInterpretation, validateFormula, normalizeFormulaCase, parseFormulaAtoms} from './chemistry.mjs';

const names = new Map();
const knownFormulas = new Map();

function normalizeLookupName(raw) {
  return raw
    .toLowerCase()
    .replace(/\bsulph/g, 'sulf')
    .replace(/\baluminum\b/g, 'aluminium')
    .replace(/\s+/g, ' ')
    .trim();
}

for (const [formula, description] of Object.entries(COMPOUND_NAMES)) {
  const lowerFormula = formula.toLowerCase();
  if ((/\d/.test(lowerFormula) || lowerFormula.length >= 3) && lowerFormula !== 'co' && lowerFormula !== 'no') {
    knownFormulas.set(lowerFormula, formula);
  }
  const parenMatch = /^([^(]+?)(?:\s*\(([^)]+)\))?$/.exec(description);
  const primaryPart = parenMatch?.[1] || description;
  const aliasPart = parenMatch?.[2] || '';
  for (const variant of [...primaryPart.split(' / '), ...aliasPart.split(' / ')]) {
    const key = normalizeLookupName(variant);
    if (key) names.set(key, formula);
  }
}
names.set('glucose', 'C6H12O6');
names.set('sucrose', 'C12H22O11');
names.set('copper sulfate', 'CuSO4');
for (const [name, formula] of Object.entries({sodium: 'Na', potassium: 'K', magnesium: 'Mg', calcium: 'Ca', aluminium: 'Al', chlorine: 'Cl2', oxygen: 'O2', nitrogen: 'N2', hydrogen: 'H2'})) {
  names.set(name, formula);
}
const hydrateCounts = ['mono','di','tri','tetra','penta','hexa','hepta','octa','nona','deca'];

// Systematic ionic nomenclature for unambiguous fixed-valence and explicitly
// oxidation-stated inorganic compounds (e.g. "sodium sulfide" -> Na2S, "zinc sulfide" -> ZnS).
// Unadorned multivalent metals ("iron chloride", "copper oxide") stay null so the LLM can clarify.
const CATIONS = new Map([
  ['hydrogen', {symbol: 'H', charge: 1, poly: false}],
  ['lithium', {symbol: 'Li', charge: 1, poly: false}],
  ['sodium', {symbol: 'Na', charge: 1, poly: false}],
  ['potassium', {symbol: 'K', charge: 1, poly: false}],
  ['rubidium', {symbol: 'Rb', charge: 1, poly: false}],
  ['cesium', {symbol: 'Cs', charge: 1, poly: false}],
  ['caesium', {symbol: 'Cs', charge: 1, poly: false}],
  ['silver', {symbol: 'Ag', charge: 1, poly: false}],
  ['ammonium', {symbol: 'NH4', charge: 1, poly: true}],
  ['cuprous', {symbol: 'Cu', charge: 1, poly: false}],
  ['copper(i)', {symbol: 'Cu', charge: 1, poly: false}],
  ['copper(1)', {symbol: 'Cu', charge: 1, poly: false}],
  ['beryllium', {symbol: 'Be', charge: 2, poly: false}],
  ['magnesium', {symbol: 'Mg', charge: 2, poly: false}],
  ['calcium', {symbol: 'Ca', charge: 2, poly: false}],
  ['strontium', {symbol: 'Sr', charge: 2, poly: false}],
  ['barium', {symbol: 'Ba', charge: 2, poly: false}],
  ['zinc', {symbol: 'Zn', charge: 2, poly: false}],
  ['cadmium', {symbol: 'Cd', charge: 2, poly: false}],
  ['cupric', {symbol: 'Cu', charge: 2, poly: false}],
  ['copper(ii)', {symbol: 'Cu', charge: 2, poly: false}],
  ['copper(2)', {symbol: 'Cu', charge: 2, poly: false}],
  ['ferrous', {symbol: 'Fe', charge: 2, poly: false}],
  ['iron(ii)', {symbol: 'Fe', charge: 2, poly: false}],
  ['iron(2)', {symbol: 'Fe', charge: 2, poly: false}],
  ['lead(ii)', {symbol: 'Pb', charge: 2, poly: false}],
  ['lead(2)', {symbol: 'Pb', charge: 2, poly: false}],
  ['stannous', {symbol: 'Sn', charge: 2, poly: false}],
  ['tin(ii)', {symbol: 'Sn', charge: 2, poly: false}],
  ['tin(2)', {symbol: 'Sn', charge: 2, poly: false}],
  ['nickel(ii)', {symbol: 'Ni', charge: 2, poly: false}],
  ['cobalt(ii)', {symbol: 'Co', charge: 2, poly: false}],
  ['manganese(ii)', {symbol: 'Mn', charge: 2, poly: false}],
  ['mercuric', {symbol: 'Hg', charge: 2, poly: false}],
  ['mercury(ii)', {symbol: 'Hg', charge: 2, poly: false}],
  ['aluminium', {symbol: 'Al', charge: 3, poly: false}],
  ['ferric', {symbol: 'Fe', charge: 3, poly: false}],
  ['iron(iii)', {symbol: 'Fe', charge: 3, poly: false}],
  ['iron(3)', {symbol: 'Fe', charge: 3, poly: false}],
  ['chromium(iii)', {symbol: 'Cr', charge: 3, poly: false}],
  ['bismuth(iii)', {symbol: 'Bi', charge: 3, poly: false}],
  ['stannic', {symbol: 'Sn', charge: 4, poly: false}],
  ['tin(iv)', {symbol: 'Sn', charge: 4, poly: false}],
  ['lead(iv)', {symbol: 'Pb', charge: 4, poly: false}],
]);

const ANIONS = new Map([
  ['fluoride', {symbol: 'F', charge: 1, poly: false}],
  ['chloride', {symbol: 'Cl', charge: 1, poly: false}],
  ['bromide', {symbol: 'Br', charge: 1, poly: false}],
  ['iodide', {symbol: 'I', charge: 1, poly: false}],
  ['hydride', {symbol: 'H', charge: 1, poly: false}],
  ['hydroxide', {symbol: 'OH', charge: 1, poly: true}],
  ['nitrate', {symbol: 'NO3', charge: 1, poly: true}],
  ['nitrite', {symbol: 'NO2', charge: 1, poly: true}],
  ['cyanide', {symbol: 'CN', charge: 1, poly: true}],
  ['chlorate', {symbol: 'ClO3', charge: 1, poly: true}],
  ['hypochlorite', {symbol: 'ClO', charge: 1, poly: true}],
  ['permanganate', {symbol: 'MnO4', charge: 1, poly: true}],
  ['bicarbonate', {symbol: 'HCO3', charge: 1, poly: true}],
  ['hydrogen carbonate', {symbol: 'HCO3', charge: 1, poly: true}],
  ['bisulfate', {symbol: 'HSO4', charge: 1, poly: true}],
  ['hydrogen sulfate', {symbol: 'HSO4', charge: 1, poly: true}],
  ['acetate', {symbol: 'CH3COO', charge: 1, poly: true}],
  ['ethanoate', {symbol: 'CH3COO', charge: 1, poly: true}],
  ['oxide', {symbol: 'O', charge: 2, poly: false}],
  ['sulfide', {symbol: 'S', charge: 2, poly: false}],
  ['sulfate', {symbol: 'SO4', charge: 2, poly: true}],
  ['sulfite', {symbol: 'SO3', charge: 2, poly: true}],
  ['carbonate', {symbol: 'CO3', charge: 2, poly: true}],
  ['chromate', {symbol: 'CrO4', charge: 2, poly: true}],
  ['dichromate', {symbol: 'Cr2O7', charge: 2, poly: true}],
  ['oxalate', {symbol: 'C2O4', charge: 2, poly: true}],
  ['thiosulfate', {symbol: 'S2O3', charge: 2, poly: true}],
  ['nitride', {symbol: 'N', charge: 3, poly: false}],
  ['phosphide', {symbol: 'P', charge: 3, poly: false}],
  ['phosphate', {symbol: 'PO4', charge: 3, poly: true}],
]);

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

export function resolveGroupDescription(text) {
  const match = /^(\w+) with (one|two|three|four|[1-4]) ([a-z ]+) groups?$/.exec(normalizeLookupName(text));
  if (!match) return null;
  const cation = CATIONS.get(match[1]);
  const anion = ANIONS.get(match[3]);
  const count = Number(match[2]) || ['one', 'two', 'three', 'four'].indexOf(match[2]) + 1;
  if (!cation || !anion?.poly || cation.charge !== count * anion.charge) return null;
  return cation.symbol + (count === 1 ? anion.symbol : `(${anion.symbol})${count}`);
}

export function resolveCompoundByName(rawName) {
  if (typeof rawName !== 'string') return null;
  const key = normalizeLookupName(rawName).replace(/\s*\(\s*(i{1,3}|iv|1|2|3|4)\s*\)/g, '($1)');
  if (!key) return null;
  const known = names.get(key);
  if (known) return known;
  const hydrate = /^(.+) ([a-z]+)hydrate$/.exec(key);
  if (hydrate) {
    const count = hydrateCounts.indexOf(hydrate[2]) + 1;
    const base = count && resolveCompoundByName(hydrate[1]);
    if (base && !base.includes('·')) return base + '·' + (count === 1 ? '' : count) + 'H2O';
  }
  const description = resolveGroupDescription(key);
  if (description) return description;

  const words = key.split(' ');
  if (words.length === 3 && /^(?:i{1,3}|iv|1|2|3|4|one|two|three|four)$/.test(words[1])) {
    const oxMap = {one: '1', two: '2', three: '3', four: '4'};
    const ox = oxMap[words[1]] || words[1];
    words.splice(0, 2, `${words[0]}(${ox})`);
  }
  if (words.length === 2 || words.length === 3) {
    const cation = CATIONS.get(words[0]);
    const anion = ANIONS.get(words.slice(1).join(' '));
    if (cation && anion) {
      if (cation.symbol === 'H' && !anion.poly && anion.symbol === 'O') return 'H2O';
      const factor = gcd(cation.charge, anion.charge);
      const cCount = anion.charge / factor;
      const aCount = cation.charge / factor;
      const cPart = cation.poly && cCount > 1 ? `(${cation.symbol})${cCount}` : `${cation.symbol}${cCount > 1 ? cCount : ''}`;
      const aPart = anion.poly && aCount > 1 ? `(${anion.symbol})${aCount}` : `${anion.symbol}${aCount > 1 ? aCount : ''}`;
      const formula = `${cPart}${aPart}`;
      try { return validateFormula(formula); } catch { return null; }
    }
  }
  return null;
}

const SUB_DIGITS = {'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'};
const SINGLE_LETTER_ELEMENTS = new Set('c h n o p s f i b k v y w u'.split(' '));

function normalizeSpeciesToken(part, allowCompoundNames) {
  const species = part.trim();
  if (!species || /^(?:⇌|→|<=>|<->|->|=|\+)$/.test(species)) return species;
  const match = /^(?:(\d+)\s+)?(.+)$/.exec(species);
  const coeff = match?.[1] || '';
  const raw = (match?.[2] || species).replace(/(?<=[A-Za-z0-9)\]])-(?=[A-Za-z0-9(\[])/g, ' ');
  if (allowCompoundNames) {
    const known = resolveCompoundByName(raw);
    if (known) return coeff + known;
  }
  const compact = raw.replace(/\s+/g, '');
  const hasAdjacentNumberedGroups = /\b[A-Z][a-z]?\d+\s+[A-Z][a-z]?\d+\b/.test(raw);
  const hasSpacedLetters = /\b[A-Za-z]\s+[A-Za-z]\b/.test(raw);
  const hasSpacedBrackets = /\([^)]*\s[^)]*\)/.test(raw);
  if (!hasAdjacentNumberedGroups && (hasSpacedLetters || hasSpacedBrackets || !/\s/.test(raw))) {
    const exactKnown = knownFormulas.get(compact.toLowerCase());
    if (exactKnown) return coeff + exactKnown;
  }
  let normalized = raw.replace(/\b([A-Za-z](?:\s+[A-Za-z](?=\s|$|\d))+)(\d*)\b/g, (_all, letters, digits) => {
    const joined = letters.replace(/\s+/g, '').toUpperCase();
    if (!digits) return normalizeFormulaCase(joined + '1').slice(0, -1);
    const exactJoined = knownFormulas.get((joined + digits).toLowerCase());
    return exactJoined || normalizeFormulaCase(joined + digits);
  });
  normalized = normalized.replace(/(?<=\d\s+)([a-z])(?=\s|$|\d)/g, ch =>
    SINGLE_LETTER_ELEMENTS.has(ch) ? ch.toUpperCase() : ch
  );
  return (coeff ? coeff + ' ' : '') + normalized;
}

// Blank out a restarted term while retaining offsets into the original dictation.
export function maskEquationRestarts(text) {
  if (!/\bi\s+mean\b/i.test(text)) return text;
  const connector = /(\b(?:plus|yields?|gives?|equals?(?:\s+to)?|arrow)\b|[+=→⇌])/ig;
  return text.split(connector).map((term, index) => {
    if (index % 2) return term;
    const restart = /^(\s*[^,;.!?]+?\s*,?\s*\bi\s+mean\b\s*,?\s*)(?=[a-z0-9])/i.exec(term);
    if (!restart) return term;
    const discarded = restart[1].split(/\bi\s+mean\b/i)[0].trim().replace(/,$/, '').trim();
    const name = normalizeLookupName(discarded);
    if (!resolveCompoundByName(name) && !CATIONS.has(name) && !ANIONS.has(name)) {
      try { validateFormula(discarded); } catch { return term; }
    }
    return ' '.repeat(restart[1].length) + term.slice(restart[1].length);
  }).join('');
}

function parseNotationInternal(text, allowFormulaCompoundNames = false) {
  if (!conversionTrigger.test(text)) return null;
  let body = text.replace(conversionTrigger, '').trim().replace(/[.!?]$/, '').trim();
  body = maskEquationRestarts(body);
  // "Yields to" can be a misheard coefficient. Accept that reading only
  // when the dictated reactants supply precisely the atoms in those products.
  if (/\b(?:yields?|gives?)\s+to\s+/i.test(body)) {
    const candidate = parseNotationInternal(body.replace(/\b(yields?|gives?)\s+to\s+/gi, '$1 2 ') + ' as equation', allowFormulaCompoundNames);
    if (!candidate?.products?.length) return null;
    const atoms = new Map();
    for (const [side, counts, sign] of [[candidate.reactants, candidate.reactantCoeffs, 1], [candidate.products, candidate.productCoeffs, -1]]) {
      side.forEach((formula, i) => {
        for (const [element, n] of Object.entries(parseFormulaAtoms(formula))) {
          atoms.set(element, (atoms.get(element) || 0) + sign * n * (counts?.[i] ?? 1));
        }
      });
    }
    return [...atoms.values()].every(n => n === 0) ? candidate : null;
  }
  body = body.replace(/[₀-₉]/g, ch => SUB_DIGITS[ch]);
  const numbers = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
  body = body.replace(/\b(?:open|left)\s+square\s+brackets?\b/gi, '[')
    .replace(/\b(?:close|closed|right)\s+square\s+brackets?\b/gi, ']')
    .replace(/\b(?:open|left)\s+(?:parenthesis|parentheses|round\s+brackets?)\b/gi, '(')
    .replace(/\b(?:close|closed|right)\s+(?:parenthesis|parentheses|round\s+brackets?)\b/gi, ')')
    .replace(/\b(?:reversible\s+arrow|equilibrium\s+arrow)\b/gi, '⇌')
    .replace(/\bequals?\s+too\b/gi, '→ 2 ')
    .replace(/\b(?:equals?\s+to|equals?|gives?|yields?|produces?|forward\s+arrow|arrow)\b/gi, '→')
    .replace(/\bplus\b/gi, '+').replace(/\bdot\b/gi, '·')
    .replace(new RegExp('\\b(' + numbers.join('|') + ')\\b', 'gi'), word => String(numbers.indexOf(word.toLowerCase())));
  // Recover common speech digit homophones ("H to O" -> "H 2 O", "S O for" -> "S O 4")
  // only inside short chemical letter/digit runs.
  body = body
    .replace(/(?<=\b(?:[A-Za-z]|\d+|[A-Z][a-z]?\d*)\s+)to(?=\s+(?:[A-Za-z]|\d|\(|\[)|$)/gi, '2')
    .replace(/(?<=\b(?:[A-Za-z]|\d+|[A-Z][a-z]?\d*)\s+)for(?=\s+(?:[A-Za-z]|\d|\)|\]|\+)|$)/gi, '4');
  // Work on individual species so names and symbols can be mixed in one equation.
  body = body.replace(/\b(?:giving|yielding|forms)\b/gi, '→')
    .replace(/\bopen\s+brackets?\b/gi, '(')
    .replace(/\bclose[ds]?\s+brackets?\b/gi, ')')
    .replace(/\s*,\s*/g, ' ');
  // In a spelled-out group, speech recognition can hear the letter N as "and".
  body = body.replace(/\(\s*c\s+and\s*\)/gi, '(CN)');
  body = body
    .replace(/\bparenthes(?:is|es)\s+o\s*h\s+(\d+)\b/gi, '(OH)$1')
    .replace(/\bparenthes(?:is|es)\s+o\s*h\s+twice\b/gi, '(OH)2')
    .replace(/\bparenthes(?:is|es)\s+o\s*h\s+thrice\b/gi, '(OH)3')
    .replace(/\bparenthes(?:is|es)\s+(n\s*o\s*3|s\s*o\s*4|c\s*o\s*3|p\s*o\s*4|c\s*n|n\s*h\s*4)\s*(\d+|twice|thrice)?\b/gi, (_m, grp, cnt) => {
      const cleanGrp = grp.replace(/\s+/g, '').toUpperCase();
      const mult = cnt === 'twice' ? '2' : cnt === 'thrice' ? '3' : (cnt || '');
      return `(${cleanGrp})${mult}`;
    })
    .replace(/\bo\s*h\s+twice\b/gi, '(OH)2')
    .replace(/\bo\s*h\s+thrice\b/gi, '(OH)3')
    .replace(/\)\s*twice\b/gi, ')2')
    .replace(/\)\s*thrice\b/gi, ')3');
  if (/[→⇌=]|->/.test(body)) {
    // Use a sodium-bearing product and a hydroxide product
    // as corroboration before repairing the recognizer's "and aoh" / "and a o h".
    const productText = body.split(/→|⇌|=|->/).at(-1);
    const compactProducts = productText.replace(/\s+/g, '').toLowerCase();
    const hasSodiumProduct =
      /(?:^|[+→⇌=(])(?:\d+)?na[a-z]/i.test(compactProducts) ||
      /\bsodium\b/i.test(productText);
    const hasHydroxideProduct =
      /(?:\(oh\)|parenthes(?:is|es)oh|hydroxide)/i.test(compactProducts) ||
      /\bo\s*h\s*(?:\)|\d|twice|thrice)\b/i.test(productText);
    if (hasSodiumProduct && hasHydroxideProduct) {
      body = body.replace(/(^|[+→⇌=]\s*)(?:\d+\s+)?and\s+a\s*o\s*h\b/gi, (full, prefix) =>
        full.replace(/and\s+a\s*o\s*h$/i, 'NaOH')
      );
    }
    body = body.replace(/\b(?:and|aur)\b|और/gi, '+');
    body = body.split(/(⇌|→|<=>|<->|->|=|\+)/).map(part => normalizeSpeciesToken(part, true)).join('');
  } else {
    body = body.replace(/\b(?:and|aur)\b(?=\s+a\s*o\s*h\b)/gi, (m) => m);
    body = body.split(/(\+)/).map(part => normalizeSpeciesToken(part, allowFormulaCompoundNames)).join('');
  }
  let assumption = '';
  if (/[→⇌]/.test(body)) {
    // Keep two spaced, explicitly numbered single-element groups separate.
    // This is disclosed as an interpretation, not proof of a reaction.
    body = body.replace(/\b([A-Z][a-z]?\d+)\s+(?=([A-Z][a-z]?\d+)\b)/g, (match, left, right) => {
      try { validateFormula(left); validateFormula(right); } catch { return match; }
      assumption = 'Read the separated formula groups as separate substances and inserted a missing plus. Check this interpretation.';
      return left + ' + ';
    });
  }
  // Do not guess case or merge two spelled capitals into a different element.
  // A missing separator between complete formula fragments needs interpretation.
  if (/[A-Za-z]\d+\s+[A-Za-z]/.test(body)) return null;
  body = body.replace(/\s+/g, '').replace(/<=>|<->/g, '⇌').replace(/->/g, '→');
  const sides = body.split(/[→⇌=]/);
  if (sides.length > 2 || !body) return null;
  const reactants = sides[0].split('+');
  const products = sides.length === 2 ? sides[1].split('+') : [];
  try {
    const parsed = validateInterpretation({kind: 'formula', reactants, products, arrow: body.includes('⇌') ? 'reversible' : 'forward', assumption});
    return parsed;
  }
  catch { return null; }
}

// Only explicit notation is handled here. Compound names and ambiguous speech
// still go to the language interpreter. Unknown words are never discarded.
export function readExactNotation(text) {
  return parseNotationInternal(text, false);
}

// Resolves both explicit symbol notation and well-defined named/ionic compounds locally.
export function resolveLocalChemistry(text) {
  return parseNotationInternal(text, false) || parseNotationInternal(text, true);
}
