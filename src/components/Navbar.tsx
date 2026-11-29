import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onNavigatePlayground: () => void;
  onNavigateDownload: () => void;
}

export function WindowsGlyph({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M1.5 2.4 7.3 1.6v5.8H1.5V2.4Zm6.8-.9 6.2-.9v6.8H8.3V1.5ZM1.5 8.6h5.8v5.8l-5.8-.8V8.6Zm6.8 0h6.2v6.8l-6.2-.9V8.6Z" />
    </svg>
  );
}

export function Navbar({ onNavigatePlayground, onNavigateDownload }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Use cases', href: '#use-cases' },
    { label: 'Playground', href: '#playground' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 print:hidden ${
        scrolled
          ? 'bg-[#F7F6F0]/80 backdrop-blur-md border-b border-[#20231E]/15 shadow-[0_8px_24px_-18px_rgba(32,35,30,0.2)]'
          : 'bg-[#F7F6F0]/95 border-b border-[#20231E]/[0.07]'
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        <a
          href="#top"
          className="text-[22px] font-bold tracking-[-0.04em] text-[#20231E] select-none flex items-baseline"
          aria-label="SMILES home"
        >
          <span>smiles</span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#20231E] ml-0.5 mb-0.5" />
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#4E5349]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => {
                if (item.href === '#playground') {
                  e.preventDefault();
                  onNavigatePlayground();
                }
              }}
              className="hover:text-[#20231E] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center">
          <button
            type="button"
            onClick={onNavigateDownload}
            className="smiles-btn-lift inline-flex items-center gap-2 px-4 py-2 rounded-full bg-transparent hover:bg-[#D7ED9A]/45 text-[#20231E] text-xs font-semibold tracking-tight border border-[#20231E]"
          >
            <WindowsGlyph className="w-3.5 h-3.5" />
            <span>Download for Windows</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className="md:hidden p-2 rounded-xl text-[#20231E] hover:bg-[#20231E]/5 transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#20231E]/[0.08] bg-[#F7F6F0]/95 backdrop-blur-md px-5 py-4 space-y-3">
          <div className="flex flex-col space-y-2.5 text-sm font-medium text-[#4E5349]">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  setMobileOpen(false);
                  if (item.href === '#playground') {
                    e.preventDefault();
                    onNavigatePlayground();
                  }
                }}
                className="py-1 hover:text-[#20231E] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigateDownload();
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-transparent hover:bg-[#D7ED9A]/45 text-[#20231E] text-xs font-semibold border border-[#20231E]"
          >
            <WindowsGlyph className="w-3.5 h-3.5" />
            <span>Download for Windows</span>
          </button>
        </div>
      )}
    </header>
  );
}
