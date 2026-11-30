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

interface UseCaseItem {
  title: string;
  description: string;
  before: string;
  afterParts: Array<{ text: string; highlight?: boolean }>;
  icon: React.ComponentType<{ className?: string }>;
}

const USE_CASES: UseCaseItem[] = [
  {
    title: 'Lecture notes',
    description: 'Capture mixed prose and chemical formulas at speaking speed.',
    before: 'today we learnt about h two s o four and h two o',
    afterParts: [
      { text: 'Today we learnt about ' },
      { text: 'H₂SO₄', highlight: true },
      { text: ' and ' },
      { text: 'H₂O', highlight: true },
    ],
    icon: BookOpen,
  },
  {
    title: 'Chemistry assignments',
    description: 'Dictate salts and nested polyatomic groups without shortcut fatigue.',
    before: 'Al 2 SO 4 3 plus Ca OH twice',
    afterParts: [
      { text: 'Al₂(SO₄)₃', highlight: true },
      { text: ' + ' },
      { text: 'Ca(OH)₂', highlight: true },
    ],
    icon: FlaskConical,
  },
  {
    title: 'Scientific reports',
    description: 'Keep hydrated reagents and stoichiometric equations clean in lab write-ups.',
    before: 'copper sulfate dot five h two o',
    afterParts: [{ text: 'CuSO₄·5H₂O', highlight: true }],
    icon: FileText,
  },
  {
    title: 'Exam preparation',
    description: 'Build fast revision sheets with balanced or dictated equations.',
    before: 'CaO plus H2O equals Ca OH 2',
    afterParts: [
      { text: 'CaO', highlight: true },
      { text: ' + ' },
      { text: 'H₂O', highlight: true },
      { text: ' = ' },
      { text: 'Ca(OH)₂', highlight: true },
    ],
    icon: GraduationCap,
  },
  {
    title: 'Research documentation',
    description: 'Move seamlessly between voice notes and LaTeX-ready notation.',
    before: 'K4 Fe CN 6 dot 3 H2O',
    afterParts: [{ text: 'K₄[Fe(CN)₆]·3H₂O', highlight: true }],
    icon: Microscope,
  },
  {
    title: 'Online doubt explanations',
    description: 'Write crystal-clear reactions quickly when helping students or peers.',
    before: 'FeCl3 + NaOH gives Fe OH 3 + NaCl',
    afterParts: [
      { text: 'FeCl₃', highlight: true },
      { text: ' + ' },
      { text: 'NaOH', highlight: true },
      { text: ' → ' },
      { text: 'Fe(OH)₃', highlight: true },
      { text: ' + ' },
      { text: 'NaCl', highlight: true },
    ],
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
        <Reveal className="max-w-2xl space-y-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E5349] dark:text-[#A8AEA2]">
            Use cases • Before &amp; After
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#20231E] dark:text-[#F2F0E8]">
            Leave messy syntax behind across everyday scientific writing.
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {USE_CASES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delayMs={(idx % 2) * 80}>
                <div className="h-full bg-white dark:bg-[#1A1D18] rounded-3xl border border-[#20231E]/15 dark:border-[#F2F0E8]/12 p-6 sm:p-7 space-y-5 shadow-[0_10px_28px_-22px_rgba(32,35,30,0.14)] dark:shadow-[0_12px_32px_-22px_rgba(0,0,0,0.65)]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold tracking-[-0.01em] text-[#20231E] dark:text-[#F2F0E8]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#4E5349] dark:text-[#A8AEA2] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-[#F7F6F0] border border-[#20231E]/10 text-[#20231E] dark:bg-[#131612] dark:border-[#F2F0E8]/15 dark:text-[#D7ED9A] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 stroke-[1.8]" />
                    </div>
                  </div>

                  {/* Before vs After Comparison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded-xl bg-[#FDF4F3] border border-[#B9382C]/20 dark:bg-[#2A1817] dark:border-[#F07167]/30 p-3 space-y-1">
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#B9382C] dark:text-[#F48A82]">
                        Generic dictation
                      </div>
                      <p className="font-mono text-xs text-[#7A271A] dark:text-[#F9C6C2] line-through decoration-[#B9382C]/70 dark:decoration-[#F48A82]/70 break-words">
                        {item.before}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#F7F6F0] border border-[#20231E]/20 dark:bg-[#131612] dark:border-[#F2F0E8]/15 p-3 space-y-1">
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#4E5349] dark:text-[#A8AEA2]">
                        With SMILES
                      </div>
                      <p className="smiles-math-output text-[15px] text-[#20231E] dark:text-[#F2F0E8] leading-snug break-words">
                        {item.afterParts.map((part, partIdx) =>
                          part.highlight ? (
                            <span
                              key={partIdx}
                              className="inline-block bg-[#D7ED9A] text-[#20231E] px-1.5 py-0.5 rounded font-medium"
                            >
                              {part.text}
                            </span>
                          ) : (
                            <React.Fragment key={partIdx}>{part.text}</React.Fragment>
                          )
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
