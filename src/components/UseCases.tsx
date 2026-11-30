import React, { useEffect, useState } from 'react';
import { ArrowRight, Mic, Sparkles } from 'lucide-react';
import { usePrefersReducedMotion } from '../hooks/useScrollReveal.ts';
import { Reveal } from './Reveal.tsx';

const EXAMPLES = [
  {
    before: 'today we learnt about h two s o four as formula and h two o as formula',
    after: (
      <>
        Today we learnt about <mark>H₂SO₄</mark> and <mark>H₂O</mark>.
      </>
    ),
  },
  {
    before: 'al two s o four three as formula reacts with calcium o h twice as formula',
    after: (
      <>
        <mark>Al₂(SO₄)₃</mark> reacts with <mark>Ca(OH)₂</mark>.
      </>
    ),
  },
];

export function UseCases() {
  const reducedMotion = usePrefersReducedMotion();
  const [showClean, setShowClean] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setShowClean(true);
      return;
    }

    const reveal = window.setTimeout(() => setShowClean(true), 700);
    let cycleReveal: number | undefined;
    const cycle = window.setInterval(() => {
      setShowClean(false);
      cycleReveal = window.setTimeout(() => setShowClean(true), 650);
    }, 4600);

    return () => {
      window.clearTimeout(reveal);
      if (cycleReveal !== undefined) window.clearTimeout(cycleReveal);
      window.clearInterval(cycle);
    };
  }, [reducedMotion]);

  return (
    <section
      id="use-cases"
      className="py-20 sm:py-28 px-5 sm:px-8 bg-[#EEECE3] dark:bg-[#171A15] border-y border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08] print:hidden"
    >
      <div className="max-w-6xl mx-auto space-y-10 sm:space-y-14">
        <Reveal className="max-w-3xl space-y-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E5349] dark:text-[#A8AEA2]">
            See the difference
          </p>
          <h2 className="text-4xl sm:text-6xl font-semibold tracking-[-0.04em] leading-[0.98] text-[#20231E] dark:text-[#F2F0E8]">
            Before and after SMILES.
          </h2>
        </Reveal>

        <Reveal delayMs={80}>
          <div className="relative overflow-hidden rounded-[28px] sm:rounded-[36px] bg-[#FBFAF5] dark:bg-[#121411] border border-[#20231E]/20 dark:border-[#F2F0E8]/15 shadow-[0_24px_70px_-38px_rgba(32,35,30,0.45)] dark:shadow-[0_28px_75px_-35px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between gap-4 px-5 sm:px-8 py-4 border-b border-[#20231E]/12 dark:border-[#F2F0E8]/12 bg-white/55 dark:bg-white/[0.025]">
              <div className="flex items-center gap-2.5 text-[#20231E] dark:text-[#F2F0E8]">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D7ED9A] text-[#20231E]">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-semibold tracking-[-0.01em]">A cleaner scientific note</span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-[#6F746A] dark:text-[#A8AEA2]">
                Live formatting
              </span>
            </div>

            <div className="relative px-5 py-7 sm:px-10 sm:py-11">
              <div aria-hidden="true" className="absolute left-9 sm:left-[4.5rem] top-0 bottom-0 w-px bg-[#D77468]/25 dark:bg-[#D77468]/20" />
              <div aria-hidden="true" className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_51px,rgba(32,35,30,0.055)_52px)] dark:bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_51px,rgba(242,240,232,0.045)_52px)]" />

              <div className="relative space-y-7 sm:space-y-9">
                {EXAMPLES.map((example, index) => (
                  <div
                    key={example.before}
                    className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.82fr)_52px_minmax(0,1.18fr)] items-stretch gap-3 lg:gap-5"
                  >
                    <div className="rounded-2xl border border-[#B9382C]/16 bg-[#FFF8F6]/90 dark:bg-[#271817]/80 dark:border-[#F07167]/20 px-5 py-5 sm:px-6 sm:py-6">
                      <div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#A2473E] dark:text-[#F48A82]">
                        <Mic className="h-3.5 w-3.5" />
                        Generic dictation
                      </div>
                      <p className="font-mono text-[15px] sm:text-[17px] leading-relaxed text-[#73342E] dark:text-[#F3BBB6]">
                        “{example.before}”
                      </p>
                    </div>

                    <div className="flex items-center justify-center py-1 lg:py-0">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-full border border-[#20231E]/15 bg-[#D7ED9A] text-[#20231E] transition-all duration-500 ${showClean ? 'scale-100 opacity-100' : 'scale-75 opacity-35'}`}>
                        <ArrowRight className="h-4 w-4 rotate-90 lg:rotate-0" />
                      </div>
                    </div>

                    <div className={`rounded-2xl border border-[#20231E]/18 bg-white/95 dark:bg-[#1A1D18]/95 dark:border-[#F2F0E8]/14 px-5 py-5 sm:px-7 sm:py-6 transition-all duration-700 ${showClean ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-35'}`} style={{ transitionDelay: `${index * 130}ms` }}>
                      <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#5E7F1C] dark:text-[#D7ED9A]">
                        With SMILES
                      </div>
                      <p className="smiles-math-output text-[23px] sm:text-[30px] leading-snug tracking-[-0.025em] text-[#20231E] dark:text-[#F2F0E8] [&_mark]:inline-block [&_mark]:rounded-md [&_mark]:bg-[#D7ED9A] [&_mark]:px-1.5 [&_mark]:py-0.5 [&_mark]:font-medium [&_mark]:text-[#20231E]">
                        {example.after}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
