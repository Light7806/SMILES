import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Mic, X } from 'lucide-react';
import { usePrefersReducedMotion } from '../hooks/useScrollReveal.ts';
import { WindowsGlyph } from './Navbar.tsx';
import { Reveal } from './Reveal.tsx';

const TYPED_DEMO_SEQUENCE = [
  'Today I learnt about sulfuric acid and ',
  'H₂SO₄',
  '.',
];

export function DesktopShowcase() {
  const [downloadAvailable,setDownloadAvailable]=useState(false);
  useEffect(()=>{fetch('/api/desktop').then(r=>r.json()).then(d=>setDownloadAvailable(d.available)).catch(()=>{});},[]);
  const reducedMotion = usePrefersReducedMotion();
  const [widgetExpanded, setWidgetExpanded] = useState(true);
  const [showDownloadNotice, setShowDownloadNotice] = useState(false);
  const [typedLength, setTypedLength] = useState(
    reducedMotion ? TYPED_DEMO_SEQUENCE.join('').length : 40
  );

  const fullTypedSentence = TYPED_DEMO_SEQUENCE.join('');

  useEffect(() => {
    if (reducedMotion) {
      setTypedLength(fullTypedSentence.length);
      return;
    }

    let current = 40;
    const timer = window.setInterval(() => {
      current += 1;
      if (current > fullTypedSentence.length + 14) {
        current = 38;
      }
      setTypedLength(Math.min(current, fullTypedSentence.length));
    }, 130);

    return () => window.clearInterval(timer);
  }, [fullTypedSentence.length, reducedMotion]);

  const prefixText = fullTypedSentence.slice(
    0,
    Math.min(typedLength, TYPED_DEMO_SEQUENCE[0].length)
  );
  const formulaTyped =
    typedLength > TYPED_DEMO_SEQUENCE[0].length
      ? fullTypedSentence.slice(
          TYPED_DEMO_SEQUENCE[0].length,
          Math.min(
            typedLength,
            TYPED_DEMO_SEQUENCE[0].length + TYPED_DEMO_SEQUENCE[1].length
          )
        )
      : '';
  const suffixTyped =
    typedLength >=
    TYPED_DEMO_SEQUENCE[0].length + TYPED_DEMO_SEQUENCE[1].length
      ? '.'
      : '';

  return (
    <section
      id="download"
      className="py-20 sm:py-28 px-5 sm:px-8 bg-[#DDE8D5]/75 dark:bg-[#161A14] border-y border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08] print:hidden"
    >
      <Reveal className="max-w-6xl mx-auto space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E5349] dark:text-[#A8AEA2]">
              Works anywhere • Windows Desktop Preview
            </p>
            <h2 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#20231E] dark:text-[#F2F0E8]">
              Science, wherever you write.
            </h2>
            <p className="text-base sm:text-lg text-[#4E5349] dark:text-[#A8AEA2] leading-relaxed">
              From your lecture notes to your assignments, SMILES brings
              scientific dictation directly into Word, Google Docs, and your
              existing workflow.
            </p>
          </div>

          {/* Download Metadata & Honest Coming Soon CTA */}
          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#4E5349] dark:text-[#A8AEA2]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#20231E]/15 text-[#20231E] dark:bg-[#1F241C] dark:border-[#F2F0E8]/15 dark:text-[#F2F0E8]">
                <WindowsGlyph className="w-3 h-3" />
                <span>Windows 10 / 11 (x64)</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/75 border border-[#20231E]/10 dark:bg-[#1F241C]/85 dark:border-[#F2F0E8]/12">
                {downloadAvailable ? 'v0.1.5 Windows installer' : 'v0.1.5 • Preview coming soon'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => downloadAvailable ? window.location.assign('/downloads/SMILES-Setup.exe') : setShowDownloadNotice(true)}
              className="smiles-btn-lift inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-transparent hover:bg-[#D7ED9A] dark:hover:bg-[#D7ED9A]/15 text-[#20231E] dark:text-[#F2F0E8] text-sm font-medium tracking-tight border border-[#20231E] dark:border-[#F2F0E8]/35"
            >
              <WindowsGlyph className="w-4 h-4" />
              <span>Download for Windows</span>
            </button>

            <a
              href="#playground"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#20231E] hover:text-[#4E5349] dark:text-[#D7ED9A] dark:hover:text-[#e3f4b3] underline underline-offset-4 transition-colors"
            >
              <span>No Windows? Try the web playground</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <p className="text-sm text-[#4E5349] dark:text-[#A8AEA2]">
          Click any text field, dictate your chemistry, and SMILES inserts formatted notation directly into your active app—with Copy as a fallback.
        </p>
        {showDownloadNotice && (
          <div className="rounded-2xl bg-white dark:bg-[#1A1D18] border border-[#20231E] dark:border-[#F2F0E8]/20 px-5 py-4 flex items-start justify-between gap-4 text-sm text-[#20231E] dark:text-[#F2F0E8]">
            <p className="leading-relaxed">
              The Windows desktop assistant (v0.1.5 preview) is not packaged for public download on this server yet. You can test the live scientific
              dictation engine right now in the{' '}
              <a
                href="#playground"
                className="underline underline-offset-4 font-medium hover:text-[#4E5349] dark:hover:text-[#D7ED9A]"
              >
                browser playground
              </a>
              .
            </p>
            <button
              type="button"
              onClick={() => setShowDownloadNotice(false)}
              aria-label="Close download notice"
              className="p-1 rounded-lg text-[#4E5349] hover:text-[#20231E] hover:bg-[#F7F6F0] dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#262A23]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Realistic HTML/CSS Windows Desktop & Mock Word/Docs Window */}
        <div className="relative rounded-[28px] bg-[#E8E7E0] dark:bg-[#111410] border border-[#20231E] dark:border-[#F2F0E8]/20 shadow-[0_24px_60px_-28px_rgba(32,35,30,0.28)] dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.75)] overflow-hidden">
          <div className="p-4 sm:p-8 min-h-[400px] sm:min-h-[440px] relative flex flex-col justify-between bg-gradient-to-b from-[#ECECE4] to-[#E3E4DA] dark:from-[#1B2019] dark:to-[#131712]">
            {/* Open Mock Word / Docs Window */}
            <div className="bg-white dark:bg-[#1A1D18] rounded-2xl border border-[#20231E]/20 dark:border-[#F2F0E8]/15 shadow-sm max-w-4xl w-full overflow-hidden">
              <div className="h-10 px-4 border-b border-[#20231E]/10 dark:border-[#F2F0E8]/10 bg-[#F7F6F0] dark:bg-[#131612] flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-xs text-[#4E5349] dark:text-[#A8AEA2] font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D7ED9A] border border-[#20231E]/30" />
                  <span>Chemistry_Lecture_Notes — Word / Google Docs</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[#4E5349] dark:text-[#A8AEA2]" aria-hidden="true">
                  <span>—</span>
                  <span>□</span>
                  <span>×</span>
                </div>
              </div>

              {/* Minimal Docs Toolbar */}
              <div
                aria-hidden="true"
                className="px-6 py-2 border-b border-[#20231E]/[0.07] dark:border-[#F2F0E8]/[0.08] bg-white dark:bg-[#1A1D18] flex items-center gap-4 text-[11px] font-mono text-[#4E5349] dark:text-[#A8AEA2]"
              >
                <span>File</span>
                <span>Edit</span>
                <span>Insert</span>
                <span className="px-1.5 py-0.5 rounded bg-[#F7F6F0] text-[#20231E] dark:bg-[#242821] dark:text-[#F2F0E8]">
                  Normal text
                </span>
              </div>

              {/* Document Page with Live Typing Formula */}
              <div className="p-6 sm:p-10 space-y-4 text-[#20231E] dark:text-[#F2F0E8]">
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#4E5349] dark:text-[#A8AEA2]">
                  Inorganic Reaction Notes
                </div>
                <p className="text-base sm:text-lg leading-relaxed text-[#20231E] dark:text-[#F2F0E8]">
                  When quicklime reacts with water, slaked lime forms cleanly:
                </p>
                <p className="smiles-math-output text-2xl sm:text-3xl font-medium tracking-tight text-[#20231E] dark:text-[#F2F0E8] py-1">
                  CaO + H<sub className="text-[0.62em] align-baseline relative top-[0.22em]">2</sub>O = Ca(OH)
                  <sub className="text-[0.62em] align-baseline relative top-[0.22em]">2</sub>
                </p>
                <p className="text-base sm:text-lg leading-relaxed text-[#20231E] dark:text-[#F2F0E8] min-h-[34px]">
                  <span>{prefixText}</span>
                  {formulaTyped && (
                    <span className="smiles-math-output font-semibold bg-[#D7ED9A] text-[#20231E] px-1.5 py-0.5 rounded">
                      {Array.from(formulaTyped).map((ch, idx) =>
                        ch === '₂' || ch === '₄' ? (
                          <sub
                            key={idx}
                            className="text-[0.65em] align-baseline relative top-[0.22em]"
                          >
                            {ch === '₂' ? '2' : '4'}
                          </sub>
                        ) : (
                          <React.Fragment key={idx}>{ch}</React.Fragment>
                        )
                      )}
                    </span>
                  )}
                  <span>{suffixTyped}</span>
                  <span className="inline-block w-[2px] h-5 bg-[#20231E] dark:bg-[#D7ED9A] align-middle ml-1 animate-pulse" />
                </p>
              </div>
            </div>

            {/* Floating SMILES Widget near right edge */}
            <div className="mt-6 sm:mt-0 sm:absolute sm:right-6 sm:bottom-16 flex flex-col items-end gap-2.5 z-10">
              {widgetExpanded && (
                <div className="inline-flex items-center gap-3.5 px-4 py-2.5 rounded-full bg-[#20231E] text-white shadow-[0_14px_34px_-12px_rgba(32,35,30,0.45)] border border-white/10 dark:border-[#F2F0E8]/20">
                  <span className="w-2 h-2 rounded-full bg-[#D7ED9A] animate-pulse" />
                  <div className="flex items-end gap-[3px] h-4" aria-hidden="true">
                    <span className="w-[2.5px] rounded-full bg-[#D7ED9A] smiles-wave-bar-1" />
                    <span className="w-[2.5px] rounded-full bg-white smiles-wave-bar-3" />
                    <span className="w-[2.5px] rounded-full bg-[#D7ED9A] smiles-wave-bar-2" />
                    <span className="w-[2.5px] rounded-full bg-white smiles-wave-bar-4" />
                    <span className="w-[2.5px] rounded-full bg-[#D7ED9A] smiles-wave-bar-1" />
                  </div>
                  <span className="text-xs font-medium tracking-tight text-white/95">
                    Listening in active window…
                  </span>
                  <button
                    type="button"
                    onClick={() => setWidgetExpanded(false)}
                    className="ml-1 w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs transition-colors"
                    title="Collapse preview pill"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setWidgetExpanded((prev) => !prev)}
                aria-label="Toggle floating SMILES desktop widget preview"
                className="smiles-btn-lift group inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#20231E] hover:bg-[#32362F] text-white shadow-[0_10px_28px_-10px_rgba(32,35,30,0.5)] border border-white/20 dark:border-[#F2F0E8]/25"
                title="Click to preview widget expansion"
              >
                {widgetExpanded ? (
                  <Mic className="w-4 h-4 text-[#D7ED9A]" />
                ) : (
                  <span className="text-lg font-bold tracking-tight text-white leading-none">
                    s<span className="text-[#D7ED9A]">.</span>
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Minimal Windows Taskbar */}
          <div className="h-11 px-5 bg-[#F7F6F0] dark:bg-[#131612] border-t border-[#20231E]/15 dark:border-[#F2F0E8]/15 flex items-center justify-between text-[11px] text-[#4E5349] dark:text-[#A8AEA2]">
            <div className="flex items-center gap-3">
              <WindowsGlyph className="w-3.5 h-3.5 text-[#20231E] dark:text-[#F2F0E8]" />
              <span className="hidden sm:inline font-medium text-[#20231E] dark:text-[#F2F0E8]">
                Interactive preview — click the floating &ldquo;s.&rdquo; button
              </span>
            </div>
            <div className="flex items-center gap-4 font-mono">
              <span>ENG IN</span>
              <span>14:30</span>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
