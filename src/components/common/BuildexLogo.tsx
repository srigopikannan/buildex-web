import React from 'react';

export const BuildexMark: React.FC<{ size?: number; className?: string }> = ({ size = 28, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bx-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#182238" />
        <stop offset="100%" stopColor="#2A3558" />
      </linearGradient>
      <linearGradient id="bx-prism" x1="16" y1="14" x2="50" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#A8C5F5" />
        <stop offset="55%" stopColor="#8B7CF6" />
        <stop offset="100%" stopColor="#6D5CE7" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#bx-bg)" />
    <rect x="2.5" y="2.5" width="59" height="59" rx="15.5" stroke="#8B7CF6" strokeOpacity="0.28" />
    {/* Architectural faceted B-monogram */}
    <path
      d="M19 16H35.5C41.8 16 46 19.6 46 24.8C46 28.1 44.1 30.7 41 31.9C44.9 33.1 47.5 36.1 47.5 40.2C47.5 45.8 43 49.5 36.2 49.5H19V16Z"
      fill="url(#bx-prism)"
    />
    <path d="M26.5 22.5H34.6C37.2 22.5 38.8 23.7 38.8 25.8C38.8 27.9 37.2 29.1 34.6 29.1H26.5V22.5Z" fill="#182238" />
    <path d="M26.5 35.1H35.4C38.3 35.1 40.1 36.5 40.1 39C40.1 41.5 38.3 42.9 35.4 42.9H26.5V35.1Z" fill="#182238" />
    {/* Burnished copper precision spark */}
    <circle cx="49" cy="15" r="4" fill="#B78A68" />
  </svg>
);

export const BuildexLogo: React.FC<{
  size?: number;
  showTagline?: boolean;
  darkText?: boolean;
  className?: string;
}> = ({ size = 28, showTagline = false, darkText = true, className = '' }) => (
  <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
    <BuildexMark size={size} />
    <div className="flex flex-col leading-none">
      <span
        className={`font-display font-bold tracking-tight text-xl ${
          darkText ? 'text-[#182238]' : 'text-white'
        }`}
      >
        BUILDEX
      </span>
      {showTagline && (
        <span className="text-[10px] font-medium tracking-wide text-[#B78A68] mt-0.5">
          Imagine It. Build It. Launch It.
        </span>
      )}
    </div>
  </div>
);
