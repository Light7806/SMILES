import { validateInterpretation } from '../../server/chemistry.mjs';
import {readExactNotation} from '../../server/exact-notation.mjs';
import {COMPOUND_NAMES} from '../../server/compound-names.mjs';
import { extractLocalStemIntent } from '../../smiles_voice_first_stem_notation_canvas.tsx';
import {
  detectOperatorPreference,
  formatExpressionLatex,
  formatExpressionUnicode,
} from '../lib/chemFormat.ts';
import type {
  AppliedExpression,
  EngineHealth,
  InterpretationEngine,
  InterpretResult,
  SpanClarification,
  SpanReplacement,
  StructuredExpression,
} from '../types/smiles.ts';
import { applySpanReplacements, extractMarkedSpans } from './spanEngine.ts';

interface ServerInterpretationPayload {
  kind: 'formula' | 'clarification';
  reactants?: string[];
  products?: string[];
  reactantCoeffs?: number[];
  productCoeffs?: number[];
  arrow?: 'forward' | 'reversible';
  question?: string;
  assumption?: string;
  source?: string;
  code?: string;
  error?: string;
}

let expressionCounter = 0;
const compoundByName = new Map<string, string>();
for (const [formula, description] of Object.entries(COMPOUND_NAMES)) {
  const primary = description.split(' (')[0].split(' / ')[0].toLowerCase();
  compoundByName.set(primary, formula);
}
compoundByName.set('glucose', 'C6H12O6');

function nextExpressionId(): string {
  expressionCounter += 1;
  return `expr-${Date.now()}-${expressionCounter}`;
}

export function createSmilesEngine(request: typeof fetch = fetch): InterpretationEngine {
  const fetch = request;
  return {
    async checkHealth(): Promise<EngineHealth> {
      try {
        const response = await fetch('/api/health', {
          signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) {
          return { reachable: false, geminiConfigured: false, model: '' };
        }
        const data = (await response.json()) as {
          sarvamConfigured?: boolean;
          geminiConfigured?: boolean;
          model?: string;
        };
        return {
          reachable: true,
          sarvamConfigured: Boolean(data.sarvamConfigured),
          geminiConfigured: Boolean(data.geminiConfigured),
          model: data.model || '',
        };
      } catch {
        return { reachable: false, geminiConfigured: false, model: '' };
      }
    },

    async interpretText(rawText: string, confirmCorrection?: (question: string) => Promise<boolean>): Promise<InterpretResult> {
      const spans = extractMarkedSpans(rawText);

      // Ordinary text never leaves the browser or spends API calls.
      if (spans.length === 0) {
        return {
          kind: 'text',
          outputText: rawText,
          expressions: [],
          clarifications: [],
          usedLocalFallback: false,
          statusNote: 'Kept as plain text. Say "as formula" or "as equation" for notation.',
        };
      }

      const reviewNotes: string[] = [];
      const replacements: SpanReplacement[] = [];
      const expressions: AppliedExpression[] = [];
      const clarifications: SpanClarification[] = [];
      let usedLocalFallback = false;
      let usedExactEngine = false;

      for (const span of spans) {
        let serverPayload: ServerInterpretationPayload | null = null;
        let responseOk = false;

        const name = span.queryText.replace(/\s+as\s+(?:a\s+|an\s+)?formula[.!?]?\s*$/i, '').trim().toLowerCase();
        const known = name !== span.queryText.trim().toLowerCase() && compoundByName.get(name);
        const exact = readExactNotation(known ? known + ' as formula' : span.queryText);
        if (exact) {
          serverPayload = {...exact, source: 'exact'};
          responseOk = true;
        } else try {
          const response = await fetch('/api/interpret', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: span.queryText }),
            signal: AbortSignal.timeout(30000),
          });
          serverPayload = (await response.json()) as ServerInterpretationPayload;
          responseOk = response.ok;
        } catch (error) {
          const message =
            error instanceof Error && error.name === 'TimeoutError'
              ? 'Interpretation timed out. Your document has not changed.'
              : 'Could not reach the SMILES server. Start the app with npm run dev.';
          throw new Error(message);
        }

        if (!responseOk && serverPayload?.code !== 'KEY_NOT_SET') {
          throw new Error(
            serverPayload?.error || 'Could not safely interpret this expression.'
          );
        }

        let validated: ReturnType<typeof validateInterpretation>;
        if (serverPayload?.code === 'KEY_NOT_SET') {
          usedLocalFallback = true;
          const local = extractLocalStemIntent(span.queryText, {
            renderMode: 'formula',
            reactants: [],
            products: [],
            viewMode: 'unbalanced',
            ambiguity: null,
          }) as {
            reactants?: string[];
            products?: string[];
            arrow?: 'forward' | 'reversible';
          };

          validated = validateInterpretation({
            kind: 'formula',
            reactants: local.reactants || [],
            products: local.products || [],
            arrow: local.arrow || 'forward',
          });
        } else {
          if (serverPayload?.source === 'exact') {
            usedExactEngine = true;
          }
          validated = validateInterpretation(serverPayload);
        }

        if (validated.kind === 'clarification') {
          clarifications.push({
            original: span.original,
            question: validated.question,
          });
          continue;
        }

        const operator =
          validated.products.length === 0
            ? 'none'
            : detectOperatorPreference(span.queryText, validated.arrow);

        const structured: StructuredExpression = {
          kind: validated.products.length > 0 ? 'equation' : 'formula',
          reactants: validated.reactants,
          products: validated.products,
          reactantCoeffs: validated.reactantCoeffs,
          productCoeffs: validated.productCoeffs,
          operator,
          assumption: validated.assumption,
        };

        // Equation reviews compare the two sides. Single formulas were already validated above.
        if (structured.products.length > 0) try {
          const response = await fetch('/api/review', {
            method: 'POST', headers: {'Content-Type':'application/json'},
            body: JSON.stringify({reactants:structured.reactants, products:structured.products}),
            signal: AbortSignal.timeout(15000)
          });
          if (!response.ok) throw Error();
          const report = await response.json();
          if (report.message) {
            const edit = report.suggestion;
            const validTarget = edit && Number.isInteger(edit.index) &&
              structured.products[edit.index] === edit.from;
            let accepted = false;
            if (validTarget && confirmCorrection) {
              const question = report.message + ' Change ' + edit.from + ' to ' + edit.to + '?';
              accepted = await confirmCorrection(question);
              if (accepted) {
                const products = [...structured.products];
                products[edit.index] = edit.to;
                validateInterpretation({...validated, products});
                structured.products = products;
              }
            }
            reviewNotes.push(accepted ? 'Product corrected. Coefficients kept as dictated.' : report.message);
          }
        } catch {
          reviewNotes.push('Atom check unavailable.');
        }

        const unicode = formatExpressionUnicode(structured);
        const latex = formatExpressionLatex(structured);

        replacements.push({
          start: span.start,
          end: span.end,
          original: span.original,
          replacement: unicode,
        });

        expressions.push({
          id: nextExpressionId(),
          original: span.original,
          unicode,
          latex,
          expression: structured,
        });
      }

      const outputText = applySpanReplacements(rawText, replacements);

      if (clarifications.length > 0 && replacements.length === 0) {
        return {
          kind: 'clarification',
          outputText,
          expressions: [],
          clarifications,
          usedLocalFallback,
          statusNote: clarifications[0].question,
        };
      }

      const statusNote =
        clarifications.length > 0
          ? clarifications[0].question
          : usedLocalFallback
            ? 'Basic local mode used.'
            : usedExactEngine
              ? 'Exact notation converted.'
              : 'Scientific notation inserted.';

      return {
        kind: 'interpreted',
        outputText,
        expressions,
        clarifications,
        usedLocalFallback,
        statusNote: reviewNotes.length ? reviewNotes.join(' ') : statusNote,
      };
    },

    async balanceEquation(reactants: string[], products: string[]) {
      const response = await fetch('/api/balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reactants, products }),
        signal: AbortSignal.timeout(20000),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        reactants?: Record<string, number>;
        products?: Record<string, number>;
      };
      if (!response.ok || !data.ok || !data.reactants || !data.products) {
        throw new Error(data.error || 'Could not balance this equation.');
      }
      return { reactants: data.reactants, products: data.products };
    },
  };
}
