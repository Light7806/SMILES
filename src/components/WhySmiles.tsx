import React from 'react';
import { Bot, FileText, NotebookPen, Search } from 'lucide-react';
import chatbotImg from '../../images/chatbot.png';
import googleImg from '../../images/google.png';
import notepadImg from '../../images/notepad.png';
import questionPaperImg from '../../images/questionpaper.png';
import { Reveal } from './Reveal.tsx';

interface WhySmilesCard {
  id: string;
  code: string;
  label: string;
  title: string;
  description: React.ReactNode;
  image: string;
  alt: string;
  icon: React.ComponentType<{ className?: string }>;
}

const WHY_SMILES_CARDS: WhySmilesCard[] = [
  {
    id: 'chatbot',
    code: '01',
    label: 'Chatbot',
    title: 'Ask AI with exact chemistry',
    description: (
      <>
        Dictate <span className="smiles-math-output font-medium text-[#20231E] dark:text-[#F2F0E8]">Fe + O₂ → Fe₂O₃</span> directly into ChatGPT or any AI tutor—so you get accurate balancing without fighting keyboard symbols.
      </>
    ),
    image: chatbotImg,
    alt: 'ChatGPT balancing a dictated chemical equation: Fe + O₂ → Fe₂O₃ into 4Fe + 3O₂ → 2Fe₂O₃',
    icon: Bot,
  },
  {
    id: 'google',
    code: '02',
    label: 'Google',
    title: 'Search chemical formulas effortlessly',
    description: (
      <>
        Looking up properties or molar masses shouldn&apos;t mean hunting for subscripts. Say &ldquo;molar mass of&rdquo; and &ldquo;H₂SO₄ as formula&rdquo; to get{' '}
        <span className="font-medium text-[#20231E] dark:text-[#F2F0E8]">98.08 g/mol</span> right away.
      </>
    ),
    image: googleImg,
    alt: 'Google search for Molar mass of H₂SO₄ showing the 98.08 g/mol answer card',
    icon: Search,
  },
  {
    id: 'notepad',
    code: '03',
    label: 'Notepad',
    title: 'Write notes at speaking speed',
    description: (
      <>
        Capture lectures and revision summaries at speaking speed with{' '}
        <span className="smiles-math-output font-medium text-[#20231E] dark:text-[#F2F0E8]">H₂SO₄</span>,{' '}
        <span className="smiles-math-output font-medium text-[#20231E] dark:text-[#F2F0E8]">C₆H₁₂O₆</span>, and{' '}
        <span className="smiles-math-output font-medium text-[#20231E] dark:text-[#F2F0E8]">CaCO₃</span> formatted inline as you go.
      </>
    ),
    image: notepadImg,
    alt: 'Chemistry Notes document with inline formulas H₂SO₄, C₆H₁₂O₆, NaCl, and CaCO₃',
    icon: NotebookPen,
  },
  {
    id: 'question-paper',
    code: '04',
    label: 'Question Paper',
    title: 'Draft question papers in minutes',
    description: (
      <>
        Teachers and tutors can speak full exam questions and multi-step reactions like{' '}
        <span className="smiles-math-output font-medium text-[#20231E] dark:text-[#F2F0E8]">CaCO₃ + H₂SO₄ → CaSO₄ + CO₂ + H₂O</span> straight into Word or Docs in seconds.
      </>
    ),
    image: questionPaperImg,
    alt: 'Word Question Paper with numbered chemistry questions and reaction CaCO₃ + H₂SO₄ → CaSO₄ + CO₂ + H₂O',
    icon: FileText,
  },
];

export function WhySmiles() {
  return (
    <section
      id="why-smiles"
      className="py-20 sm:py-28 px-5 sm:px-8 border-t border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08] print:hidden"
    >
      <div className="max-w-6xl mx-auto space-y-12">
        <Reveal className="max-w-2xl space-y-3">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E5349] dark:text-[#A8AEA2]">
            Everyday workflows
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#20231E] dark:text-[#F2F0E8]">
            Why{' '}
            <span className="inline-block bg-[#D7ED9A] text-[#20231E] px-2 py-0.5 leading-[1.06]">
              SMILES
            </span>
            ?
          </h2>
          <p className="text-base sm:text-lg text-[#4E5349] dark:text-[#A8AEA2] leading-relaxed">
            Speak chemistry anywhere you search, study, ask AI, or prepare exams—clean notation drops straight in without syntax friction.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {WHY_SMILES_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <Reveal key={card.id} delayMs={(idx % 2) * 90}>
                <article className="group h-full bg-white dark:bg-[#1A1D18] rounded-3xl border border-[#20231E]/15 dark:border-[#F2F0E8]/12 p-5 sm:p-6 flex flex-col gap-5 shadow-[0_12px_32px_-22px_rgba(32,35,30,0.16)] dark:shadow-[0_14px_36px_-22px_rgba(0,0,0,0.7)] hover:border-[#20231E]/30 dark:hover:border-[#D7ED9A]/40 transition-colors">
                  {/* Card Label Header */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7F6F0] dark:bg-[#131612] border border-[#20231E]/15 dark:border-[#F2F0E8]/15 text-[#20231E] dark:text-[#F2F0E8]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6F9E18] dark:bg-[#D7ED9A]" />
                      <Icon className="w-3.5 h-3.5 text-[#4E5349] dark:text-[#D7ED9A]" />
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em]">
                        {card.label}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-[#4E5349]/75 dark:text-[#A8AEA2]/75">
                      {card.code}
                    </span>
                  </div>

                  {/* Framed Screenshot Stage */}
                  <div className="relative aspect-[4/3] w-full rounded-2xl bg-white border border-[#20231E]/10 dark:border-[#F2F0E8]/15 overflow-hidden p-2 flex items-center justify-center">
                    <img
                      src={card.image}
                      alt={card.alt}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                  </div>

                  {/* Use-Case Title & Description */}
                  <div className="space-y-1.5 px-0.5">
                    <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[#20231E] dark:text-[#F2F0E8]">
                      {card.title}
                    </h3>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#4E5349] dark:text-[#A8AEA2]">
                      {card.description}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
