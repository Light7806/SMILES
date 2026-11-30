import React from 'react';
import { Mic, PenLine, Sparkles } from 'lucide-react';
import { Reveal } from './Reveal.tsx';

const STEPS = [
  {
    numeral: '1',
    code: '01',
    title: 'Speak naturally',
    description: 'Dictate your chemistry notes in English.',
    icon: Mic,
  },
  {
    numeral: '2',
    code: '02',
    title: 'SMILES understands',
    description:
      'Our specialized scientific interpretation engine recognizes formulas, equations and scientific instructions.',
    icon: Sparkles,
  },
  {
    numeral: '3',
    code: '03',
    title: 'Keep writing',
    description:
      'Get correctly formatted scientific notation without interrupting your workflow.',
    icon: PenLine,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="py-20 sm:py-28 px-5 sm:px-8 border-t border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08] print:hidden"
    >
      <div className="max-w-6xl mx-auto space-y-12">
        <Reveal className="max-w-2xl space-y-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E5349] dark:text-[#A8AEA2]">
            How it works
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#20231E] dark:text-[#F2F0E8]">
            Three quiet steps from voice to clean scientific notes.
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <Reveal key={step.code} delayMs={idx * 90}>
                <div className="h-full bg-white dark:bg-[#1A1D18] rounded-3xl border border-[#20231E]/15 dark:border-[#F2F0E8]/12 p-7 sm:p-8 flex flex-col justify-between gap-8 shadow-[0_10px_28px_-20px_rgba(32,35,30,0.16)] dark:shadow-[0_12px_32px_-20px_rgba(0,0,0,0.65)]">
                  <div className="flex items-start justify-between">
                    <span className="font-serif italic text-6xl sm:text-7xl leading-none text-[#20231E] dark:text-[#D7ED9A] select-none">
                      {step.numeral}
                    </span>
                    <div className="w-10 h-10 rounded-2xl bg-[#F7F6F0] border border-[#20231E]/15 text-[#20231E] dark:bg-[#131612] dark:border-[#F2F0E8]/15 dark:text-[#D7ED9A] flex items-center justify-center">
                      <Icon className="w-4 h-4 stroke-[1.8]" />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xl font-semibold tracking-[-0.015em] text-[#20231E] dark:text-[#F2F0E8]">
                      {step.title}
                    </h3>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#4E5349] dark:text-[#A8AEA2]">
                      {step.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
