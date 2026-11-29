import {COMPOUND_NAMES} from './compound-names.mjs';
const names = new Map();
for (const [formula, description] of Object.entries(COMPOUND_NAMES)) {
  const [name, alias] = description.split(' (');
  names.set(name.toLowerCase(), formula);
  if (alias) names.set(alias.slice(0,-1).toLowerCase(), formula);
}
import {conversionTrigger, validateInterpretation, validateFormula, normalizeFormulaCase} from './chemistry.mjs';

// Only explicit notation is handled here. Compound names and ambiguous speech
// still go to the language interpreter. Unknown words are never discarded.
export function readExactNotation(text) {
  if (!conversionTrigger.test(text)) return null;
  let body = text.replace(conversionTrigger, '').trim().replace(/[.!?]$/, '').trim();
  const numbers = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
  body = body.replace(/\b(?:open|left)\s+square\s+brackets?\b/gi, '[')
    .replace(/\b(?:close|closed|right)\s+square\s+brackets?\b/gi, ']')
    .replace(/\b(?:open|left)\s+(?:parenthesis|parentheses|round\s+brackets?)\b/gi, '(')
    .replace(/\b(?:close|closed|right)\s+(?:parenthesis|parentheses|round\s+brackets?)\b/gi, ')')
    .replace(/\b(?:reversible\s+arrow|equilibrium\s+arrow)\b/gi, '⇌')
    .replace(/\b(?:equals\s+to|equals|gives|yields|produces|forward\s+arrow|arrow)\b/gi, '→')
    .replace(/\bplus\b/gi, '+').replace(/\bdot\b/gi, '·')
    .replace(new RegExp('\\b(' + numbers.join('|') + ')\\b', 'gi'), word => String(numbers.indexOf(word.toLowerCase())));
  // Work on individual species so names and symbols can be mixed in one equation.
  body = body.replace(/\b(?:giving|yielding|forms)\b/gi, '→')
    
    .replace(/\bopen\s+brackets?\b/gi, '(')
    .replace(/\bclose[ds]?\s+brackets?\b/gi, ')')
    .replace(/\s*,\s*/g, ' ');
  if (/[→⇌=]|->/.test(body)) {
    // Use a sodium-bearing product and an explicitly spoken hydroxide group
    // as corroboration before repairing the recognizer's "and aoh".
    const productText = body.split(/→|⇌|=|->/).at(-1);
    if (/\bNa[A-Z]/.test(productText) && /\bparenthes(?:is|es)\s+o\s*h\b/i.test(productText)) {
      body = body.replace(/(\+\s*(?:\d+\s+)?)and\s+aoh\b/gi, '$1NaOH');
    }
    body = body.replace(/\bparenthes(?:is|es)\s+o\s*h\s+(\d+)\b/gi, '(OH)$1');
    body = body.replace(/\b(?:and|aur)\b|और/gi, '+');
    body = body.split(/(⇌|→|<=>|<->|->|=|\+)/).map(part => {
      const species = part.trim();
      const match = /^(?:(\d+)\s+)?(.+)$/.exec(species);
      const known = match && names.get(match[2].toLowerCase());
      if (known) return (match[1] || '') + known;
      return species.replace(/\b[A-Za-z](?:\s+[A-Za-z]\b)+/g, letters => {
        const joined = letters.replace(/\s/g,'').toUpperCase();
        return normalizeFormulaCase(joined+'1').slice(0,-1);
      });
    }).join('');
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
  try { return validateInterpretation({kind: 'formula', reactants, products, arrow: body.includes('⇌') ? 'reversible' : 'forward', assumption}); }
  catch { return null; }
}
