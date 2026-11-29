import React from 'react';
import { useScrollReveal } from '../hooks/useScrollReveal.ts';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export function Reveal({ children, className = '', delayMs = 0 }: RevealProps) {
  const { ref, visible, reducedMotion } = useScrollReveal<HTMLDivElement>();

  return (
    <div
      ref={ref}
      style={
        reducedMotion
          ? undefined
          : {
              transitionProperty: 'opacity, transform',
              transitionDuration: '500ms',
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              transitionDelay: `${delayMs}ms`,
            }
      }
      className={`${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3.5'
      } ${className}`}
    >
      {children}
    </div>
  );
}
