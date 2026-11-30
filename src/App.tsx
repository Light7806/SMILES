import React, { useEffect, useRef, useState } from 'react';
import { DesktopShowcase } from './components/DesktopShowcase.tsx';
import { Footer } from './components/Footer.tsx';
import { Hero } from './components/Hero.tsx';
import { HowItWorks } from './components/HowItWorks.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Playground, type PlaygroundHandle } from './components/Playground.tsx';
import { UseCases } from './components/UseCases.tsx';
import { WhySmiles } from './components/WhySmiles.tsx';

export default function App() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('smiles-theme', isDark ? 'dark' : 'light');
    } catch {}
  }, [isDark]);
  const downloadDesktop = async () => {
    try { const response=await fetch('/api/desktop');const data=await response.json();if(data.available){window.location.assign('/downloads/SMILES-Setup.exe');return;} } catch {}
    scrollToSection('download');
  };
  const playgroundEditorRef = useRef<HTMLTextAreaElement | null>(null);
  const playgroundControllerRef = useRef<PlaygroundHandle | null>(null);

  const scrollToSection = (id: string, focusEditor = false) => {
    const target = document.getElementById(id);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (focusEditor) {
      window.setTimeout(() => {
        playgroundEditorRef.current?.focus({ preventScroll: true });
      }, 450);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        scrollToSection('playground', true);
        playgroundControllerRef.current?.toggleDictation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F6F0] text-[#20231E] dark:bg-[#121411] dark:text-[#F2F0E8] transition-colors duration-200 antialiased selection:bg-[#D7ED9A] selection:text-[#20231E]">
      <Navbar
        onNavigatePlayground={() => scrollToSection('playground', true)}
        onNavigateDownload={downloadDesktop}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />
      <main>
        <Hero
          onTrySmiles={() => scrollToSection('playground', true)}
          onDownloadWindows={downloadDesktop}
        />
        <Playground
          editorRef={playgroundEditorRef}
          controllerRef={playgroundControllerRef}
        />
        <WhySmiles />
        <HowItWorks />
        <DesktopShowcase />
        <UseCases />
      </main>
      <Footer />
    </div>
  );
}
