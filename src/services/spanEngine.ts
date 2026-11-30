import type { MarkedSpan, SpanReplacement } from '../types/smiles.ts';
import { maskEquationRestarts, resolveCompoundByName, resolveGroupDescription } from '../../server/exact-notation.mjs';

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

const EQUATION_OPERATOR_REGEX =
  /(?:[→⇌=]|->|\b(?:gives?|giving|yields?|produces?|producing|forms?|forming|arrow|equals?(?:\s+to)?|becomes)\b)/i;

function cleanTokenWord(word: string): string {
  return word.toLowerCase().replace(/^["'“‘(]+|["'”’),.?!]+$/g, '');
}

function stripTokenPunctuation(word: string): string {
  return word.replace(/^["'“‘(]+|["'”’),.?!]+$/g, '');
}

const DIGIT_OR_COUNT_WORD =
  /^(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|twice|thrice)$/i;

const ELEMENT_WORD_STOP_COLLISIONS = new Set(['i', 'be', 'in', 'at', 'he', 'as', 'no']);

function isChemicalTokenNeighbor(rawWord: string): boolean {
  const w = stripTokenPunctuation(rawWord);
  if (!w) return false;
  if (DIGIT_OR_COUNT_WORD.test(w)) return true;
  if (/^[()[\]+→⇌=]|->$/.test(w)) return true;
  if (/^(?:open|close|closed|parenthes(?:is|es)|brackets?|plus|dot)$/i.test(w)) return true;
  if (/^[A-Za-z]\d+$/.test(w) || /^\d+[A-Za-z]+$/.test(w)) return true;
  if (/^[A-Z][a-z]?\d*$/.test(w)) return true;
  if (/^[a-z]$/.test(w)) return true;
  return false;
}

function shouldKeepFormulaStopCollision(
  tokens: Array<{ word: string; start: number; end: number }>,
  idx: number,
  cleanWord: string
): boolean {
  const prevWord = tokens[idx - 1]?.word || '';
  const nextWord = tokens[idx + 1]?.word || '';
  const nextClean = cleanTokenWord(nextWord);
  const nextNextClean = cleanTokenWord(tokens[idx + 2]?.word || '');

  if (cleanWord === 'and') {
    if (/^c$/i.test(prevWord) && /^\s*,?\s*(?:close|right)\s+parenthes/i.test(
      tokens.slice(idx + 1, idx + 4).map(t => t.word).join(' ')
    )) return true;
    if (nextClean === 'aoh' || (nextClean === 'a' && nextNextClean === 'o')) {
      return true;
    }
    const prevBare = stripTokenPunctuation(prevWord);
    const nextBare = stripTokenPunctuation(nextWord);
    return (
      /^[A-Za-z]\d*$/.test(prevBare) &&
      (/^[A-Za-z]\d*$/.test(nextBare) || isChemicalTokenNeighbor(nextWord))
    );
  }

  if (ELEMENT_WORD_STOP_COLLISIONS.has(cleanWord)) {
    if (isChemicalTokenNeighbor(prevWord) || isChemicalTokenNeighbor(nextWord)) {
      return true;
    }
    const rawBare = stripTokenPunctuation(tokens[idx].word);
    if (tokens.length === 1 && /^(?:I|Be|In|At|He|As|No)$/.test(rawBare)) {
      return true;
    }
    return false;
  }

  if (cleanWord === 'to' || cleanWord === 'for') {
    return (
      isChemicalTokenNeighbor(prevWord) &&
      (!nextWord || isChemicalTokenNeighbor(nextWord))
    );
  }

  if (cleanWord === 'so') {
    return (
      DIGIT_OR_COUNT_WORD.test(nextClean) ||
      (isChemicalTokenNeighbor(prevWord) && isChemicalTokenNeighbor(nextWord))
    );
  }

  return false;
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
    // A recognizer can drop the pause between a salt name and its hydrate.
    // Keep the first mention as prose when only the repeated name is marked.
    const repeated = /\b([a-z]+(?:\s+[a-z]+){0,3})\s+(\1\s+[a-z]+hydrate)\s*$/i.exec(trimmedRight);
    if (repeated && resolveCompoundByName(repeated[2])?.includes('·')) {
      return clauseStart + trimmedRight.lastIndexOf(repeated[2]);
    }
    const description = /\b\w+\s+with\s+\w+\s+[a-z ]+?\s+groups?\s*,?$/i.exec(trimmedRight);
    if (description && resolveGroupDescription(description[0].replace(/,$/, '').trim())) {
      return clauseStart + description.index;
    }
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
      const prevWord = cleanTokenWord(tokens[idx - 1]?.word || '');
      const nextWord = cleanTokenWord(tokens[idx + 1]?.word || '');
      if (requestedKind === 'formula' && (
        (prevWord === 'and' && nextWord === 'close' && cleanTokenWord(tokens[idx - 2]?.word || '') === 'c') ||
        (/^(?:open|close|left|right)$/.test(nextWord) && (isChemicalTokenNeighbor(prevWord) || DIGIT_OR_COUNT_WORD.test(prevWord))) ||
        (/^(?:parentheses|parenthesis|bracket|brackets)$/.test(prevWord) &&
          (!nextWord || isChemicalTokenNeighbor(nextWord) || nextWord === 'dot')) ||
        (!nextWord && isChemicalTokenNeighbor(prevWord))
      )) continue;
      const hasOperatorBeforeComma = tokens
        .slice(0, idx)
        .some((t) =>
          /^(?:[+→⇌=]|->|plus|equals?|equal|gives?|giving|yields?|produces?|forms?|arrow)$/i.test(
            cleanTokenWord(t.word)
          )
        );
      const prevIsEquationJoiner =
        /^(?:[+→⇌=]|->|plus|and|to|equals?|equal|gives?|giving|yields?|produces?|forms?|arrow|open|close|parenthes(?:is|es)|brackets?)$/i.test(
          prevWord
        );
      const nextIsReactionStart =
        /^(?:plus|arrow|giving|gives|yields|equals?|equal|open|close)$/i.test(
          nextWord
        );
      if (
        requestedKind === 'equation' &&
        !stopWords.has(prevWord) &&
        !stopWords.has(nextWord) &&
        (hasOperatorBeforeComma || prevIsEquationJoiner || nextIsReactionStart)
      ) {
        continue;
      }
      firstIncludedIdx = idx + 1;
      break;
    }
    const cleanWord = cleanTokenWord(token.word);
    const isFormulaStop =
      stopWords.has(cleanWord) ||
      ['और','and','फिर','आज','है','लिखो','लिखें','में','हैं']
        .filter(word => requestedKind === 'formula' || !['और','and'].includes(word))
        .includes(cleanWord);
    if (
      isFormulaStop &&
      !(requestedKind === 'formula' && shouldKeepFormulaStopCollision(tokens, idx, cleanWord))
    ) {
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
    const clause = input.slice(clauseStart, markerStart);
    const corrected = maskEquationRestarts(clause);
    const correctedStart = findFormulaSpanStart(
      corrected,
      0,
      corrected.length,
      EQUATION_OPERATOR_REGEX.test(corrected)
        ? 'equation'
        : requestedKind
    );
    const body = corrected.slice(correctedStart).trim();
    const startsWithRestart = corrected.slice(0, correctedStart).trim() === '' &&
      clause.slice(0, correctedStart).trim() !== '';
    const spanStart = clauseStart + (startsWithRestart ? 0 : correctedStart);

    if (!body) {
      prevEnd = markerEnd;
      continue;
    }

    const trailing = input.slice(markerEnd);
    const isStandaloneSentence =
      spanStart === 0 && /^\s*[.,]?\s*$/.test(trailing);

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

const TRAILING_EQUATION_JOINER_REGEX =
  /(?:\b(?:equals?(?:\s+to)?|gives?|giving|yields?|produces?|producing|forms?|forming|arrow|plus)|[+=→⇌]|->)\s*$/i;

/**
 * When a user finishes an equation across two dictation clips, merges the
 * trailing unfinished reaction clause with the newly dictated marked phrase.
 */
export function getTrailingEquationContinuation(
  documentText: string,
  newUtterance: string
): { replaceFrom: number; combinedInput: string } | null {
  if (!documentText.trim() || !newUtterance.trim()) {
    return null;
  }
  if (extractMarkedSpans(newUtterance).length === 0) {
    return null;
  }
  const clauseStart = findClauseStart(documentText, 0, documentText.length);
  const trailingClause = documentText.slice(clauseStart);
  if (!TRAILING_EQUATION_JOINER_REGEX.test(trailingClause)) {
    return null;
  }
  const combinedInput = `${trailingClause.trimEnd()} ${newUtterance.trimStart()}`;
  const spans = extractMarkedSpans(combinedInput);
  if (spans.length !== 1 || spans[0].start >= trailingClause.length) {
    return null;
  }
  return { replaceFrom: clauseStart, combinedInput };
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
