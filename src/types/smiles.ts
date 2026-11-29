export type SubjectId = 'chemistry' | 'physics' | 'mathematics' | 'biology';

export type DictationStatus =
  | 'ready'
  | 'listening'
  | 'processing'
  | 'completed'
  | 'error';

export type ReactionOperator = 'none' | 'equals' | 'forward' | 'reversible';

export interface StructuredExpression {
  kind: 'formula' | 'equation';
  reactants: string[];
  products: string[];
  reactantCoeffs?: number[];
  productCoeffs?: number[];
  operator: ReactionOperator;
  assumption?: string;
}

export interface MarkedSpan {
  start: number;
  end: number;
  original: string;
  markerStart: number;
  markerEnd: number;
  markerText: string;
  queryText: string;
  requestedKind: 'formula' | 'equation';
}

export interface SpanReplacement {
  start: number;
  end: number;
  original: string;
  replacement: string;
}

export interface AppliedExpression {
  id: string;
  original: string;
  unicode: string;
  latex: string;
  expression: StructuredExpression;
}

export interface DocumentSnapshot {
  text: string;
  expressions: AppliedExpression[];
}

export interface EngineHealth {
  reachable: boolean;
  sarvamConfigured?: boolean;
  geminiConfigured: boolean;
  model: string;
}

export interface SpanClarification {
  original: string;
  question: string;
}

export interface InterpretResult {
  kind: 'text' | 'interpreted' | 'clarification';
  outputText: string;
  expressions: AppliedExpression[];
  clarifications: SpanClarification[];
  usedLocalFallback: boolean;
  statusNote: string;
}

export interface SpeechStartHandlers {
  onState: (state: 'idle' | 'starting' | 'listening' | 'stopping') => void;
  onMessage: (message: string) => void;
  onTranscript: (transcript: string) => void;
  onComplete: (finalTranscript: string) => void;
}

export interface ActiveSpeechSession {
  start: () => void;
  stop: () => void;
  dispose: () => void;
}

/**
 * Provider-independent speech adapter contract.
 * Currently backed by Web Speech API (en-IN) via src/speech.mjs;
 * prepared for future Sarvam AI streaming speech integration.
 */
export interface SpeechProviderAdapter {
  readonly providerId: 'web-speech' | 'sarvam-ai';
  readonly label: string;
  isSupported: () => boolean;
  createSession: (handlers: SpeechStartHandlers) => ActiveSpeechSession;
}

/**
 * Provider-independent scientific interpretation contract.
 * Prepared for Gemini 2.5 Flash, rule-based fallback, and ChemPy balancing.
 */
export interface InterpretationEngine {
  checkHealth: () => Promise<EngineHealth>;
  interpretText: (rawText: string, confirmCorrection?: (question:string)=>Promise<boolean>) => Promise<InterpretResult>;
  prefetchText?: (rawText: string) => void;
  balanceEquation: (
    reactants: string[],
    products: string[]
  ) => Promise<{ reactants: Record<string, number>; products: Record<string, number> }>;
}
