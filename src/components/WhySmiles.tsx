import React from 'react';
import chatbotImg from '../../images/chatbot.png';
import googleImg from '../../images/google.png';
import notepadImg from '../../images/notepad.png';
import questionPaperImg from '../../images/questionpaper.png';
import { Reveal } from './Reveal.tsx';

interface FloatingUseCase {
  id: string;
  title: string;
  image: string;
  alt: string;
  desktopClass: string;
}

const FLOATING_CARDS: FloatingUseCase[] = [
  {
    id: 'chatbot',
    title: 'Ask AI with exact chemistry',
    image: chatbotImg,
    alt: 'ChatGPT balancing Fe + O₂ → Fe₂O₃',
    desktopClass:
      'top-0 left-[10%] lg:left-[13%] -rotate-2',
  },
  {
    id: 'google',
    title: 'Search chemical formulas effortlessly',
    image: googleImg,
    alt: 'Google search for Molar mass of H₂SO₄',
    desktopClass:
      'top-4 lg:top-5 right-0 rotate-2',
  },
  {
    id: 'notepad',
    title: 'Write notes at speaking speed',
    image: notepadImg,
    alt: 'Chemistry notes with inline formulas H₂SO₄, C₆H₁₂O₆, NaCl, and CaCO₃',
    desktopClass:
      'bottom-3 lg:bottom-4 left-0 rotate-[1.5deg]',
  },
  {
    id: 'question-paper',
    title: 'Draft question papers in minutes',
    image: questionPaperImg,
    alt: 'Word Question Paper with balanced reaction CaCO₃ + H₂SO₄ → CaSO₄ + CO₂ + H₂O',
    desktopClass:
      'bottom-0 right-[10%] lg:right-[13%] -rotate-[1.5deg]',
  },
];

function FloatingImageCard({
  card,
  className = '',
}: {
  card: FloatingUseCase;
  className?: string;
}) {
  return (
    <figure
      className={`group flex flex-col items-center gap-2 transition-transform duration-300 hover:rotate-0 hover:-translate-y-1 ${className}`}
    >
      <div className="w-full rounded-2xl bg-white overflow-hidden ring-1 ring-[#20231E]/10 dark:ring-[#F2F0E8]/15 shadow-[0_18px_38px_-16px_rgba(32,35,30,0.22)] dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.75)]">
        <img
          src={card.image}
          alt={card.alt}
          loading="lazy"
          decoding="async"
          className="w-full h-auto block object-contain"
        />
      </div>
      <figcaption className="text-center text-xs sm:text-[13px] font-medium tracking-[-0.01em] text-[#20231E] dark:text-[#F2F0E8]/90">
        {card.title}
      </figcaption>
    </figure>
  );
}

function CenterHeadline({ className = '' }: { className?: string }) {
  return (
    <div className={`text-center ${className}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgba(215,237,154,0.32),transparent_68%)] dark:bg-[radial-gradient(circle,rgba(215,237,154,0.13),transparent_68%)]"
      />
      <div className="relative space-y-2">
        <h2 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.04] text-[#20231E] dark:text-[#F2F0E8]">
          Why{' '}
          <span className="inline-block bg-[#D7ED9A] text-[#20231E] px-2.5 py-0.5 leading-[1.04]">
            SMILES
          </span>
          ?
        </h2>
        <p className="text-sm sm:text-[15px] text-[#4E5349] dark:text-[#A8AEA2] max-w-[230px] mx-auto leading-snug">
          One voice. Clean notation in every app.
        </p>
      </div>
    </div>
  );
}

export function WhySmiles() {
  return (
    <section
      id="why-smiles"
      className="relative overflow-hidden py-12 sm:py-14 px-5 sm:px-8 border-t border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08] print:hidden"
    >
      <Reveal className="max-w-5xl mx-auto">
        {/* Mobile Layout */}
        <div className="md:hidden space-y-6">
          <CenterHeadline className="relative py-1" />
          <div className="grid grid-cols-2 gap-4 items-start">
            {FLOATING_CARDS.map((card) => (
              <FloatingImageCard key={card.id} card={card} className="w-full" />
            ))}
          </div>
        </div>

        {/* Desktop Orbital Floating Layout (fits single viewport) */}
        <div className="hidden md:block relative h-[490px] lg:h-[530px]">
          <CenterHeadline className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-[230px] lg:w-[280px]" />
          {FLOATING_CARDS.map((card) => (
            <FloatingImageCard
              key={card.id}
              card={card}
              className={`absolute w-[220px] lg:w-[255px] ${card.desktopClass}`}
            />
          ))}
        </div>
      </Reveal>
    </section>
  );
}
