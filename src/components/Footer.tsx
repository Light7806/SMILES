import React, { useState } from 'react';
import { X } from 'lucide-react';

export function Footer() {
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <footer className="border-t border-[#20231E]/10 bg-[#F7F6F0] py-14 px-5 sm:px-8 print:hidden">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
          <div className="space-y-2 max-w-sm">
            <a
              href="#top"
              className="text-xl font-bold tracking-[-0.04em] text-[#20231E] inline-flex items-baseline"
            >
              <span>smiles</span>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#20231E] ml-0.5 mb-0.5" />
            </a>
            <p className="text-sm text-[#4E5349] leading-relaxed">
              Speech to Math and Intelligent LaTeX Engine for Science.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-[#4E5349]">
            <a href="#playground" className="hover:text-[#20231E] transition-colors">
              Playground
            </a>
            <a href="#download" className="hover:text-[#20231E] transition-colors">
              Download
            </a>
            <span
              className="text-[#4E5349]/80 cursor-default"
              title="Public repository URL will be added at launch"
            >
              GitHub (Repository pending)
            </span>
            <span
              className="text-[#4E5349]/80 cursor-default"
              title="Contact email will be published once configured"
            >
              Contact (Coming soon)
            </span>
            <button
              type="button"
              onClick={() => setShowPrivacy((prev) => !prev)}
              className="hover:text-[#20231E] transition-colors underline underline-offset-4"
            >
              Privacy
            </button>
          </div>
        </div>

        {showPrivacy && (
          <div className="rounded-2xl bg-white border border-[#20231E]/15 p-5 flex items-start justify-between gap-4 text-xs sm:text-sm text-[#4E5349]">
            <div className="space-y-1">
              <p className="font-semibold text-[#20231E]">Privacy &amp; data handling</p>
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
              className="p-1 rounded-lg text-[#4E5349] hover:text-[#20231E] hover:bg-[#F7F6F0]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="pt-6 border-t border-[#20231E]/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-semibold tracking-[-0.015em] text-[#20231E]">
            Speak Science. Not Syntax.
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#4E5349]">
            Chemistry live • Calculus, Physics &amp; Biology next
          </p>
        </div>
      </div>
    </footer>
  );
}
