import type { MarkedSpan, SpanReplacement } from '../types/smiles.ts';

const MARKER_REGEX = /\bas\s+(?:a\s+|an\s+)?(formula|equation)\b|(?:का|की|का\s+केमिकल)\s+(फ़ॉर्मूला|फॉर्मूला|फार्मूला|सूत्र|समीकरण)(?:\s+(?:लिखो|लिखें|लिखिए))?|\b(?:ka|ki)\s+(formula|equation)\b/gi;

const SPECIAL_CHEMICAL_PHRASES = [
  'oil of vitriol',
  'milk of magnesia',
  'plaster of paris',
  'spirit of salt',
  'butter of antimony',
  'sugar of lead',
];

const FORMULA_PROSE_STOPS = new Set([
  'and',
  'or',
  'but',
  'about',
  'that',
  'which',
  'where',
  'when',
  'because',
  'since',
  'while',
  'although',
  'then',
  'also',
  'so',
  'for',
  'of',
  'in',
  'on',
  'at',
  'to',
  'from',
  'by',
  'with',
  'using',
  'use',
  'like',
  'called',
  'named',
  'means',
  'write',
  'wrote',
  'note',
  'noted',
  'learnt',
  'learned',
  'studied',
  'discussed',
  'remember',
  'know',
  'is',
  'are',
  'was',
  'were',
  'be',
  'have',
  'has',
  'had',
  'i',
  'we',
  'you',
  'they',
  'he',
  'she',
  'it',
  'today',
  'yesterday',
  'here',
  'there',
  'this',
  'these',
  'those',
  'my',
  'our',
  'your',
  'the',
]);

const EQUATION_PROSE_STOPS = new Set([
  'today',
  'yesterday',
  'learnt',
  'learned',
  'studied',
  'discussed',
  'saw',
  'note',
  'noted',
  'write',
  'wrote',
  'remember',
  'that',
  'because',
  'therefore',
  'also',
  'then',
  'so',
  'about',
  'here',
  'there',
  'i',
  'we',
  'you',
  'they',
]);

function findClauseStart(text: string, minStart: number, limitEnd: number): number {
  let start = minStart;
  for (let i = limitEnd - 1; i >= minStart; i--) {
    const ch = text[i];
    if (ch === '.' || ch === '!' || ch === '?' || ch === '\n' || ch === '।' || ch === ';' || ch === ':') {
      start = i + 1;
      break;
    }
  }
  while (start < limitEnd && /\s/.test(text[start])) {
    start++;
  }
  return start;
}

function findFormulaSpanStart(
  text: string,
  clauseStart: number,
  markerStart: number,
  requestedKind: 'formula' | 'equation'
): number {
  const beforeMarker = text.slice(clauseStart, markerStart);
  const trimmedRight = beforeMarker.replace(/\s+$/, '');
  const lowerTrimmed = trimmedRight.toLowerCase();

  if (requestedKind === 'formula') {
    for (const phrase of SPECIAL_CHEMICAL_PHRASES) {
      if (lowerTrimmed.endsWith(phrase)) {
        const idx = trimmedRight.length - phrase.length;
        if (idx === 0 || /[\s,]/.test(trimmedRight[idx - 1])) {
          return clauseStart + idx;
        }
      }
    }
  }

  const stopWords =
    requestedKind === 'equation' ? EQUATION_PROSE_STOPS : FORMULA_PROSE_STOPS;

  // Tokenize words with exact UTF-16 offsets inside beforeMarker.
  const tokens: Array<{ word: string; start: number; end: number }> = [];
  const tokenRegex = /[^\s,]+|,/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(trimmedRight)) !== null) {
    tokens.push({
      word: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  if (tokens.length === 0) {
    return markerStart;
  }

  let firstIncludedIdx = 0;
  for (let idx = tokens.length - 1; idx >= 0; idx--) {
    const token = tokens[idx];
    if (token.word === ',') {
      if (requestedKind === 'equation' && /(?:[+→=]|\b(?:plus|arrow|giving|gives|yields|bracket)\b)/i.test(trimmedRight) && /(?:^[A-Za-z0-9()]+$|^(?:plus|arrow|open|close)\b)/i.test(tokens[idx - 1]?.word || '') && /^(?:plus|arrow|giving|gives|open|close|[A-Za-z][a-z]?\d*)$/i.test(tokens[idx + 1]?.word || 'plus')) continue;
      firstIncludedIdx = idx + 1;
      break;
    }
    const cleanWord = token.word.toLowerCase().replace(/^["'“‘(]+|["'”’),.?!]+$/g, '');
    if (stopWords.has(cleanWord) || ['और','and','फिर','आज','है','लिखो','लिखें','में','हैं'].filter(word => requestedKind === 'formula' || !['और','and'].includes(word)).includes(cleanWord)) {
      firstIncludedIdx = idx + 1;
      break;
    }
  }

  if (firstIncludedIdx >= tokens.length) {
    return markerStart;
  }

  return clauseStart + tokens[firstIncludedIdx].start;
}

/**
 * Detects explicit "as [a/an] formula/equation" spans inside mixed prose.
 * Preserves unrelated text and trailing sentence punctuation in mixed prose,
 * while absorbing a trailing period only when the entire input is one standalone expression.
 */
export function extractMarkedSpans(input: string): MarkedSpan[] {
  const spans: MarkedSpan[] = [];
  const regex = new RegExp(MARKER_REGEX.source, 'gi');
  let prevEnd = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    const markerStart = match.index;
    const markerEnd = markerStart + match[0].length;
    const requestedKind = /^(?:equation|समीकरण)$/i.test(match[1] || match[2] || match[3]) ? 'equation' : 'formula';

    const clauseStart = findClauseStart(input, prevEnd, markerStart);
    const spanStart = findFormulaSpanStart(input, clauseStart, markerStart,
      /(?:[→⇌=]|->|\b(?:gives|giving|yields|arrow|equals)\b)/i.test(input.slice(clauseStart,markerStart)) ? 'equation' : requestedKind);
    const body = input.slice(spanStart, markerStart).trim();

    if (!body) {
      prevEnd = markerEnd;
      continue;
    }

    const trailing = input.slice(markerEnd);
    const isStandaloneSentence =
      spanStart === 0 && /^\s*\.?\s*$/.test(trailing);

    const end = isStandaloneSentence ? input.length : markerEnd;
    const original = input.slice(spanStart, end);

    spans.push({
      start: spanStart,
      end,
      original,
      markerStart,
      markerEnd,
      markerText: match[0],
      queryText: `${body} ${match[1] ? match[0] : `as ${requestedKind}`}`,
      requestedKind,
    });

    prevEnd = end;
  }

  return spans;
}

/**
 * Deterministic right-to-left UTF-16 span replacement executor.
 * Rejects invalid, mismatched, or overlapping spans without corrupting text.
 */
export function applySpanReplacements(
  input: string,
  replacements: SpanReplacement[]
): string {
  const ordered = [...replacements].sort((a, b) => b.start - a.start);
  let lastStart = input.length + 1;
  let output = input;

  for (const item of ordered) {
    if (
      item.start < 0 ||
      item.end <= item.start ||
      item.end > output.length ||
      item.end > lastStart
    ) {
      throw new Error('Invalid or overlapping replacement span.');
    }
    if (output.slice(item.start, item.end) !== item.original) {
      throw new Error('Replacement span text mismatch.');
    }
    output =
      output.slice(0, item.start) + item.replacement + output.slice(item.end);
    lastStart = item.start;
  }

  return output;
}
