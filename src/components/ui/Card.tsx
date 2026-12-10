import React from 'react';
import { motion } from 'framer-motion';

type CardVariant = 'surface' | 'lavender' | 'glass' | 'muted' | 'navy';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const CARD_VARIANTS: Record<CardVariant, string> = {
  surface: 'bg-white border border-[#E8E7ED] shadow-[0_10px_28px_-14px_rgba(24,34,56,0.08)]',
  lavender: 'bg-[#F1EFFA]/85 border border-[#8B7CF6]/20 shadow-[0_10px_28px_-14px_rgba(139,124,246,0.12)]',
  glass: 'buildex-glass',
  muted: 'bg-[#F8F7F4] border border-[#E8E7ED]',
  navy: 'bg-[#182238] text-white border border-white/10 shadow-[0_24px_48px_-18px_rgba(24,34,56,0.45)]'
};

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8'
};

export const Card: React.FC<CardProps> = ({
  variant = 'surface',
  interactive = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}) => {
  return (
    <motion.div
      whileHover={interactive ? { y: -2, transition: { duration: 0.2 } } : undefined}
      className={`rounded-2xl transition-colors ${CARD_VARIANTS[variant]} ${PADDING_CLASSES[padding]} ${
        interactive ? 'hover:border-[#8B7CF6]/40 hover:shadow-[0_18px_38px_-16px_rgba(24,34,56,0.14)]' : ''
      } ${className}`}
      {...(rest as any)}
    >
      {children}
    </motion.div>
  );
};
