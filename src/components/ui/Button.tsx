import React from 'react';
import { motion } from 'framer-motion';

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'copper' | 'ghost' | 'outline' | 'danger';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#182238] text-white hover:bg-[#233152] shadow-[0_6px_18px_-6px_rgba(24,34,56,0.4)] border border-transparent',
  secondary:
    'bg-[#F1EFFA] text-[#5B4BC4] hover:bg-[#E5E0F8] border border-[#DFDAFA]',
  accent:
    'bg-[#8B7CF6] text-white hover:bg-[#7665EC] shadow-[0_8px_22px_-8px_rgba(139,124,246,0.65)] border border-transparent',
  copper:
    'bg-[#B78A68] text-white hover:bg-[#A37756] shadow-sm border border-transparent',
  outline:
    'bg-white text-[#182238] hover:bg-[#F8F7F4] border border-[#E8E7ED] hover:border-[#D0CEDD]',
  ghost:
    'bg-transparent text-[#657087] hover:text-[#182238] hover:bg-[#F1EFFA]/70 border border-transparent',
  danger:
    'bg-[#D85C67] text-white hover:bg-[#C34954] border border-transparent'
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'px-2.5 py-1 text-[11px] rounded-lg gap-1.5',
  sm: 'px-3.5 py-1.5 text-xs rounded-xl gap-1.5',
  md: 'px-4 py-2.5 text-xs sm:text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-sm rounded-2xl gap-2.5'
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  type = 'button',
  children,
  ...rest
}) => {
  return (
    <motion.button
      type={type}
      whileHover={!disabled && !loading ? { y: -1 } : undefined}
      whileTap={!disabled && !loading ? { scale: 0.985 } : undefined}
      transition={{ duration: 0.14 }}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center whitespace-nowrap font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B7CF6] disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...(rest as any)}
    >
      {loading ? (
        <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0 flex items-center">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && <span className="shrink-0 flex items-center">{rightIcon}</span>}
    </motion.button>
  );
};
