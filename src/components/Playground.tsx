import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  FileDown,
  Loader2,
  Mic,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { unicodeDocumentToLatex } from '../lib/chemFormat.ts';
import {
  computeDictationSavings,
  countSpokenWords,
  formatSecondsCompact,
} from '../lib/dictationStats.ts';
import { createSmilesEngine } from '../services/engineAdapter.ts';
import { webSpeechAdapter } from '../services/speechAdapter.ts';
import { extractMarkedSpans, getTrailingEquationContinuation } from '../services/spanEngine.ts';
import type {
  ActiveSpeechSession,
  AppliedExpression,
  DictationStatus,
  DocumentSnapshot,
  EngineHealth,
  SubjectId,
} from '../types/smiles.ts';
import { Reveal } from './Reveal.tsx';

export interface PlaygroundHandle {
  focusEditor: () => void;
  toggleDictation: () => void;
}

interface PlaygroundProps {
  editorRef?: React.RefObject<HTMLTextAreaElement | null>;
  controllerRef?: React.Ref<PlaygroundHandle>;
}

interface SubjectPreviewExample {
  id: string;
  spoken: string;
  preview: React.ReactNode;
}

interface SubjectConfig {
  id: SubjectId;
  label: string;
  notesLabel: string;
  available: boolean;
  dotClass: string;
  headerDotClass: string;
  badgeClass: string;
  highlightClass: string;
  comingSoon?: {
    headline: string;
    description: string;
    chips: React.ReactNode[];
    examples: SubjectPreviewExample[];
  };
}

const SUBJECTS: SubjectConfig[] = [
  {
    id: 'chemistry',
    label: 'Chemistry',
    notesLabel: 'Chemistry Notes',
    available: true,
    dotClass: 'bg-[#7DA627]',
    headerDotClass: 'bg-[#D7ED9A] border-[#20231E]/30',
    badgeClass: 'bg-[#D7ED9A] border-[#20231E]/25 text-[#20231E]',
    highlightClass: 'bg-[#D7ED9A]/55 dark:bg-[#D7ED9A] dark:text-[#121411]',
  },
  {
    id: 'physics',
    label: 'Physics',
    notesLabel: 'Physics Notes',
    available: false,
    dotClass: 'bg-[#4A90D9]',
    headerDotClass: 'bg-[#C2DFFA] border-[#20231E]/30',
    badgeClass: 'bg-[#C2DFFA] border-[#20231E]/20 text-[#20231E]',
    highlightClass: 'bg-[#C2DFFA]/65 dark:bg-[#C2DFFA] dark:text-[#121411]',
    comingSoon: {
      headline: 'Physics dictation is coming soon.',
      description:
        'Speak kinematics, forces, electromagnetism, Greek symbols, and SI units naturally — formatted cleanly inline.',
      chips: [
        'F = ma',
        'E = mc²',
        'λ = h / p',
        '∇ · E = ρ / ε₀',
      ],
      examples: [
        {
          id: 'newton-second',
          spoken: 'Force equals mass times acceleration as an equation.',
          preview: 'F = ma',
        },
        {
          id: 'kinetic-energy',
          spoken: 'Kinetic energy equals half m v squared as an equation.',
          preview: 'K = ½mv²',
        },
        {
          id: 'mass-energy',
          spoken: 'E equals m c squared as a formula.',
          preview: 'E = mc²',
        },
        {
          id: 'de-broglie',
          spoken: 'Lambda equals h over p as an equation.',
          preview: 'λ = h / p',
        },
      ],
    },
  },
  {
    id: 'mathematics',
    label: 'Mathematics',
    notesLabel: 'Mathematics Notes',
    available: false,
    dotClass: 'bg-[#8563D4]',
    headerDotClass: 'bg-[#DECFFB] border-[#20231E]/30',
    badgeClass: 'bg-[#DECFFB] border-[#20231E]/20 text-[#20231E]',
    highlightClass: 'bg-[#DECFFB]/65 dark:bg-[#DECFFB] dark:text-[#121411]',
    comingSoon: {
      headline: 'Mathematics dictation is coming soon.',
      description:
        'Speak integrals, limits, summations, roots, and algebraic expressions naturally — rendered without LaTeX syntax.',
      chips: [
        '∫ x² dx = x³ / 3 + C',
        'lim (x → 0) sin(x) / x = 1',
        <>
          ∑<sub>i=1</sub>
          <sup>n</sup> x<sub>i</sub>
          <sup>2</sup>
        </>,
        '∂f / ∂x',
      ],
      examples: [
        {
          id: 'integral',
          spoken: 'Integral of x squared dx as an expression.',
          preview: '∫ x² dx = x³ / 3 + C',
        },
        {
          id: 'limit',
          spoken: 'Limit as x approaches zero of sine x over x equals one.',
          preview: 'lim (x → 0) sin(x) / x = 1',
        },
        {
          id: 'quadratic',
          spoken: 'Quadratic formula for x as an equation.',
          preview: 'x = (−b ± √(b² − 4ac)) / 2a',
        },
        {
          id: 'summation',
          spoken: 'Sum from i equals 1 to n of x sub i squared.',
          preview: (
            <>
              ∑<sub>i=1</sub>
              <sup>n</sup> x<sub>i</sub>
              <sup>2</sup>
            </>
          ),
        },
      ],
    },
  },
  {
    id: 'biology',
    label: 'Biology',
    notesLabel: 'Biology Notes',
    available: false,
    dotClass: 'bg-[#D46D53]',
    headerDotClass: 'bg-[#F7CFC2] border-[#20231E]/30',
    badgeClass: 'bg-[#F7CFC2] border-[#20231E]/20 text-[#20231E]',
    highlightClass: 'bg-[#F7CFC2]/65 dark:bg-[#F7CFC2] dark:text-[#121411]',
    comingSoon: {
      headline: 'Biology dictation is coming soon.',
      description:
        'Speak metabolic pathways, enzyme kinetics, DNA sequences, and biochemical reactions naturally in your lecture notes.',
      chips: [
        '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂',
        <>
          ATP + H<sub>2</sub>O → ADP + P<sub>i</sub>
        </>,
        <>
          v = V<sub>max</sub>[S] / (K<sub>m</sub> + [S])
        </>,
        '5′-ATG-3′ / 3′-TAC-5′',
      ],
      examples: [
        {
          id: 'photosynthesis',
          spoken: 'Photosynthesis overall reaction as an equation.',
          preview: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂',
        },
        {
          id: 'atp-hydrolysis',
          spoken: 'ATP plus water gives ADP plus inorganic phosphate.',
          preview: (
            <>
              ATP + H<sub>2</sub>O → ADP + P<sub>i</sub>
            </>
          ),
        },
        {
          id: 'michaelis-menten',
          spoken: 'Michaelis Menten reaction velocity equation.',
          preview: (
            <>
              v = V<sub>max</sub>[S] / (K<sub>m</sub> + [S])
            </>
          ),
        },
        {
          id: 'dna-strand',
          spoken: 'Complementary DNA strand 5 prime A T G 3 prime.',
          preview: '5′-ATG-3′ / 3′-TAC-5′',
        },
      ],
    },
  },
];

const SUBJECT_BY_ID: Record<SubjectId, SubjectConfig> = {
  chemistry: SUBJECTS[0],
  physics: SUBJECTS[1],
  mathematics: SUBJECTS[2],
  biology: SUBJECTS[3],
};

const EXAMPLE_PROMPTS = [
  {
    id: 'glucose',
    spoken: 'Glucose as a formula.',
    preview: 'C₆H₁₂O₆',
  },
  {
    id: 'calcium-hydroxide',
    spoken: 'Calcium hydroxide as a formula.',
    preview: 'Ca(OH)₂',
  },
  {
    id: 'calcium-equation',
    spoken: 'Calcium oxide plus water equals calcium hydroxide as an equation.',
    preview: 'CaO + H₂O = Ca(OH)₂',
  },
  {
    id: 'mixed-paragraph',
    spoken: 'Today I learnt about sulfuric acid and sulfuric acid as a formula.',
    preview: 'Today I learnt about sulfuric acid and H₂SO₄.',
  },
];

function formatTextWithSubscriptsForPrint(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const subRegex = /([₀₁₂₃₄₅₆₇₈₉]+)/g;
  const subMap: Record<string, string> = {
    '₀': '0',
    '₁': '1',
    '₂': '2',
    '₃': '3',
    '₄': '4',
    '₅': '5',
    '₆': '6',
    '₇': '7',
    '₈': '8',
    '₉': '9',
  };

  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = subRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const digits = match[1].replace(/[₀-₉]/g, (c) => subMap[c] ?? c);
    nodes.push(
      <sub
        key={`sub-${keyCounter++}`}
        className="text-[0.72em] align-baseline relative top-[0.22em]"
      >
        {digits}
      </sub>
    );
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }
  return nodes;
}

const WIDGET_SIZE = 56;
const STATS_POPOVER_WIDTH = 280;
const VIEWPORT_MARGIN = 8;

function clampWidgetPosition(left: number, top: number) {
  if (typeof window === 'undefined') return { left, top };
  const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - WIDGET_SIZE - VIEWPORT_MARGIN);
  const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - WIDGET_SIZE - VIEWPORT_MARGIN);
  return {
    left: Math.min(Math.max(Math.round(left), VIEWPORT_MARGIN), maxLeft),
    top: Math.min(Math.max(Math.round(top), VIEWPORT_MARGIN), maxTop),
  };
}

export function Playground({ editorRef, controllerRef }: PlaygroundProps) {
  const engine = useMemo(() => createSmilesEngine(), []);
  const localTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = editorRef ?? localTextareaRef;

  const [activeSubject, setActiveSubject] = useState<SubjectId>('chemistry');
  const currentSubject = SUBJECT_BY_ID[activeSubject];
  const isChemistryActive = currentSubject.available;
  const [documentText, setDocumentText] = useState('');
  const [appliedExpressions, setAppliedExpressions] = useState<AppliedExpression[]>([]);
  const [undoStack, setUndoStack] = useState<DocumentSnapshot[]>([]);

  const [dictationStatus, setDictationStatus] = useState<DictationStatus>('ready');
  const [speechState, setSpeechState] = useState<
    'idle' | 'starting' | 'listening' | 'stopping'
  >('idle');
  const [, setLiveTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [clarificationQuestion, setClarificationQuestion] = useState('');

  const [health, setHealth] = useState<EngineHealth | null>(null);
  const [copiedMode, setCopiedMode] = useState<'text' | 'latex' | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);

  const [dragPos, setDragPos] = useState<{ left: number; top: number } | null>(null);
  const [isDraggingWidget, setIsDraggingWidget] = useState(false);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originLeft: number;
    originTop: number;
    pointerId: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originLeft: 0,
    originTop: 0,
    pointerId: -1,
  });
  const suppressWidgetClickRef = useRef(false);
  const [showStatsPopover, setShowStatsPopover] = useState(false);
  const [, setProcessingSnippet] = useState('');
  const [dictationStats, setDictationStats] = useState({
    wordsDictated: 0,
    dictationSeconds: 0,
    sessions: 0,
  });
  const [viewport, setViewport] = useState(() =>
    typeof window === 'undefined'
      ? { width: 1280, height: 800 }
      : { width: window.innerWidth, height: window.innerHeight }
  );

  const sessionRef = useRef<ActiveSpeechSession | null>(null);
  const speechStateRef = useRef<'idle' | 'starting' | 'listening' | 'stopping'>('idle');
  const requestSeqRef = useRef(0);
  const selectionRef = useRef<{ start: number; end: number } | null>(null);
  const liveTranscriptRef = useRef('');
  const prefetchTimerRef = useRef<number | null>(null);
  const documentStateRef = useRef<DocumentSnapshot>({
    text: documentText,
    expressions: appliedExpressions,
  });
  documentStateRef.current = {
    text: documentText,
    expressions: appliedExpressions,
  };
  const runInterpretationRef = useRef<
    (rawText: string, mode: 'append' | 'replace-document' | 'load-example') => Promise<void>
  >(async () => {});

  useEffect(() => {
    let active = true;
    engine.checkHealth().then((info) => {
      if (active) setHealth(info);
    });
    return () => {
      active = false;
      if (prefetchTimerRef.current !== null) {
        window.clearTimeout(prefetchTimerRef.current);
      }
      sessionRef.current?.dispose();
    };
  }, [engine]);

  const schedulePrefetch = (transcriptText: string, immediate = false) => {
    if (prefetchTimerRef.current !== null) {
      window.clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }
    const trimmed = transcriptText.trim();
    if (!trimmed || !engine.prefetchText) return;
    const currentDoc = documentStateRef.current;
    const sel = selectionRef.current;
    const isAtDocumentEnd =
      !sel || (sel.start === currentDoc.text.length && sel.end === currentDoc.text.length);
    const continuation = isAtDocumentEnd
      ? getTrailingEquationContinuation(currentDoc.text, trimmed)
      : null;
    const candidate = continuation ? continuation.combinedInput : trimmed;
    if (extractMarkedSpans(candidate).length === 0) return;

    if (immediate) {
      engine.prefetchText(candidate);
      return;
    }
    if (!/(?:formula|equation|सूत्र|समीकरण)[.!?]*$/i.test(trimmed)) return;
    prefetchTimerRef.current = window.setTimeout(() => {
      prefetchTimerRef.current = null;
      engine.prefetchText?.(candidate);
    }, 700);
  };

  const [hasSelection, setHasSelection] = useState(false);

  const latexPreview = useMemo(
    () => unicodeDocumentToLatex(documentText, appliedExpressions),
    [documentText, appliedExpressions]
  );

  const pushUndo = (snapshot: DocumentSnapshot) => {
    setUndoStack((prev) => [...prev.slice(-24), snapshot]);
  };

  const insertDictatedOutput = (
    insertedText: string,
    newExpressions: AppliedExpression[]
  ) => {
    const currentDoc = documentStateRef.current;
    pushUndo(currentDoc);

    const sel = selectionRef.current;
    let nextText: string;
    if (
      sel &&
      sel.start >= 0 &&
      sel.end <= currentDoc.text.length &&
      currentDoc.text.length > 0
    ) {
      const before = currentDoc.text.slice(0, sel.start);
      const after = currentDoc.text.slice(sel.end);
      const needsLeadSpace =
        before.length > 0 && !/[\s(\n]$/.test(before) && !/^[,.;:!?]/.test(insertedText);
      const needsTrailSpace = after.length > 0 && !/^[\s,.;:!?\n)]/.test(after);
      nextText = `${before}${needsLeadSpace ? ' ' : ''}${insertedText}${needsTrailSpace ? ' ' : ''}${after}`;
    } else if (!currentDoc.text.trim()) {
      nextText = insertedText;
    } else {
      const needsSpace = !/[\s\n]$/.test(currentDoc.text);
      nextText = `${currentDoc.text}${needsSpace ? ' ' : ''}${insertedText}`;
    }

    setDocumentText(nextText);
    if (newExpressions.length > 0) {
      setAppliedExpressions((prev) => [...prev, ...newExpressions]);
    }
    selectionRef.current = null;
  };

  const runInterpretation = async (
    rawText: string,
    mode: 'append' | 'replace-document' | 'load-example'
  ) => {
    const seq = ++requestSeqRef.current;
    const initialDoc = documentStateRef.current;
    const sel = selectionRef.current;
    const isAtDocumentEnd =
      !sel || (sel.start === initialDoc.text.length && sel.end === initialDoc.text.length);
    const continuation =
      mode === 'append' && isAtDocumentEnd
        ? getTrailingEquationContinuation(initialDoc.text, rawText)
        : null;

    setDictationStatus('processing');
    setProcessingSnippet(rawText.trim());
    setClarificationQuestion('');
    setStatusMessage('Interpreting scientific notation…');

    try {
      const confirmHandler = async (question: string) =>
        seq === requestSeqRef.current && window.confirm(question);
      let result = await engine.interpretText(
        continuation ? continuation.combinedInput : rawText,
        confirmHandler
      );
      if (seq !== requestSeqRef.current) return;

      let appliedContinuation = Boolean(
        continuation && result.expressions.length > 0 && result.clarifications.length === 0
      );
      if (continuation && !appliedContinuation) {
        result = await engine.interpretText(rawText, confirmHandler);
        if (seq !== requestSeqRef.current) return;
      }

      const currentDoc = documentStateRef.current;
      if (mode === 'append') {
        if (appliedContinuation && continuation) {
          pushUndo(currentDoc);
          setDocumentText(
            `${currentDoc.text.slice(0, continuation.replaceFrom)}${result.outputText}`
          );
          if (result.expressions.length > 0) {
            setAppliedExpressions((prev) => [...prev, ...result.expressions]);
          }
          selectionRef.current = null;
        } else {
          insertDictatedOutput(result.outputText, result.expressions);
        }
      } else if (mode === 'replace-document') {
        if (result.outputText !== currentDoc.text) {
          pushUndo(currentDoc);
          setDocumentText(result.outputText);
        }
        if (result.expressions.length > 0) {
          setAppliedExpressions((prev) => [...prev, ...result.expressions]);
        }
      } else {
        if (currentDoc.text.trim()) {
          pushUndo(currentDoc);
        }
        setDocumentText(result.outputText);
        setAppliedExpressions(result.expressions);
        selectionRef.current = null;
      }

      setProcessingSnippet('');
      setDictationStatus('completed');
      setStatusMessage(result.clarifications.length ? '' : result.statusNote);
    } catch (error) {
      if (seq !== requestSeqRef.current) return;
      setProcessingSnippet('');
      if (mode === 'append') {
        insertDictatedOutput(rawText, []);
        setDictationStatus('completed');
        setClarificationQuestion('Your dictated words were saved. Chemistry conversion failed; review the text before trying again.');
        setStatusMessage('Dictated text saved.');
        return;
      }
      setDictationStatus('error');
      setStatusMessage(
        error instanceof Error
          ? error.message
          : 'Could not interpret this phrase. Your document has not changed.'
      );
    }
  };
  runInterpretationRef.current = runInterpretation;

  const handleMicButtonClick = () => {
    if (dictationStatus === 'processing') return;

    if (speechStateRef.current !== 'idle') {
      schedulePrefetch(liveTranscriptRef.current, true);
      sessionRef.current?.stop();
      return;
    }

    const provider = webSpeechAdapter;
    if (!provider.isSupported()) {
      setDictationStatus('error');
      setStatusMessage(
        'Speech recognition is unavailable in this browser. Open this page in Google Chrome, or type directly into the document.'
      );
      return;
    }

    sessionRef.current?.dispose();
    if (prefetchTimerRef.current !== null) {
      window.clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }
    liveTranscriptRef.current = '';
    setClarificationQuestion('');
    setLiveTranscript('');
    setProcessingSnippet('');

    let nextStateHadError = false;
    let listeningStartedAt: number | null = null;
    let listeningEndedAt: number | null = null;

    try {
      const session = provider.createSession({
        onState: (state) => {
          speechStateRef.current = state;
          setSpeechState(state);
          if (state === 'listening' && listeningStartedAt === null) {
            listeningStartedAt = performance.now();
          } else if ((state === 'stopping' || state === 'idle') && listeningEndedAt === null) {
            listeningEndedAt = performance.now();
          }

          if (state === 'starting' || state === 'listening') {
            setDictationStatus('listening');
          } else if (state === 'idle' && !nextStateHadError) {
            setDictationStatus((curr) => (curr === 'listening' ? 'ready' : curr));
          }
        },
        onMessage: (msg) => {
          setStatusMessage(msg);
          if (/didn.t catch|no speech|without recognized words/i.test(msg)) {
            nextStateHadError = true;
            setStatusMessage("Didn't catch anything. Try again.");
            setDictationStatus('completed');
            return;
          }
          if (
            /blocked|network|could not|unavailable|not support|stopped|without recognized words|disconnected/i.test(
              msg
            )
          ) {
            nextStateHadError = true;
            setDictationStatus('error');
          }
        },
        onTranscript: (text) => {
          liveTranscriptRef.current = text;
          setLiveTranscript(text);
          schedulePrefetch(text, false);
        },
        onComplete: (finalText) => {
          if (prefetchTimerRef.current !== null) {
            window.clearTimeout(prefetchTimerRef.current);
            prefetchTimerRef.current = null;
          }
          liveTranscriptRef.current = '';
          if (!finalText.trim()) {
            setStatusMessage("Didn't catch anything. Try again.");
            setDictationStatus('completed');
            return;
          }
          setLiveTranscript('');
          const words = countSpokenWords(finalText);
          if (words > 0) {
            const endedAt = listeningEndedAt ?? performance.now();
            const elapsedSeconds =
              listeningStartedAt !== null
                ? Math.max(0.5, (endedAt - listeningStartedAt) / 1000)
                : 0;
            setDictationStats((prev) => ({
              wordsDictated: prev.wordsDictated + words,
              dictationSeconds: prev.dictationSeconds + elapsedSeconds,
              sessions: prev.sessions + 1,
            }));
          }
          void runInterpretationRef.current(finalText, 'append');
        },
      });
      sessionRef.current = session;
      session.start();
    } catch (error) {
      setDictationStatus('error');
      setStatusMessage(
        error instanceof Error
          ? error.message
          : 'Could not start microphone dictation.'
      );
    }
  };

  const handleSelectSubject = (nextSubject: SubjectId, focusEditor = false) => {
    if (nextSubject === activeSubject) {
      if (focusEditor && nextSubject === 'chemistry') {
        window.requestAnimationFrame(() => {
          textareaRef.current?.focus({ preventScroll: true });
        });
      }
      return;
    }

    if (prefetchTimerRef.current !== null) {
      window.clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }
    if (speechStateRef.current !== 'idle') {
      sessionRef.current?.stop();
    }
    setShowStatsPopover(false);
    setActiveSubject(nextSubject);

    if (focusEditor && nextSubject === 'chemistry') {
      window.requestAnimationFrame(() => {
        textareaRef.current?.focus({ preventScroll: true });
      });
    }
  };

  useImperativeHandle(controllerRef, () => ({
    focusEditor: () => {
      if (!isChemistryActive) {
        handleSelectSubject('chemistry', true);
        return;
      }
      textareaRef.current?.focus({ preventScroll: true });
    },
    toggleDictation: () => {
      if (!isChemistryActive) {
        handleSelectSubject('chemistry', true);
      }
      handleMicButtonClick();
    },
  }));

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setDocumentText(previous.text);
    setAppliedExpressions(previous.expressions);
    setClarificationQuestion('');
    setStatusMessage('Reverted last change.');
    setDictationStatus('ready');
  };

  const handleClearDocument = () => {
    if (!documentText && appliedExpressions.length === 0) return;
    pushUndo({ text: documentText, expressions: appliedExpressions });
    setDocumentText('');
    setAppliedExpressions([]);
    setClarificationQuestion('');
    setLiveTranscript('');
    setStatusMessage('');
    setDictationStatus('ready');
    textareaRef.current?.focus();
  };

  const handleCopy = async (kind: 'text' | 'latex') => {
    const payload = kind === 'text' ? documentText : latexPreview;
    if (!payload.trim()) return;
    try {
      await navigator.clipboard?.writeText(payload);
      setCopiedMode(kind);
      setTimeout(() => setCopiedMode((curr) => (curr === kind ? null : curr)), 1800);
    } catch {
      setDictationStatus('error');
      setStatusMessage('Clipboard access was blocked by the browser.');
    }
  };

  const handleConvertInline = async () => {
    const range = selectionRef.current;
    if (!range || !hasSelection || isProcessing) return;
    const {start, end} = range;
    const selected = documentText.slice(start, end);
    if (!selected.trim()) return;
    const seq = ++requestSeqRef.current;
    setClarificationQuestion('');
    setStatusMessage('');
    setDictationStatus('processing');
    try {
      const phrase = selected.trim();
      const query = extractMarkedSpans(phrase).length ? phrase : phrase + ' as formula';
      const result = await engine.interpretText(query);
      if (seq !== requestSeqRef.current) return;
      const current = documentStateRef.current;
      if (current.text === documentText && result.expressions.length && !result.clarifications.length) {
        pushUndo(current);
        setDocumentText(documentText.slice(0, start) + selected.replace(phrase, () => result.outputText) + documentText.slice(end));
        setAppliedExpressions(prev => [...prev, ...result.expressions]);
      }
      setDictationStatus('ready');
    } catch {
      if (seq === requestSeqRef.current) {
        setStatusMessage('Could not convert the selection. Please try again.');
        setDictationStatus('error');
      }
    } finally {
      setHasSelection(false);
    }
  };

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      setDragPos((curr) => (curr ? clampWidgetPosition(curr.left, curr.top) : null));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowStatsPopover(false);
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleWidgetPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isChemistryActive) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    suppressWidgetClickRef.current = false;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      pointerId: e.pointerId,
    };
  };

  const handleWidgetPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 4) {
      drag.moved = true;
      setIsDraggingWidget(true);
    }
    if (drag.moved) {
      setDragPos(clampWidgetPosition(drag.originLeft + dx, drag.originTop + dy));
    }
  };

  const finishWidgetDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    setIsDraggingWidget(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag.moved) {
      suppressWidgetClickRef.current = true;
      window.setTimeout(() => {
        suppressWidgetClickRef.current = false;
      }, 120);
    }
  };

  const handleWidgetClick = () => {
    if (!isChemistryActive) return;
    if (suppressWidgetClickRef.current) {
      suppressWidgetClickRef.current = false;
      return;
    }
    if (isProcessing || speechState === 'stopping') return;
    setShowStatsPopover(false);
    handleMicButtonClick();
  };

  const isListening = dictationStatus === 'listening';
  const isProcessing = dictationStatus === 'processing';
  const [showListeningHint, setShowListeningHint] = useState(false);
  useEffect(() => {
    if (speechState !== 'listening') { setShowListeningHint(false); return; }
    setShowListeningHint(true);
    const timer = window.setTimeout(() => setShowListeningHint(false), 2000);
    return () => window.clearTimeout(timer);
  }, [speechState]);
  const showProcessingPanel = speechState === 'stopping' || isProcessing;
  const microphoneHint = isProcessing ? 'Phrasing…' : speechState === 'stopping' ? 'Finishing…' : showListeningHint ? 'Listening' : '';
  const isActiveListening = isListening && !showProcessingPanel;

  const savings = computeDictationSavings(
    dictationStats.wordsDictated,
    dictationStats.dictationSeconds
  );
  const fixedPopoverStyle = dragPos
    ? (() => {
        const left = Math.min(
          Math.max(12, Math.round(dragPos.left + WIDGET_SIZE / 2 - STATS_POPOVER_WIDTH / 2)),
          Math.max(12, viewport.width - STATS_POPOVER_WIDTH - 12)
        );
        return dragPos.top >= 260
          ? { left: `${left}px`, bottom: `${Math.max(12, viewport.height - dragPos.top + 10)}px` }
          : { left: `${left}px`, top: `${dragPos.top + WIDGET_SIZE + 10}px` };
      })()
    : undefined;

  return (
    <section
      id="playground"
      className="py-16 sm:py-24 px-5 sm:px-8 border-t border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08]"
    >
      <div className="max-w-4xl mx-auto space-y-8">
        <Reveal className="space-y-8">
          {/* Top Playground Header + Subject Selector */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 print:hidden">
            <div className="space-y-2.5">
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#20231E] dark:text-[#F2F0E8]">
                Try{' '}
                <span className="inline-block bg-[#D7ED9A] text-[#20231E] px-2 py-0.5 leading-[1.06]">
                  SMILES
                </span>{' '}
                for yourself.
              </h2>
              <p className="text-base sm:text-lg text-[#4E5349] dark:text-[#A8AEA2]">
                Dictate in English. Say “as a formula” or “as an equation” when you want notation.
              </p>
            </div>

            {/* Subject Selector (Neutral Segmented Control) */}
            <div
              role="tablist"
              aria-label="Scientific discipline"
              className="inline-flex flex-wrap sm:flex-nowrap items-center gap-0.5 p-1 rounded-2xl sm:rounded-full bg-[#EFEDE6] border border-[#E3E0D6] dark:bg-[#1A1D18] dark:border-[#F2F0E8]/12 self-start lg:self-auto shrink-0"
            >
              {SUBJECTS.map((subject, idx) => {
                const isSelected = subject.id === activeSubject;
                return (
                  <button
                    key={subject.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    data-soon={!subject.available ? 'true' : undefined}
                    onClick={() => handleSelectSubject(subject.id, subject.available)}
                    onKeyDown={(e) => {
                      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                      e.preventDefault();
                      const nextIdx =
                        e.key === 'ArrowRight'
                          ? (idx + 1) % SUBJECTS.length
                          : (idx - 1 + SUBJECTS.length) % SUBJECTS.length;
                      const nextSubject = SUBJECTS[nextIdx];
                      handleSelectSubject(nextSubject.id, false);
                      const sibling = e.currentTarget.parentElement?.children[nextIdx] as
                        | HTMLButtonElement
                        | undefined;
                      sibling?.focus();
                    }}
                    className={`group inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border border-transparent cursor-pointer transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#20231E] dark:focus-visible:outline-[#D7ED9A] focus-visible:outline-offset-2 ${
                      isSelected
                        ? 'bg-white text-[#20231E] shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-[#262A23] dark:text-[#F2F0E8]'
                        : 'bg-transparent text-[#6B6B66] hover:text-[#20231E] dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${subject.dotClass}`}
                    />
                    <span
                      className={
                        !subject.available && !isSelected
                          ? 'opacity-60 group-hover:opacity-90 transition-opacity'
                          : undefined
                      }
                    >
                      {subject.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Editable Notebook Document Surface */}
          <div className="bg-white dark:bg-[#1A1D18] rounded-[28px] border border-[#20231E]/15 dark:border-[#F2F0E8]/12 shadow-[0_18px_48px_-28px_rgba(32,35,30,0.18)] dark:shadow-[0_18px_48px_-28px_rgba(0,0,0,0.65)] overflow-hidden print:border-0 print:shadow-none print:rounded-none print:bg-white">
            {/* Notebook Header: Document Actions at Top-Left + Label & Engine Status */}
            <div className="px-5 sm:px-7 py-3 border-b border-[#20231E]/[0.07] dark:border-[#F2F0E8]/[0.08] flex flex-wrap items-center justify-between gap-2.5 print:hidden">
              <div
                role="toolbar"
                aria-label="Document actions"
                className="flex items-center gap-1.5 flex-wrap"
              >
                <div className="inline-flex items-center gap-0.5 p-1 rounded-full bg-[#F7F6F0] border border-[#20231E]/10 dark:bg-[#131612] dark:border-[#F2F0E8]/12">
                  <button
                    type="button"
                    onClick={() => void handleCopy('text')}
                    disabled={!isChemistryActive || !documentText.trim()}
                    title={copiedMode === 'text' ? 'Copied text' : 'Copy text'}
                    aria-label="Copy text"
                    className={`group/tool relative inline-flex items-center justify-center w-7 h-7 rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      copiedMode === 'text' && isChemistryActive
                        ? 'bg-[#D7ED9A] text-[#20231E]'
                        : 'text-[#4E5349] hover:text-[#20231E] hover:bg-white dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#262A23]'
                    }`}
                  >
                    {copiedMode === 'text' && isChemistryActive ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-full left-0 mt-1.5 z-20 whitespace-nowrap rounded-md bg-[#20231E] dark:bg-[#F2F0E8] px-2 py-1 font-sans text-[11px] font-medium text-white dark:text-[#121411] opacity-0 transition-opacity group-hover/tool:opacity-100 group-focus-visible/tool:opacity-100"
                    >
                      {copiedMode === 'text' ? 'Copied text' : 'Copy text'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearDocument}
                    disabled={!isChemistryActive || !documentText}
                    title="Clear document"
                    aria-label="Clear document"
                    className="group/tool relative inline-flex items-center justify-center w-7 h-7 rounded-full text-[#4E5349] hover:text-[#20231E] hover:bg-white dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#262A23] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-20 whitespace-nowrap rounded-md bg-[#20231E] dark:bg-[#F2F0E8] px-2 py-1 font-sans text-[11px] font-medium text-white dark:text-[#121411] opacity-0 transition-opacity group-hover/tool:opacity-100 group-focus-visible/tool:opacity-100"
                    >
                      Clear document
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={!isChemistryActive || undoStack.length === 0}
                    title="Undo"
                    aria-label="Undo"
                    className="group/tool relative inline-flex items-center justify-center w-7 h-7 rounded-full text-[#4E5349] hover:text-[#20231E] hover:bg-white dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#262A23] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-20 whitespace-nowrap rounded-md bg-[#20231E] dark:bg-[#F2F0E8] px-2 py-1 font-sans text-[11px] font-medium text-white dark:text-[#121411] opacity-0 transition-opacity group-hover/tool:opacity-100 group-focus-visible/tool:opacity-100"
                    >
                      Undo
                    </span>
                  </button>

                  <span className="h-3.5 w-px bg-[#20231E]/15 dark:bg-[#F2F0E8]/15 mx-0.5" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => void handleCopy('latex')}
                    disabled={!isChemistryActive || !documentText.trim()}
                    title={copiedMode === 'latex' ? 'Copied LaTeX' : 'Copy LaTeX'}
                    aria-label="Copy LaTeX"
                    className={`group/tool relative inline-flex items-center gap-1 h-7 px-2 rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      copiedMode === 'latex' && isChemistryActive
                        ? 'bg-[#D7ED9A] text-[#20231E]'
                        : 'text-[#4E5349] hover:text-[#20231E] hover:bg-white dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#262A23]'
                    }`}
                  >
                    {copiedMode === 'latex' && isChemistryActive ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span className="font-mono text-[10px] font-semibold tracking-tight leading-none">
                      TeX
                    </span>
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-20 whitespace-nowrap rounded-md bg-[#20231E] dark:bg-[#F2F0E8] px-2 py-1 font-sans text-[11px] font-medium text-white dark:text-[#121411] opacity-0 transition-opacity group-hover/tool:opacity-100 group-focus-visible/tool:opacity-100"
                    >
                      {copiedMode === 'latex' ? 'Copied LaTeX' : 'Copy LaTeX'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowExportModal(true)}
                    disabled={!isChemistryActive || !documentText.trim()}
                    title="Export PDF"
                    aria-label="Export PDF"
                    className="group/tool relative inline-flex items-center gap-1 h-7 px-2 rounded-full text-[#4E5349] hover:text-[#20231E] hover:bg-white dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#262A23] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <FileDown className="w-3 h-3" />
                    <span className="font-mono text-[10px] font-semibold tracking-tight leading-none">
                      PDF
                    </span>
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1.5 z-20 whitespace-nowrap rounded-md bg-[#20231E] dark:bg-[#F2F0E8] px-2 py-1 font-sans text-[11px] font-medium text-white dark:text-[#121411] opacity-0 transition-opacity group-hover/tool:opacity-100 group-focus-visible/tool:opacity-100"
                    >
                      Export PDF
                    </span>
                  </button>
                </div>

                {copiedMode && isChemistryActive && (
                  <span className="px-2 py-0.5 rounded-full bg-[#D7ED9A] text-[#20231E] font-mono text-[10px] font-semibold uppercase tracking-[0.06em]">
                    {copiedMode === 'latex' ? 'Copied LaTeX' : 'Copied'}
                  </span>
                )}
              </div>

              <div className="flex items-center flex-wrap gap-2.5">
                {isChemistryActive && hasSelection && !isListening && !isProcessing && (
                  <button
                    type="button"
                    onClick={handleConvertInline}
                    onMouseDown={event => event.preventDefault()}
                    className="smiles-btn-lift inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D7ED9A] hover:bg-[#cde685] text-[#20231E] text-xs font-medium border border-[#20231E]/20"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Convert selection</span>
                  </button>
                )}

                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#4E5349] dark:text-[#A8AEA2]">
                  <span className={`w-2 h-2 rounded-full border ${currentSubject.headerDotClass}`} />
                  <span className="font-semibold text-[#20231E] dark:text-[#F2F0E8]">{currentSubject.notesLabel}</span>
                  <span aria-hidden="true">•</span>
                  {isChemistryActive ? (
                    <span>
                      {health === null
                        ? 'Connecting…'
                        : !health.reachable
                          ? 'Offline'
                          : health.geminiConfigured
                            ? 'Voice engine ready'
                            : 'Basic local mode'}
                    </span>
                  ) : (
                    <span>Coming soon</span>
                  )}
                </div>
              </div>
            </div>

            {/* Spacious Editable Document Field (or Coming Soon Preview for Upcoming Subjects) */}
            <div className="p-6 sm:p-9">
              {isChemistryActive ? (
                <>
                  <textarea
                    ref={textareaRef}
                    value={documentText}
                    onChange={(e) => {
                      setHasSelection(false);
                      setDocumentText(e.target.value);
                      if (dictationStatus === 'completed') {
                        setDictationStatus('ready');
                        setStatusMessage('');
                      }
                      selectionRef.current = {
                        start: e.target.selectionStart ?? e.target.value.length,
                        end: e.target.selectionEnd ?? e.target.value.length,
                      };
                    }}
                    onSelect={(e) => {
                      const target = e.currentTarget;
                      setHasSelection(Boolean(target.value.slice(target.selectionStart, target.selectionEnd).trim()));
                      selectionRef.current = {
                        start: target.selectionStart ?? documentText.length,
                        end: target.selectionEnd ?? documentText.length,
                      };
                    }}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && hasSelection) {
                        e.preventDefault();
                        handleConvertInline();
                      }
                    }}
                    placeholder="Your words will appear here. Try saying something scientific..."
                    aria-label="Scientific dictation document"
                    rows={9}
                    className="w-full min-h-[240px] sm:min-h-[280px] resize-y bg-transparent text-[#20231E] placeholder:text-[#4E5349]/50 dark:text-[#F2F0E8] dark:placeholder:text-[#A8AEA2]/50 text-lg sm:text-[19px] leading-[1.7] tracking-[-0.01em] focus:outline-none print:hidden"
                  />

                  {/* Print-only formatted notebook sheet */}
                  <div className="hidden print:block text-[#20231E] text-lg leading-relaxed whitespace-pre-wrap">
                    {documentText
                      ? formatTextWithSubscriptsForPrint(documentText)
                      : 'Empty note'}
                  </div>
                </>
              ) : (
                <div
                  key={currentSubject.id}
                  role="region"
                  aria-label={`${currentSubject.notesLabel} — Coming soon`}
                  className="smiles-step-enter min-h-[240px] sm:min-h-[280px] flex flex-col justify-between gap-6 print:hidden"
                >
                  <div className="space-y-4 max-w-2xl">
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border font-mono text-[11px] font-semibold uppercase tracking-[0.08em] ${currentSubject.badgeClass}`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#20231E]" />
                      <span>Coming soon</span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] leading-[1.18] text-[#20231E] dark:text-[#F2F0E8]">
                        {currentSubject.comingSoon?.headline}
                      </h3>
                      <p className="text-base sm:text-[17px] leading-[1.6] text-[#4E5349] dark:text-[#A8AEA2]">
                        {currentSubject.comingSoon?.description}
                      </p>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      {currentSubject.comingSoon?.chips.map((chip, idx) => (
                        <span
                          key={idx}
                          className={`smiles-math-output inline-block px-3 py-1 rounded-xl border border-[#20231E]/15 text-sm sm:text-[15px] text-[#20231E] ${currentSubject.highlightClass}`}
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#20231E]/[0.07] dark:border-[#F2F0E8]/[0.08]">
                    <p className="text-xs sm:text-sm text-[#4E5349] dark:text-[#A8AEA2]">
                      Chemistry is live right now — try speaking or typing formulas today.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSelectSubject('chemistry', true)}
                      className="smiles-btn-lift inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D7ED9A] hover:bg-[#cde685] border border-[#20231E]/25 text-xs font-medium text-[#20231E]"
                    >
                      <span>Back to Chemistry Notes</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Non-blocking Clarification or Error Notice */}
            {isChemistryActive && (clarificationQuestion || (dictationStatus === 'error' && statusMessage)) && (
              <div
                role="status"
                aria-live="polite"
                className={`mx-6 sm:mx-8 mb-5 px-4 py-3 rounded-2xl border flex items-start justify-between gap-3 text-sm print:hidden ${
                  dictationStatus === 'error'
                    ? 'bg-[#FDF4F3] border-[#B9382C]/25 text-[#7A271A] dark:bg-[#2A1817] dark:border-[#F07167]/30 dark:text-[#F9C6C2]'
                    : 'bg-[#F7F6F0] border-[#20231E]/15 text-[#20231E] dark:bg-[#131612] dark:border-[#F2F0E8]/15 dark:text-[#F2F0E8]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{clarificationQuestion || statusMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setClarificationQuestion('');
                    if (dictationStatus === 'error') {
                      setDictationStatus('ready');
                      setStatusMessage('');
                    }
                  }}
                  aria-label="Dismiss notice"
                  className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {isChemistryActive && statusMessage && dictationStatus === 'completed' && (
              <div className="px-6 sm:px-8 pb-4 text-xs text-[#4E5349] dark:text-[#A8AEA2] print:hidden">
                {statusMessage}
              </div>
            )}
          </div>
        </Reveal>

        {/* Draggable Circular Dictation Widget (matches Desktop App) */}
        <div className="flex flex-col items-center gap-2.5 pt-1 print:hidden">
          <div className="relative w-14 h-14 flex items-center justify-center">
            {isChemistryActive && showStatsPopover && (
              <div
                role="dialog"
                aria-label="Dictation details"
                style={fixedPopoverStyle}
                className={`${
                  dragPos
                    ? 'fixed z-[46]'
                    : 'absolute bottom-full mb-3 left-1/2 -translate-x-1/2 z-[46]'
                } w-[280px] rounded-2xl bg-white dark:bg-[#1E221B] border border-[#20231E]/20 dark:border-[#F2F0E8]/18 shadow-[0_18px_40px_-18px_rgba(32,35,30,0.28)] dark:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.75)] p-4 text-left space-y-3`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#4E5349] dark:text-[#A8AEA2]">
                    <span className="w-2 h-2 rounded-full bg-[#D7ED9A] border border-[#20231E]/30" />
                    <span>Dictation Details</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {dictationStats.wordsDictated > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDictationStats({
                            wordsDictated: 0,
                            dictationSeconds: 0,
                            sessions: 0,
                          })
                        }
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium text-[#4E5349] hover:text-[#20231E] hover:bg-[#F7F6F0] dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#2A2F26] transition-colors"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowStatsPopover(false)}
                      aria-label="Close dictation details"
                      className="p-1 rounded-full text-[#4E5349] hover:text-[#20231E] hover:bg-[#F7F6F0] dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#2A2F26] transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#F7F6F0] dark:bg-[#131612] border border-[#20231E]/10 dark:border-[#F2F0E8]/12 px-3 py-2.5">
                    <div className="text-[11px] text-[#4E5349] dark:text-[#A8AEA2]">Words dictated</div>
                    <div className="text-xl font-semibold tracking-tight text-[#20231E] dark:text-[#F2F0E8] tabular-nums">
                      {savings.wordsDictated}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#D7ED9A]/55 dark:bg-[#D7ED9A] border border-[#20231E]/15 px-3 py-2.5">
                    <div className="text-[11px] text-[#20231E]/80">Time saved</div>
                    <div className="text-xl font-semibold tracking-tight text-[#20231E] tabular-nums">
                      {formatSecondsCompact(savings.timeSavedSeconds)}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-[#20231E]/10 dark:border-[#F2F0E8]/12 pt-2.5 text-xs text-[#4E5349] dark:text-[#A8AEA2]">
                  <div className="flex items-center justify-between">
                    <span>Avg. speaking speed</span>
                    <span className="font-mono text-[#20231E] dark:text-[#F2F0E8] tabular-nums">
                      {savings.speakingWpm > 0 ? `${savings.speakingWpm} WPM` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Speaking time</span>
                    <span className="font-mono text-[#20231E] dark:text-[#F2F0E8] tabular-nums">
                      {formatSecondsCompact(savings.dictationSeconds)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Est. typing time</span>
                    <span className="font-mono text-[#20231E] dark:text-[#F2F0E8] tabular-nums">
                      {formatSecondsCompact(savings.estimatedTypingSeconds)}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] leading-snug text-[#4E5349] dark:text-[#A8AEA2]">
                  {dictationStats.wordsDictated > 0
                    ? `Measured ${savings.speakingWpm} WPM speaking vs. ${savings.baselineTypingWpm} WPM average typing (${dictationStats.sessions} ${dictationStats.sessions === 1 ? 'dictation' : 'dictations'}).`
                    : 'Single tap to dictate — automatically measures your speaking WPM and time saved.'}
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={!isChemistryActive}
              onPointerDown={handleWidgetPointerDown}
              onPointerMove={handleWidgetPointerMove}
              onPointerUp={finishWidgetDrag}
              onPointerCancel={finishWidgetDrag}
              onClick={handleWidgetClick}
              onContextMenu={(e) => {
                if (!isChemistryActive) return;
                e.preventDefault();
                setShowStatsPopover((prev) => !prev);
              }}
              aria-label={
                !isChemistryActive
                  ? `${currentSubject.label} voice dictation is coming soon`
                  : showProcessingPanel
                    ? 'Finishing dictation'
                    : isActiveListening
                      ? 'Stop dictation (drag to move)'
                      : 'Tap to dictate (drag to move)'
              }
              aria-pressed={isChemistryActive ? isActiveListening : undefined}
              aria-expanded={isChemistryActive ? showStatsPopover : undefined}
              aria-disabled={!isChemistryActive || showProcessingPanel}
              title={
                !isChemistryActive
                  ? `${currentSubject.label} dictation is coming soon`
                  : showProcessingPanel
                    ? 'Finishing dictation…'
                    : isActiveListening
                      ? 'Tap to stop • Drag anywhere'
                      : 'Tap to dictate • Right-click for details • Drag anywhere'
              }
              style={
                isChemistryActive && dragPos
                  ? { left: `${dragPos.left}px`, top: `${dragPos.top}px` }
                  : undefined
              }
              className={`${
                isChemistryActive && dragPos ? 'fixed z-[45]' : 'relative z-10'
              } w-14 h-14 rounded-full bg-white dark:bg-[#1E221B] border-[1.5px] border-[#20231E]/25 dark:border-[#F2F0E8]/25 shadow-[0_4px_12px_rgba(32,35,30,0.16)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.55)] flex items-center justify-center touch-none select-none transition-shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#20231E] dark:focus-visible:outline-[#D7ED9A] focus-visible:outline-offset-2 ${
                !isChemistryActive
                  ? 'opacity-70 cursor-not-allowed'
                  : showProcessingPanel
                    ? 'cursor-wait hover:shadow-[0_8px_20px_rgba(32,35,30,0.22)]'
                    : isDraggingWidget
                      ? 'cursor-grabbing hover:shadow-[0_8px_20px_rgba(32,35,30,0.22)]'
                      : 'cursor-grab hover:shadow-[0_8px_20px_rgba(32,35,30,0.22)]'
              }`}
            >
              {isChemistryActive && microphoneHint && (
                <span role="status" aria-live="polite" className="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black dark:bg-[#F2F0E8] px-3 py-2 text-xs font-medium text-white dark:text-[#121411] shadow-lg">
                  {microphoneHint}
                </span>
              )}
              {isChemistryActive && isActiveListening && (
                <span
                  aria-hidden="true"
                  className="smiles-pulse-ring pointer-events-none absolute -inset-1 rounded-full bg-[#EE5955]/30"
                />
              )}
              <span
                aria-hidden="true"
                className={`relative z-10 w-[68%] h-[68%] rounded-full border flex items-center justify-center transition-colors ${
                  !isChemistryActive
                    ? 'bg-[#D7ED9A]/50 border-[#20231E]/15'
                    : showProcessingPanel
                      ? 'bg-[#D7ED9A] border-[#20231E]/30'
                      : isActiveListening
                        ? 'bg-[#EE5955] border-[#912018]/35'
                        : 'bg-[#D7ED9A] border-[#20231E]/[0.22]'
                }`}
              >
                {isChemistryActive && showProcessingPanel ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#20231E]" />
                ) : (
                  <Mic
                    className={`w-4 h-4 ${
                      !isChemistryActive
                        ? 'text-[#20231E]/50'
                        : isActiveListening
                          ? 'text-white'
                          : 'text-[#20231E]'
                    }`}
                  />
                )}
              </span>
            </button>
          </div>

          <p className="text-xs text-[#4E5349] dark:text-[#A8AEA2] text-center">
            {isChemistryActive ? (
              <>
                Tap to dictate · Drag anywhere ·{' '}
                <button
                  type="button"
                  onClick={() => setShowStatsPopover((prev) => !prev)}
                  className="underline decoration-[#20231E]/30 hover:text-[#20231E] dark:decoration-[#F2F0E8]/30 dark:hover:text-[#F2F0E8] cursor-pointer"
                >
                  Dictation details
                </button>
              </>
            ) : (
              `${currentSubject.label} dictation is coming soon · Select Chemistry above to dictate`
            )}
          </p>
        </div>

        {/* Section 6: Example Prompts ("Try saying...") */}
        <Reveal className="pt-4 space-y-4 print:hidden">
          {isChemistryActive ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold tracking-tight text-[#20231E] dark:text-[#F2F0E8]">
                  Not sure what to say? Try these.
                </h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#4E5349] dark:text-[#A8AEA2]">
                  Try saying… or type directly above
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {EXAMPLE_PROMPTS.map((example) => (
                  <button
                    key={example.id}
                    type="button"
                    onClick={() => void runInterpretation(example.spoken, 'load-example')}
                    className="smiles-btn-lift group text-left bg-white hover:bg-[#F7F6F0] dark:bg-[#1A1D18] dark:hover:bg-[#222620] rounded-2xl border border-[#20231E]/15 hover:border-[#20231E]/35 dark:border-[#F2F0E8]/12 dark:hover:border-[#D7ED9A]/45 px-4 py-3.5 space-y-1.5"
                  >
                    <p className="text-sm text-[#20231E] dark:text-[#F2F0E8] font-medium leading-snug">
                      &ldquo;{example.spoken}&rdquo;
                    </p>
                    <p className="text-xs text-[#4E5349] dark:text-[#A8AEA2] flex items-center gap-1.5">
                      <span className="text-[#20231E]/45 dark:text-[#A8AEA2]">→</span>
                      <span className="smiles-math-output text-sm text-[#20231E] bg-[#D7ED9A]/55 dark:bg-[#D7ED9A] dark:text-[#121411] px-1.5 py-0.5 rounded">
                        {example.preview}
                      </span>
                    </p>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold tracking-tight text-[#20231E] dark:text-[#F2F0E8]">
                  Planned voice examples for {currentSubject.label}.
                </h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#4E5349] dark:text-[#A8AEA2]">
                  Sample prompts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentSubject.comingSoon?.examples.map((example) => (
                  <div
                    key={example.id}
                    className="text-left bg-white/85 dark:bg-[#1A1D18]/90 rounded-2xl border border-[#20231E]/12 dark:border-[#F2F0E8]/12 px-4 py-3.5 space-y-1.5"
                  >
                    <p className="text-sm text-[#20231E] dark:text-[#F2F0E8] font-medium leading-snug">
                      &ldquo;{example.spoken}&rdquo;
                    </p>
                    <p className="text-xs text-[#4E5349] dark:text-[#A8AEA2] flex items-center gap-1.5">
                      <span className="text-[#20231E]/45 dark:text-[#A8AEA2]">→</span>
                      <span
                        className={`smiles-math-output text-sm text-[#20231E] px-1.5 py-0.5 rounded ${currentSubject.highlightClass}`}
                      >
                        {example.preview}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </Reveal>
      </div>

      {/* Minimal Export PDF Preview Modal */}
      {showExportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
          className="fixed inset-0 z-50 bg-[#20231E]/40 dark:bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
        >
          <div className="bg-white dark:bg-[#1A1D18] rounded-3xl border border-[#20231E] dark:border-[#F2F0E8]/20 max-w-lg w-full p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#20231E]/10 dark:border-[#F2F0E8]/12 pb-3.5">
              <h3 id="export-modal-title" className="text-base font-semibold text-[#20231E] dark:text-[#F2F0E8]">
                Export Scientific Note
              </h3>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                aria-label="Close export modal"
                className="p-1.5 rounded-full hover:bg-[#F7F6F0] text-[#4E5349] dark:hover:bg-[#262A23] dark:text-[#A8AEA2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F7F6F0] dark:bg-[#131612] border border-[#20231E]/15 dark:border-[#F2F0E8]/15 p-5 space-y-3">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#4E5349] dark:text-[#A8AEA2]">
                Document Preview
              </div>
              <div className="smiles-math-output text-lg text-[#20231E] dark:text-[#F2F0E8] leading-relaxed whitespace-pre-wrap">
                {formatTextWithSubscriptsForPrint(documentText)}
              </div>
            </div>

            {latexPreview && (
              <div className="space-y-1.5">
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#4E5349] dark:text-[#A8AEA2]">
                  LaTeX
                </div>
                <code className="block text-xs font-mono text-[#20231E] dark:text-[#F2F0E8] bg-[#F7F6F0] dark:bg-[#131612] border border-[#20231E]/15 dark:border-[#F2F0E8]/15 rounded-xl p-3 break-words">
                  {latexPreview}
                </code>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => void handleCopy('latex')}
                className="smiles-btn-lift px-4 py-2.5 rounded-full bg-[#F7F6F0] hover:bg-[#D7ED9A]/50 border border-[#20231E]/15 text-xs font-medium text-[#20231E] dark:bg-[#242821] dark:hover:bg-[#D7ED9A]/20 dark:border-[#F2F0E8]/15 dark:text-[#F2F0E8]"
              >
                {copiedMode === 'latex' ? 'Copied LaTeX' : 'Copy LaTeX'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="smiles-btn-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#20231E] hover:bg-[#32362F] text-white dark:bg-[#D7ED9A] dark:hover:bg-[#e3f4b3] dark:text-[#121411] text-xs font-medium"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
