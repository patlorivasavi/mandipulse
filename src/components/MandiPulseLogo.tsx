import React from 'react';

interface MandiPulseLogoProps {
  compact?: boolean;
  className?: string;
}

export const MandiPulseLogo: React.FC<MandiPulseLogoProps> = ({ compact = false, className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={compact ? 32 : 40}
        height={compact ? 32 : 40}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M24 6C19 14 19 25 24 33C29 25 29 14 24 6Z"
          fill="#2E7D32"
        />
        <path
          d="M7 18C14 18 20 24 22 33C13 32 7 26 7 18Z"
          fill="#4CAF50"
        />
        <path
          d="M41 18C34 18 28 24 26 33C35 32 41 26 41 18Z"
          fill="#1B5E20"
        />
        <path
          d="M11 38H18L21 31L25 42L28.5 34L31 38H37"
          stroke="#1B5E20"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span className="font-display font-extrabold tracking-tight text-slate-900 text-xl whitespace-nowrap">
          Mandi<span className="text-[#2E7D32]">Pulse</span>
        </span>
      )}
    </div>
  );
};
