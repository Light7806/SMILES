import React, { useState } from 'react';
import { X } from 'lucide-react';

export function Footer() {
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <footer className="border-t border-[#20231E]/10 dark:border-[#F2F0E8]/10 bg-[#F7F6F0] dark:bg-[#121411] py-14 px-5 sm:px-8 print:hidden">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
          <div className="space-y-2 max-w-sm">
            <a
              href="#top"
              className="text-xl font-bold tracking-[-0.04em] text-[#20231E] dark:text-[#F2F0E8] inline-flex items-baseline"
            >
              <span>smiles</span>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#20231E] dark:bg-[#D7ED9A] ml-0.5 mb-0.5" />
            </a>
            <p className="text-sm text-[#4E5349] dark:text-[#A8AEA2] leading-relaxed">
              Speech to Math and Intelligent LaTeX Engine for Science.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-[#4E5349] dark:text-[#A8AEA2]">
            <a href="#how-it-works" className="hover:text-[#20231E] dark:hover:text-[#F2F0E8] transition-colors">
              How it works
            </a>
            <a href="#use-cases" className="hover:text-[#20231E] dark:hover:text-[#F2F0E8] transition-colors">
              Use cases
            </a>
            <a href="#playground" className="hover:text-[#20231E] dark:hover:text-[#F2F0E8] transition-colors">
              Playground
            </a>
            <a href="#download" className="hover:text-[#20231E] dark:hover:text-[#F2F0E8] transition-colors">
              Download
            </a>
            <button
              type="button"
              onClick={() => setShowPrivacy((prev) => !prev)}
              className="hover:text-[#20231E] dark:hover:text-[#F2F0E8] transition-colors underline underline-offset-4"
            >
              Privacy
            </button>
          </div>
        </div>

        {showPrivacy && (
          <div className="rounded-2xl bg-white dark:bg-[#1A1D18] border border-[#20231E]/15 dark:border-[#F2F0E8]/15 p-5 flex items-start justify-between gap-4 text-xs sm:text-sm text-[#4E5349] dark:text-[#A8AEA2]">
            <div className="space-y-1">
              <p className="font-semibold text-[#20231E] dark:text-[#F2F0E8]">Privacy &amp; data handling</p>
              <p className="leading-relaxed">
                Voice recognition uses your browser&apos;s speech service. Only
                phrases explicitly marked with &ldquo;as formula&rdquo; or &ldquo;as
                equation&rdquo; are sent to the SMILES server for interpretation;
                ordinary paragraph text stays in your browser, and API keys are
                never exposed to the client.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPrivacy(false)}
              aria-label="Close privacy information"
              className="p-1 rounded-lg text-[#4E5349] hover:text-[#20231E] hover:bg-[#F7F6F0] dark:text-[#A8AEA2] dark:hover:text-[#F2F0E8] dark:hover:bg-[#262A23]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="pt-6 border-t border-[#20231E]/[0.08] dark:border-[#F2F0E8]/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-semibold tracking-[-0.015em] text-[#20231E] dark:text-[#F2F0E8]">
            Speak Science. Not Syntax.
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#4E5349] dark:text-[#A8AEA2]">
            Voice-first scientific notation • Chemistry &amp; LaTeX
          </p>
        </div>
      </div>
    </footer>
  );
}
