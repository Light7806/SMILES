import React from 'react';
import {
  BookOpen,
  FileText,
  FlaskConical,
  GraduationCap,
  MessageSquareText,
  Microscope,
} from 'lucide-react';
import { Reveal } from './Reveal.tsx';

const ROADMAP = [
  { name: 'Chemistry', live: true },
  { name: 'Calculus', live: false },
  { name: 'Physics', live: false },
  { name: 'Biology', live: false },
];

const USE_CASES = [
  {
    title: 'Lecture notes',
    description: 'Capture mixed prose and chemical formulas at speaking speed.',
    before: 'today we learnt about H2 SO4 and H2O',
    afterPrefix: 'Today we learnt about ',
    afterFormula: 'H₂SO₄',
    afterMid: ' and ',
    afterFormula2: 'H₂O',
    icon: BookOpen,
  },
  {
    title: 'Chemistry assignments',
    description: 'Dictate salts and nested polyatomic groups without shortcut fatigue.',
    before: 'Al 2 SO 4 3 plus Ca OH twice',
    afterFormula: 'Al₂(SO₄)₃ + Ca(OH)₂',
    icon: FlaskConical,
  },
  {
    title: 'Scientific reports',
    description: 'Keep hydrated reagents and stoichiometric equations clean in lab write-ups.',
    before: 'copper sulfate dot five h two o',
    afterFormula: 'CuSO₄·5H₂O',
    icon: FileText,
  },
  {
    title: 'Exam preparation',
    description: 'Build fast revision sheets with balanced or dictated equations.',
    before: 'CaO plus H2O equals Ca OH 2',
    afterFormula: 'CaO + H₂O = Ca(OH)₂',
    icon: GraduationCap,
  },
  {
    title: 'Research documentation',
    description: 'Move seamlessly between voice notes and LaTeX-ready notation.',
    before: 'K4 Fe CN 6 dot 3 H2O',
    afterFormula: 'K₄[Fe(CN)₆]·3H₂O',
    icon: Microscope,
  },
  {
    title: 'Online doubt explanations',
    description: 'Write crystal-clear reactions quickly when helping students or peers.',
    before: 'FeCl3 + NaOH gives Fe OH 3 + NaCl',
    afterFormula: 'FeCl₃ + NaOH → Fe(OH)₃ + NaCl',
    icon: MessageSquareText,
  },
];

export function UseCases() {
  return (
    <section
      id="use-cases"
      className="py-20 sm:py-28 px-5 sm:px-8 print:hidden"
    >
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Roadmap Strip */}
        <Reveal>
          <div className="rounded-2xl bg-white border border-[#20231E]/15 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E5349]">
              Subject Roadmap
            </span>
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              {ROADMAP.map((item, idx) => (
                <React.Fragment key={item.name}>
                  <span
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${
                      item.live
                        ? 'bg-[#D7ED9A] border-[#20231E]/40 text-[#20231E]'
                        : 'bg-[#F7F6F0] border-[#20231E]/10 text-[#4E5349]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.live
                          ? 'bg-[#20231E]'
                          : 'border border-[#4E5349]/60 bg-transparent'
                      }`}
                    />
                    <span>{item.name}</span>
                    {item.live && (
                      <span className="font-mono text-[10px] uppercase tracking-wider">
                        live
                      </span>
                    )}
                  </span>
                  {idx < ROADMAP.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="text-xs font-mono text-[#4E5349]/60"
                    >
                      →
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal className="max-w-2xl space-y-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E5349]">
            Use cases • Before &amp; After
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#20231E]">
            Leave messy syntax behind across everyday scientific writing.
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {USE_CASES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delayMs={(idx % 2) * 80}>
                <div className="h-full bg-white rounded-3xl border border-[#20231E]/15 p-6 sm:p-7 space-y-5 shadow-[0_10px_28px_-22px_rgba(32,35,30,0.14)]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold tracking-[-0.01em] text-[#20231E]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#4E5349] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-[#F7F6F0] border border-[#20231E]/10 flex items-center justify-center text-[#20231E] shrink-0">
                      <Icon className="w-4 h-4 stroke-[1.8]" />
                    </div>
                  </div>

                  {/* Before vs After Comparison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded-xl bg-[#FDF4F3] border border-[#B9382C]/20 p-3 space-y-1">
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#B9382C]">
                        Generic dictation
                      </div>
                      <p className="font-mono text-xs text-[#7A271A] line-through decoration-[#B9382C]/70 break-words">
                        {item.before}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#F7F6F0] border border-[#20231E]/20 p-3 space-y-1">
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#4E5349]">
                        With SMILES
                      </div>
                      <p className="smiles-math-output text-[15px] text-[#20231E] leading-snug break-words">
                        {item.afterPrefix && <span>{item.afterPrefix}</span>}
                        <span className="bg-[#D7ED9A] px-1.5 py-0.5 rounded font-medium">
                          {item.afterFormula}
                        </span>
                        {item.afterMid && <span>{item.afterMid}</span>}
                        {item.afterFormula2 && (
                          <span className="bg-[#D7ED9A] px-1.5 py-0.5 rounded font-medium">
                            {item.afterFormula2}
                          </span>
                        )}
                      </p>
                    </div>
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
