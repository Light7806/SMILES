import { reviewReactionAtoms, validateInterpretation } from '../../server/chemistry.mjs';
import { resolveLocalChemistry } from '../../server/exact-notation.mjs';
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
  MarkedSpan,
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

function nextExpressionId(): string {
  expressionCounter += 1;
  return `expr-${Date.now()}-${expressionCounter}`;
}

function normalizeSpanCacheKey(queryText: string): string {
  return queryText.trim().replace(/[.!?]+$/, '').replace(/\s+/g, ' ');
}

function resolveLocalExact(queryText: string): ServerInterpretationPayload | null {
  const exact = resolveLocalChemistry(queryText);
  return exact ? { ...(exact as ServerInterpretationPayload), source: 'exact' } : null;
}

export function createSmilesEngine(request: typeof fetch = fetch): InterpretationEngine {
  const fetch = request;
  const resolvedSpans = new Map<string, ServerInterpretationPayload>();
  const inflightSpans = new Map<
    string,
    Promise<{ payload: ServerInterpretationPayload | null; responseOk: boolean }>
  >();

  async function fetchRemoteSpan(
    queryText: string
  ): Promise<{ payload: ServerInterpretationPayload | null; responseOk: boolean }> {
    const requestText = queryText.trim();
    const cacheKey = normalizeSpanCacheKey(requestText);
    const cached = resolvedSpans.get(cacheKey);
    if (cached) {
      return { payload: cached, responseOk: true };
    }
    const existing = inflightSpans.get(cacheKey);
    if (existing) {
      return existing;
    }

    const flight = (async () => {
      try {
        const response = await fetch('/api/interpret', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: requestText }),
          signal: AbortSignal.timeout(20000),
        });
        const payload = (await response.json()) as ServerInterpretationPayload;
        if (response.ok && payload.kind === 'formula') {
          if (resolvedSpans.size >= 64) {
            const oldestKey = resolvedSpans.keys().next().value;
            if (oldestKey !== undefined) resolvedSpans.delete(oldestKey);
          }
          resolvedSpans.set(cacheKey, payload);
        }
        return { payload, responseOk: response.ok };
      } catch (error) {
        const message =
          error instanceof Error && error.name === 'TimeoutError'
            ? 'Interpretation timed out. Your document has not changed.'
            : 'Could not reach the SMILES server. Start the app with npm run dev.';
        throw new Error(message);
      } finally {
        inflightSpans.delete(cacheKey);
      }
    })();

    inflightSpans.set(cacheKey, flight);
    return flight;
  }

  async function resolveSpan(
    span: MarkedSpan
  ): Promise<{ payload: ServerInterpretationPayload | null; responseOk: boolean }> {
    const exact = resolveLocalExact(span.queryText);
    if (exact) {
      return { payload: exact, responseOk: true };
    }
    return fetchRemoteSpan(span.queryText);
  }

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

    prefetchText(rawText: string): void {
      const spans = extractMarkedSpans(rawText);
      for (const span of spans) {
        if (resolveLocalExact(span.queryText)) continue;
        void fetchRemoteSpan(span.queryText).catch(() => {});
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

      const spanOutcomes = await Promise.all(
        spans.map(async (span) => ({
          span,
          ...(await resolveSpan(span)),
        }))
      );

      const reviewNotes: string[] = [];
      const replacements: SpanReplacement[] = [];
      const expressions: AppliedExpression[] = [];
      const clarifications: SpanClarification[] = [];
      let usedLocalFallback = false;
      let usedExactEngine = false;

      for (const { span, payload: serverPayload, responseOk } of spanOutcomes) {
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

        // Equation reviews compare the two sides deterministically in-memory (<0.1 ms).
        if (structured.products.length > 0) {
          try {
            const report = reviewReactionAtoms(structured.reactants, structured.products, structured.reactantCoeffs, structured.productCoeffs) as {
              message?: string;
              suggestion?: { index: number; from: string; to: string };
            };
            if (report.message) {
              const edit = report.suggestion;
              const validTarget =
                edit &&
                Number.isInteger(edit.index) &&
                structured.products[edit.index] === edit.from;
              let accepted = false;
              if (validTarget && confirmCorrection) {
                const question = report.message + ' Change ' + edit.from + ' to ' + edit.to + '?';
                accepted = await confirmCorrection(question);
                if (accepted) {
                  const products = [...structured.products];
                  products[edit.index] = edit.to;
                  validateInterpretation({ ...validated, products });
                  structured.products = products;
                }
              }
              reviewNotes.push(
                accepted ? 'Product corrected. Coefficients kept as dictated.' : report.message
              );
            }
          } catch {
            reviewNotes.push('Atom check unavailable.');
          }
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
