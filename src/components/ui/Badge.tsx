import React from 'react';

type BadgeTone = 'neutral' | 'lavender' | 'blue' | 'copper' | 'success' | 'warning' | 'error' | 'navy';

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-[#F3F2EE] text-[#657087] border-[#E8E7ED]',
  lavender: 'bg-[#F1EFFA] text-[#6857DF] border-[#DDD6FE]',
  blue: 'bg-[#EDF4FE] text-[#2F66B5] border-[#C8DDFC]',
  copper: 'bg-[#F9F2EC] text-[#9A6E4E] border-[#ECD9C9]',
  success: 'bg-[#EBF8F3] text-[#1D7F5D] border-[#BEEAD8]',
  warning: 'bg-[#FDF6E9] text-[#A87122] border-[#F6DFB5]',
  error: 'bg-[#FCEEEF] text-[#B9414D] border-[#F7C6CB]',
  navy: 'bg-[#182238] text-white border-[#182238]'
};

export const Badge: React.FC<{
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'neutral', children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border leading-tight ${TONE_MAP[tone]} ${className}`}
  >
    {children}
  </span>
);
