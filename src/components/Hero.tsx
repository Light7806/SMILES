import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Mic } from 'lucide-react';
import { usePrefersReducedMotion } from '../hooks/useScrollReveal.ts';
import { WindowsGlyph } from './Navbar.tsx';

interface HeroProps {
  onTrySmiles: () => void;
  onDownloadWindows: () => void;
}

type PipelineStage = 1 | 2 | 3 | 4;

interface SpokenToken {
  text: string;
  sourceId?: string;
  isTrigger?: boolean;
}

interface OutputPiece {
  targetId?: string;
  highlight?: boolean;
  chars: Array<{ ch: string; sub?: boolean }>;
}

interface HeroExample {
  id: string;
  label: string;
  spokenTokens: SpokenToken[];
  outputPieces: OutputPiece[];
  isMixedProse?: boolean;
  compactOutput?: boolean;
}


const HERO_EXAMPLES: HeroExample[] = [
  {
    id: 'ca-eq',
    label: 'Equation',
    spokenTokens: [
      { text: 'Calcium oxide', sourceId: 'cao' },
      { text: ' plus ' },
      { text: 'water', sourceId: 'h2o' },
      { text: ' equals ' },
      { text: 'calcium hydroxide', sourceId: 'caoh2' },
      { text: ' ' },
      { text: 'as an equation', isTrigger: true },
    ],
    outputPieces: [
      {
        targetId: 'cao',
        highlight: true,
        chars: [{ ch: 'C' }, { ch: 'a' }, { ch: 'O' }],
      },
      { chars: [{ ch: ' ' }, { ch: '+' }, { ch: ' ' }] },
      {
        targetId: 'h2o',
        highlight: true,
        chars: [{ ch: 'H' }, { ch: '2', sub: true }, { ch: 'O' }],
      },
      { chars: [{ ch: ' ' }, { ch: '=' }, { ch: ' ' }] },
      {
        targetId: 'caoh2',
        highlight: true,
        chars: [
          { ch: 'C' },
          { ch: 'a' },
          { ch: '(' },
          { ch: 'O' },
          { ch: 'H' },
          { ch: ')' },
          { ch: '2', sub: true },
        ],
      },
    ],
  },
  {
    id: 'al-sulfate',
    label: 'Formula',
    spokenTokens: [
      { text: 'Aluminium sulphate', sourceId: 'al2so43' },
      { text: ' ' },
      { text: 'as a formula', isTrigger: true },
    ],
    outputPieces: [
      {
        targetId: 'al2so43',
        highlight: true,
        chars: [
          { ch: 'A' },
          { ch: 'l' },
          { ch: '2', sub: true },
          { ch: '(' },
          { ch: 'S' },
          { ch: 'O' },
          { ch: '4', sub: true },
          { ch: ')' },
          { ch: '3', sub: true },
        ],
      },
    ],
  },
  {
    id: 'mixed-note',
    label: 'Inline note',
    isMixedProse: true,
    spokenTokens: [
      { text: 'Today I learnt about sulfuric acid and ' },
      { text: 'sulfuric acid', sourceId: 'h2so4' },
      { text: ' ' },
      { text: 'as a formula', isTrigger: true },
      { text: '.' },
    ],
    outputPieces: [
      {
        chars: 'Today I learnt about sulfuric acid and '.split('').map((ch) => ({ ch })),
      },
      {
        targetId: 'h2so4',
        highlight: true,
        chars: [
          { ch: 'H' },
          { ch: '2', sub: true },
          { ch: 'S' },
          { ch: 'O' },
          { ch: '4', sub: true },
        ],
      },
      { chars: [{ ch: '.' }] },
    ],
  },
  {
    id: 'raw-eq',
    label: 'Exact notation',
    compactOutput: true,
    spokenTokens: [
      { text: 'C U C L two', sourceId: 'cucl2' },
      { text: ', plus ' },
      { text: 'two N A O H', sourceId: '2naoh' },
      { text: ', yields ' },
      {
        text: 'C U, open parenthesis O H close parenthesis two',
        sourceId: 'cuoh2',
      },
      { text: ', plus ' },
      { text: 'two N A C L', sourceId: '2nacl' },
      { text: ', ' },
      { text: 'as formula', isTrigger: true },
      { text: '.' },
    ],
    outputPieces: [
      {
        targetId: 'cucl2',
        highlight: true,
        chars: [
          { ch: 'C' },
          { ch: 'u' },
          { ch: 'C' },
          { ch: 'l' },
          { ch: '2', sub: true },
        ],
      },
      { chars: [{ ch: ' ' }, { ch: '+' }, { ch: ' ' }] },
      {
        targetId: '2naoh',
        highlight: true,
        chars: [{ ch: '2' }, { ch: 'N' }, { ch: 'a' }, { ch: 'O' }, { ch: 'H' }],
      },
      { chars: [{ ch: ' ' }, { ch: '→' }, { ch: ' ' }] },
      {
        targetId: 'cuoh2',
        highlight: true,
        chars: [
          { ch: 'C' },
          { ch: 'u' },
          { ch: '(' },
          { ch: 'O' },
          { ch: 'H' },
          { ch: ')' },
          { ch: '2', sub: true },
        ],
      },
      { chars: [{ ch: ' ' }, { ch: '+' }, { ch: ' ' }] },
      {
        targetId: '2nacl',
        highlight: true,
        chars: [{ ch: '2' }, { ch: 'N' }, { ch: 'a' }, { ch: 'C' }, { ch: 'l' }],
      },
    ],
  },
];

export function Hero({ onTrySmiles, onDownloadWindows }: HeroProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [stage, setStage] = useState<PipelineStage>(reducedMotion ? 4 : 1);
  const [visibleWordCount, setVisibleWordCount] = useState(99);
  const [typedCharCount, setTypedCharCount] = useState(999);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const conduitRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const [arrowGeom, setArrowGeom] = useState({
    w: 460,
    h: 128,
    inD: 'M 74 6 C 74 52, 114 64, 164 64',
    inTip: 'M 157 59 L 165 64 L 157 69',
    inStartX: 74,
    outD: 'M 296 64 C 346 64, 386 76, 386 122',
    outTip: 'M 381 114 L 386 123 L 391 114',
    outStartX: 296,
    cy: 64,
  });

  const activeExample = HERO_EXAMPLES[activeIndex];

  useLayoutEffect(() => {
    const updateArrows = () => {
      const box = conduitRef.current;
      const pill = pillRef.current;
      if (!box || !pill) return;
      const br = box.getBoundingClientRect();
      const pr = pill.getBoundingClientRect();
      const w = Math.max(240, Math.round(br.width));
      const h = Math.max(88, Math.round(br.height));
      const cy = Math.round(pr.top - br.top + pr.height / 2);
      const pillLeft = Math.round(pr.left - br.left);
      const pillRight = Math.round(pr.right - br.left);

      const inStartX = Math.max(28, Math.round(w * 0.16));
      const inEndX = Math.max(inStartX + 36, pillLeft - 10);
      const outStartX = Math.min(w - 48, pillRight + 10);
      const outEndX = Math.min(w - 28, Math.round(w * 0.84));

      const inCtrlX = Math.round(inStartX + (inEndX - inStartX) * 0.42);
      const inCtrlY = Math.round(cy * 0.85);
      const outCtrlX = Math.round(outStartX + (outEndX - outStartX) * 0.58);
      const outCtrlY = Math.round(cy + (h - cy) * 0.15);

      setArrowGeom({
        w,
        h,
        inD: `M ${inStartX} 6 C ${inStartX} ${inCtrlY}, ${inCtrlX} ${cy}, ${inEndX} ${cy}`,
        inTip: `M ${inEndX - 7} ${cy - 5} L ${inEndX + 1} ${cy} L ${inEndX - 7} ${cy + 5}`,
        inStartX,
        outD: `M ${outStartX} ${cy} C ${outCtrlX} ${cy}, ${outEndX} ${outCtrlY}, ${outEndX} ${h - 6}`,
        outTip: `M ${outEndX - 5} ${h - 14} L ${outEndX} ${h - 5} L ${outEndX + 5} ${h - 14}`,
        outStartX,
        cy,
      });
    };

    updateArrows();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateArrows())
        : null;
    if (ro && conduitRef.current) ro.observe(conduitRef.current);
    window.addEventListener('resize', updateArrows);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateArrows);
    };
  }, []);

  const spokenWords = useMemo(() => {
    const words: Array<{
      word: string;
      sourceId?: string;
      isTrigger?: boolean;
      spaceAfter: boolean;
    }> = [];
    for (const token of activeExample.spokenTokens) {
      const parts = token.text.split(/(\s+)/);
      parts.forEach((part, idx) => {
        if (!part || /^\s+$/.test(part)) return;
        const nextIsSpace =
          idx + 1 < parts.length && /^\s+$/.test(parts[idx + 1]);
        words.push({
          word: part,
          sourceId: token.sourceId,
          isTrigger: token.isTrigger,
          spaceAfter: nextIsSpace,
        });
      });
    }
    return words;
  }, [activeExample]);

  const totalOutputChars = useMemo(
    () => activeExample.outputPieces.reduce((sum, piece) => sum + piece.chars.length, 0),
    [activeExample]
  );

  // Staged choreography: 1 Transcribe -> 2 Detect trigger -> 3 Resolve -> 4 Format & typewriter
  useEffect(() => {
    if (reducedMotion) {
      setStage(4);
      setVisibleWordCount(spokenWords.length);
      setTypedCharCount(totalOutputChars);
      return;
    }

    setStage(1);
    setVisibleWordCount(1);
    setTypedCharCount(0);

    const speakMs = 1100;
    const totalWords = spokenWords.length;
    const wordStepMs = Math.max(34, Math.floor(speakMs / Math.max(totalWords, 1)));
    let currentWords = 1;

    const wordTimer = window.setInterval(() => {
      currentWords += 1;
      if (currentWords >= totalWords) {
        setVisibleWordCount(totalWords);
        window.clearInterval(wordTimer);
      } else {
        setVisibleWordCount(currentWords);
      }
    }, wordStepMs);

    const triggerTimer = window.setTimeout(() => {
      setVisibleWordCount(totalWords);
      window.clearInterval(wordTimer);
      setStage(2);
    }, speakMs + 650);

    const resolveTimer = window.setTimeout(() => {
      setStage(3);
    }, speakMs + 1350);

    let typeTimer: number | undefined;
    const formatTimer = window.setTimeout(() => {
      setStage(4);
      let count = 0;
      const charStep = Math.max(14, Math.floor(420 / Math.max(totalOutputChars, 1)));
      typeTimer = window.setInterval(() => {
        count += 1;
        if (count >= totalOutputChars) {
          setTypedCharCount(totalOutputChars);
          if (typeTimer) window.clearInterval(typeTimer);
        } else {
          setTypedCharCount(count);
        }
      }, charStep);
    }, speakMs + 2800);

    const cycleMs = totalOutputChars > 28 ? 7200 : 6500;
    const nextTimer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_EXAMPLES.length);
    }, cycleMs);

    return () => {
      window.clearInterval(wordTimer);
      if (typeTimer) window.clearInterval(typeTimer);
      window.clearTimeout(triggerTimer);
      window.clearTimeout(resolveTimer);
      window.clearTimeout(formatTimer);
      window.clearTimeout(nextTimer);
    };
  }, [activeIndex, spokenWords, totalOutputChars, reducedMotion]);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 7).toFixed(2)),
      ry: Number((px * 7).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  // Group spoken tokens cleanly while respecting visibleWordCount
  const renderedSpokenGroups = useMemo(() => {
    const visible = spokenWords.slice(0, visibleWordCount);
    const groups: Array<{
      key: string;
      sourceId?: string;
      isTrigger?: boolean;
      text: string;
    }> = [];

    visible.forEach((item, idx) => {
      const pieceText = `${item.word}${item.spaceAfter && idx < visible.length - 1 ? ' ' : ''}`;
      const last = groups[groups.length - 1];
      if (
        last &&
        last.sourceId === item.sourceId &&
        last.isTrigger === item.isTrigger
      ) {
        last.text += pieceText;
      } else {
        // Carry space between groups cleanly
        const prev = idx > 0 ? visible[idx - 1] : null;
        if (last && prev?.spaceAfter && !last.text.endsWith(' ')) {
          if (last.sourceId || last.isTrigger) {
            groups.push({ key: `sp-${idx}`, text: ' ' });
          } else {
            last.text += ' ';
          }
        }
        groups.push({
          key: `g-${idx}`,
          sourceId: item.sourceId,
          isTrigger: item.isTrigger,
          text: pieceText,
        });
      }
    });
    return groups;
  }, [spokenWords, visibleWordCount]);

  // Precompute character offsets so ghost layout and typewriter match identically
  const pieceSlices = useMemo(() => {
    let cursor = 0;
    return activeExample.outputPieces.map((piece) => {
      const start = cursor;
      cursor += piece.chars.length;
      return { piece, start, end: cursor };
    });
  }, [activeExample]);


  return (
    <section
      id="top"
      className="relative overflow-hidden smiles-dot-grid pt-14 pb-20 sm:pt-24 sm:pb-28 px-5 sm:px-8 print:hidden"
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center relative">
        {/* Left Hero Editorial Column */}
        <div className="lg:col-span-6 space-y-8">
          <div className="space-y-5">
            <h1 className="text-5xl sm:text-6xl lg:text-[68px] font-semibold tracking-[-0.03em] leading-[0.95] text-[#20231E] dark:text-[#F2F0E8]">
              Speak{' '}
              <em className="smiles-hero-em smiles-marker-swipe px-1 dark:text-[#121411]">
                science.
              </em>
              <br />
              Not syntax.
            </h1>

            <p className="text-lg sm:text-xl text-[#4E5349] dark:text-[#A8AEA2] leading-relaxed max-w-xl font-normal">
              Turn your voice into perfectly formatted scientific notation. Write
              formulas, equations and scientific notes as naturally as you speak.
            </p>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onTrySmiles}
                className="smiles-btn-lift inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#20231E] hover:bg-[#32362F] text-white dark:bg-[#D7ED9A] dark:hover:bg-[#e3f4b3] dark:text-[#121411] text-sm font-medium tracking-tight"
              >
                <span>Try SMILES</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onDownloadWindows}
                className="smiles-btn-lift inline-flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-transparent hover:bg-[#D7ED9A]/45 dark:hover:bg-[#D7ED9A]/15 text-[#20231E] dark:text-[#F2F0E8] text-sm font-medium tracking-tight border border-[#20231E] dark:border-[#F2F0E8]/35"
              >
                <WindowsGlyph className="w-4 h-4" />
                <span>Download for Windows</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Hero Interactive Pipeline Card with Ambient Lime Glow + 3D Tilt */}
        <div className="lg:col-span-6 relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 rounded-[40px] bg-[radial-gradient(circle_at_55%_45%,rgba(215,237,154,0.42),transparent_68%)] dark:bg-[radial-gradient(circle_at_55%_45%,rgba(215,237,154,0.16),transparent_68%)]"
          />

          <div
            onMouseMove={handleCardMouseMove}
            onMouseLeave={resetTilt}
            style={{
              transform: reducedMotion
                ? undefined
                : `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition:
                tilt.rx === 0 && tilt.ry === 0
                  ? 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'transform 80ms linear',
            }}
            className="relative bg-white dark:bg-[#1A1D18] rounded-2xl border border-[#20231E] dark:border-[#F2F0E8]/20 shadow-[0_24px_48px_-28px_rgba(32,35,30,0.28),0_2px_8px_-2px_rgba(32,35,30,0.08)] dark:shadow-[0_24px_56px_-24px_rgba(0,0,0,0.7)] p-5 sm:p-7"
          >
            {/* Card Header */}
            <div className="flex items-start justify-between gap-4 pb-3.5 border-b border-[#20231E]/15 dark:border-[#F2F0E8]/12">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#F7F6F0] dark:bg-[#121411] border border-[#20231E] dark:border-[#F2F0E8]/25 text-[#20231E] dark:text-[#F2F0E8]">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      stage === 4 ? 'bg-[#6F9E18] dark:bg-[#D7ED9A]' : 'bg-[#20231E] dark:bg-[#F2F0E8]'
                    }`}
                  />
                  <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em]">
                    Spoken to Notation
                  </span>
                </div>
                <div
                  key={`mode-${activeExample.id}`}
                  className="smiles-step-enter font-serif italic text-[28px] leading-tight text-[#20231E] dark:text-[#F2F0E8] pl-0.5"
                >
                  {activeExample.label}
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-1.5" aria-hidden="true">
                {HERO_EXAMPLES.map((example, idx) => (
                  <button
                    key={example.id}
                    type="button"
                    aria-label={`Show ${example.label} example`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeIndex
                        ? 'w-5 bg-[#20231E] dark:bg-[#D7ED9A]'
                        : 'w-1.5 bg-[#20231E]/20 hover:bg-[#20231E]/40 dark:bg-[#F2F0E8]/20 dark:hover:bg-[#F2F0E8]/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Spoken transcript, processing stages and output */}
            <div className="relative pt-4 space-y-5">
              {/* Spoken Transcript Card */}
              <div className="relative z-10 rounded-xl bg-[#F7F6F0] dark:bg-[#131612] p-4 border border-[#20231E]/25 dark:border-[#F2F0E8]/15 space-y-2.5 min-h-[138px] sm:min-h-[144px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#4E5349] dark:text-[#A8AEA2]">
                    <Mic
                      className={`w-3.5 h-3.5 ${
                        stage === 1 ? 'text-[#20231E] dark:text-[#D7ED9A]' : 'text-[#4E5349] dark:text-[#A8AEA2]'
                      }`}
                    />
                    <span>SPOKEN</span>
                  </span>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#4E5349] dark:text-[#A8AEA2]">
                    en-IN
                  </span>
                </div>

                <p className="text-[16px] sm:text-[17px] text-[#20231E] dark:text-[#F2F0E8] leading-relaxed">
                  &ldquo;
                  {renderedSpokenGroups.map((group) => {
                    if (group.isTrigger) {
                      return (
                        <span
                          key={group.key}
                          className={`inline-block rounded px-1.5 py-0.5 font-medium text-[#20231E] underline decoration-[#20231E] decoration-1 underline-offset-[3px] transition-colors duration-200 ${
                            stage >= 2 ? 'bg-[#D7ED9A]' : 'bg-[#D7ED9A]/55 dark:bg-[#D7ED9A]/75'
                          }`}
                        >
                          {group.text}
                        </span>
                      );
                    }
                    if (group.sourceId) {
                      return (
                        <span
                          key={group.key}
                          className={`inline-block rounded px-1 font-medium transition-colors duration-200 ${
                            stage >= 3
                              ? 'bg-[#20231E]/[0.08] text-[#20231E] dark:bg-[#F2F0E8]/12 dark:text-[#F2F0E8]'
                              : 'text-[#20231E] dark:text-[#F2F0E8]'
                          }`}
                        >
                          {group.text}
                        </span>
                      );
                    }
                    return <React.Fragment key={group.key}>{group.text}</React.Fragment>;
                  })}
                  {stage === 1 ? (
                    <span className="inline-block w-[2px] h-4 bg-[#20231E] dark:bg-[#D7ED9A] align-middle ml-1 animate-pulse" />
                  ) : (
                    '”'
                  )}
                </p>
              </div>

              {/* Precision S-curve arrows entering and exiting the waveform processor */}
              <div
                ref={conduitRef}
                className="relative h-28 sm:h-32 !my-2 flex items-center justify-center"
                aria-label="Speech becomes scientific notation"
              >
                <svg
                  key={`flow-${activeExample.id}`}
                  aria-hidden="true"
                  viewBox={`0 0 ${arrowGeom.w} ${arrowGeom.h}`}
                  className="absolute inset-0 h-full w-full pointer-events-none"
                  fill="none"
                >
                  {/* Subtle dotted architectural guide tracks */}
                  <path
                    d={arrowGeom.inD}
                    className="stroke-[#20231E]/15 dark:stroke-[#F2F0E8]/20"
                    strokeWidth="1.25"
                    strokeDasharray="3 4"
                    strokeLinecap="round"
                  />
                  <path
                    d={arrowGeom.outD}
                    className="stroke-[#20231E]/15 dark:stroke-[#F2F0E8]/20"
                    strokeWidth="1.25"
                    strokeDasharray="3 4"
                    strokeLinecap="round"
                  />

                  {/* Incoming speech arrow */}
                  <circle
                    cx={arrowGeom.inStartX}
                    cy={6}
                    r="2.5"
                    className="fill-[#F7F6F0] stroke-[#6F746A] dark:fill-[#1A1D18] dark:stroke-[#9DA396]"
                    strokeWidth="1.5"
                  />
                  <g
                    className="stroke-[#6F746A] dark:stroke-[#9DA396]"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      className="smiles-arrow-draw smiles-arrow-in"
                      pathLength="1"
                      d={arrowGeom.inD}
                    />
                    <path
                      className="smiles-arrow-tip smiles-arrow-in-tip"
                      pathLength="1"
                      d={arrowGeom.inTip}
                    />
                  </g>

                  {/* Outgoing notation arrow */}
                  <circle
                    cx={arrowGeom.outStartX}
                    cy={arrowGeom.cy}
                    r="2.5"
                    className="fill-[#D7ED9A] stroke-[#5E8814] dark:stroke-[#A8D64D]"
                    strokeWidth="1.5"
                  />
                  <g
                    className="stroke-[#5E8814] dark:stroke-[#A8D64D]"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      className="smiles-arrow-draw smiles-arrow-out"
                      pathLength="1"
                      d={arrowGeom.outD}
                    />
                    <path
                      className="smiles-arrow-tip smiles-arrow-out-tip"
                      pathLength="1"
                      d={arrowGeom.outTip}
                    />
                  </g>
                </svg>

                <div
                  ref={pillRef}
                  tabIndex={0}
                  aria-label="Scientific dictation demo"
                  aria-describedby="hero-wave-status"
                  className="group relative z-10 inline-flex h-11 sm:h-12 items-center justify-center gap-1 rounded-full border border-[#20231E]/30 bg-[#D7ED9A] px-4 sm:px-5 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[#6F9E18] focus-visible:ring-offset-4 dark:focus-visible:ring-offset-[#1A1D18]"
                >
                  <span id="hero-wave-status" role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#20231E] dark:bg-[#F2F0E8] px-3 py-2 text-xs font-medium text-white dark:text-[#121411] opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100">
                    Demo: {stage === 1 ? 'Capturing speech' : stage === 2 ? 'Interpreting words' : stage === 3 ? 'Resolving chemistry' : 'Formatting notation'}
                  </span>
                  {[10, 18, 26, 14, 30, 22, 12, 24, 16].map((height, index) => (
                    <span
                      key={index}
                      aria-hidden="true"
                      className="smiles-hero-wave w-[3px] rounded-full bg-[#20231E]"
                      style={{ height, animationDelay: `${index * -0.13}s`, animationPlayState: stage === 2 || stage === 3 ? 'running' : 'paused' }}
                    />
                  ))}
                </div>
              </div>

              {/* Output Box with Stable Layout + Typewriter & Pop-in Subscripts */}
              <div className="relative z-10 rounded-xl bg-white dark:bg-[#131612] p-4 sm:p-5 border border-[#20231E] dark:border-[#F2F0E8]/20 space-y-2.5 min-h-[120px] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#4E5349] dark:text-[#A8AEA2]">
                    OUTPUT
                  </span>
                </div>

                {/* Relative output box containing invisible sizing layout + visible typewriter */}
                <div
                  className={`relative smiles-math-output leading-snug tracking-[-0.015em] ${
                    activeExample.isMixedProse
                      ? 'text-[22px] sm:text-[25px]'
                      : activeExample.compactOutput
                        ? 'text-[20px] sm:text-[22px] font-medium'
                        : 'text-[30px] sm:text-[36px] font-medium'
                  }`}
                >
                  {/* Sizing layer prevents layout shifts during typing */}
                  <div
                    aria-hidden="true"
                    className="opacity-0 select-none pointer-events-none"
                  >
                    {pieceSlices.map(({ piece }, pIdx) => (
                      <span
                        key={pIdx}
                        className={
                          piece.highlight
                            ? 'inline-block px-2 py-0.5 rounded-md'
                            : undefined
                        }
                      >
                        {piece.chars.map((c, cIdx) =>
                          c.sub ? (
                            <sub
                              key={cIdx}
                              className="text-[0.65em] align-baseline relative top-[0.22em]"
                            >
                              {c.ch}
                            </sub>
                          ) : (
                            <React.Fragment key={cIdx}>{c.ch}</React.Fragment>
                          )
                        )}
                      </span>
                    ))}
                  </div>

                  {/* Visible Typewriter / Pending Layer */}
                  <div className="absolute inset-0 flex items-center">
                    {stage < 4 ? (
                      <span className="font-sans text-sm text-[#4E5349]/75 dark:text-[#A8AEA2]/80">
                        {stage === 1
                          ? 'Listening to speech…'
                          : stage === 2
                            ? 'Processing speech…'
                            : 'Preparing notation…'}
                      </span>
                    ) : (
                      <div className="text-[#20231E] dark:text-[#F2F0E8]">
                        {pieceSlices.map(({ piece, start }, pIdx) => {
                          const visibleLen = Math.max(
                            0,
                            Math.min(piece.chars.length, typedCharCount - start)
                          );
                          if (visibleLen === 0) return null;
                          const shownChars = piece.chars.slice(0, visibleLen);

                          return (
                            <span
                              key={pIdx}
                              className={
                                piece.highlight
                                  ? 'inline-block bg-[#D7ED9A] text-[#20231E] px-2 py-0.5 rounded-md'
                                  : undefined
                              }
                            >
                              {shownChars.map((c, cIdx) =>
                                c.sub ? (
                                  <sub
                                    key={cIdx}
                                    className="smiles-sub-pop text-[0.65em] font-semibold align-baseline relative top-[0.22em]"
                                  >
                                    {c.ch}
                                  </sub>
                                ) : (
                                  <React.Fragment key={cIdx}>{c.ch}</React.Fragment>
                                )
                              )}
                            </span>
                          );
                        })}
                        {typedCharCount < totalOutputChars && (
                          <span className="inline-block w-[2px] h-6 bg-[#20231E] dark:bg-[#D7ED9A] align-middle ml-1 animate-pulse" />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
