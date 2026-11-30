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
  tiltClass: string;
  orderClass: string;
}

const LEFT_CARDS: FloatingUseCase[] = [
  {
    id: 'chatbot',
    title: 'Ask AI with exact chemistry',
    image: chatbotImg,
    alt: 'ChatGPT balancing Fe + O₂ → Fe₂O₃',
    tiltClass: 'md:-rotate-2 md:translate-x-2',
    orderClass: 'order-2 md:order-none',
  },
  {
    id: 'notepad',
    title: 'Write notes at speaking speed',
    image: notepadImg,
    alt: 'Chemistry notes with inline formulas H₂SO₄, C₆H₁₂O₆, NaCl, and CaCO₃',
    tiltClass: 'md:rotate-[1.5deg] md:-translate-x-2',
    orderClass: 'order-4 md:order-none',
  },
];

const RIGHT_CARDS: FloatingUseCase[] = [
  {
    id: 'google',
    title: 'Search chemical formulas effortlessly',
    image: googleImg,
    alt: 'Google search for Molar mass of H₂SO₄',
    tiltClass: 'md:rotate-2 md:-translate-x-2',
    orderClass: 'order-3 md:order-none',
  },
  {
    id: 'question-paper',
    title: 'Draft question papers in minutes',
    image: questionPaperImg,
    alt: 'Word Question Paper with balanced reaction CaCO₃ + H₂SO₄ → CaSO₄ + CO₂ + H₂O',
    tiltClass: 'md:-rotate-[1.5deg] md:translate-x-2',
    orderClass: 'order-5 md:order-none',
  },
];

function FloatingImageCard({ card }: { card: FloatingUseCase }) {
  return (
    <figure
      className={`group flex flex-col items-center gap-2.5 w-full max-w-[260px] mx-auto transition-transform duration-300 ${card.tiltClass} ${card.orderClass} hover:rotate-0 hover:-translate-y-1`}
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
      <figcaption className="text-center text-xs sm:text-[13.5px] font-medium tracking-[-0.01em] text-[#20231E] dark:text-[#F2F0E8]/90">
        {card.title}
      </figcaption>
    </figure>
  );
}

export function WhySmiles() {
  return (
    <section
      id="why-smiles"
      className="relative overflow-hidden py-12 sm:py-16 px-5 sm:px-8 border-t border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08] print:hidden"
    >
      <Reveal className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-[1fr_auto_1fr] items-center gap-x-4 gap-y-6 md:gap-x-6 lg:gap-x-10">
          {/* Center Title (top on mobile, middle column on desktop) */}
          <div className="relative col-span-2 md:col-span-1 order-1 md:order-2 text-center py-2 md:px-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgba(215,237,154,0.3),transparent_68%)] dark:bg-[radial-gradient(circle,rgba(215,237,154,0.12),transparent_68%)]"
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

          {/* Left Floating Pair */}
          <div className="contents md:flex md:flex-col md:items-center md:gap-6 md:order-1">
            {LEFT_CARDS.map((card) => (
              <FloatingImageCard key={card.id} card={card} />
            ))}
          </div>

          {/* Right Floating Pair */}
          <div className="contents md:flex md:flex-col md:items-center md:gap-6 md:order-3">
            {RIGHT_CARDS.map((card) => (
              <FloatingImageCard key={card.id} card={card} />
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
