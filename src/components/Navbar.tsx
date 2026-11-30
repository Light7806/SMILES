import React, { useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';

interface NavbarProps {
  onNavigatePlayground: () => void;
  onNavigateDownload: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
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

export function Navbar({
  onNavigatePlayground,
  onNavigateDownload,
  isDark,
  onToggleTheme,
}: NavbarProps) {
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

  const themeToggleLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 print:hidden ${
        scrolled
          ? 'bg-[#F7F6F0]/80 dark:bg-[#121411]/85 backdrop-blur-md border-b border-[#20231E]/15 dark:border-[#F2F0E8]/15 shadow-[0_8px_24px_-18px_rgba(32,35,30,0.2)] dark:shadow-[0_8px_24px_-18px_rgba(0,0,0,0.65)]'
          : 'bg-[#F7F6F0]/95 dark:bg-[#121411]/95 border-b border-[#20231E]/[0.07] dark:border-[#F2F0E8]/[0.08]'
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        <a
          href="#top"
          className="text-[22px] font-bold tracking-[-0.04em] text-[#20231E] dark:text-[#F2F0E8] select-none flex items-baseline"
          aria-label="SMILES home"
        >
          <span>smiles</span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#20231E] dark:bg-[#D7ED9A] ml-0.5 mb-0.5" />
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#4E5349] dark:text-[#A8AEA2]"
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
              className="hover:text-[#20231E] dark:hover:text-[#F2F0E8] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <button
            type="button"
            onClick={onNavigateDownload}
            className="smiles-btn-lift inline-flex items-center gap-2 px-4 py-2 rounded-full bg-transparent hover:bg-[#D7ED9A]/45 dark:hover:bg-[#D7ED9A]/15 text-[#20231E] dark:text-[#F2F0E8] text-xs font-semibold tracking-tight border border-[#20231E] dark:border-[#F2F0E8]/35"
          >
            <WindowsGlyph className="w-3.5 h-3.5" />
            <span>Download for Windows</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeToggleLabel}
            aria-pressed={isDark}
            title={themeToggleLabel}
            className="smiles-btn-lift inline-flex items-center justify-center w-9 h-9 rounded-full bg-transparent hover:bg-[#D7ED9A]/45 dark:hover:bg-[#F2F0E8]/10 text-[#20231E] dark:text-[#F2F0E8] border border-[#20231E]/25 dark:border-[#F2F0E8]/25 transition-colors"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[#D7ED9A]" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>

        <div className="flex md:hidden items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeToggleLabel}
            aria-pressed={isDark}
            title={themeToggleLabel}
            className="p-2 rounded-xl text-[#20231E] dark:text-[#F2F0E8] hover:bg-[#20231E]/5 dark:hover:bg-[#F2F0E8]/10 transition-colors"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[#D7ED9A]" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="p-2 rounded-xl text-[#20231E] dark:text-[#F2F0E8] hover:bg-[#20231E]/5 dark:hover:bg-[#F2F0E8]/10 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08] bg-[#F7F6F0]/95 dark:bg-[#121411]/95 backdrop-blur-md px-5 py-4 space-y-3">
          <div className="flex flex-col space-y-2.5 text-sm font-medium text-[#4E5349] dark:text-[#A8AEA2]">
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
                className="py-1 hover:text-[#20231E] dark:hover:text-[#F2F0E8] transition-colors"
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
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-transparent hover:bg-[#D7ED9A]/45 dark:hover:bg-[#D7ED9A]/15 text-[#20231E] dark:text-[#F2F0E8] text-xs font-semibold border border-[#20231E] dark:border-[#F2F0E8]/35"
          >
            <WindowsGlyph className="w-3.5 h-3.5" />
            <span>Download for Windows</span>
          </button>
        </div>
      )}
    </header>
  );
}
