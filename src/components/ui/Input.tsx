import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({ label, hint, error, leftIcon, className = '', id, ...props }) => {
  const inputId = id || (label ? `bx-in-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);
  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#182238]">
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#657087] pointer-events-none">
            {leftIcon}
          </div>
        )}
        <input
          id={inputId}
          className={`w-full bg-[#F8F7F4] border rounded-xl ${
            leftIcon ? 'pl-10 pr-3.5' : 'px-3.5'
          } py-2.5 text-xs sm:text-sm text-[#182238] placeholder:text-[#8A93A6] focus:outline-none focus:bg-white transition-colors ${
            error ? 'border-[#D85C67] focus:border-[#D85C67]' : 'border-[#E8E7ED] focus:border-[#8B7CF6]'
          } ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-[11px] font-medium text-[#D85C67]">{error}</p>}
      {!error && hint && <p className="text-[11px] text-[#657087]">{hint}</p>}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({ label, hint, error, className = '', id, ...props }) => {
  const inputId = id || (label ? `bx-ta-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);
  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#182238]">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={`w-full bg-[#F8F7F4] border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#182238] placeholder:text-[#8A93A6] focus:outline-none focus:bg-white transition-colors ${
          error ? 'border-[#D85C67] focus:border-[#D85C67]' : 'border-[#E8E7ED] focus:border-[#8B7CF6]'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-[11px] font-medium text-[#D85C67]">{error}</p>}
      {!error && hint && <p className="text-[11px] text-[#657087]">{hint}</p>}
    </div>
  );
};
