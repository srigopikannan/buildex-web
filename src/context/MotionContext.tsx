import React, { createContext, useContext, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';

interface MotionContextValue {
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
}

const MotionContext = createContext<MotionContextValue | undefined>(undefined);

export const MotionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('buildex_reduced_motion');
    if (saved !== null) return saved === 'true';
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  });

  useEffect(() => {
    localStorage.setItem('buildex_reduced_motion', String(reducedMotion));
    document.documentElement.setAttribute('data-reduced-motion', reducedMotion ? 'true' : 'auto');
  }, [reducedMotion]);

  return (
    <MotionContext.Provider value={{ reducedMotion, setReducedMotion }}>
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>{children}</MotionConfig>
    </MotionContext.Provider>
  );
};

export const useMotion = () => {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error('useMotion must be used inside MotionProvider');
  return ctx;
};
