import React from 'react';

interface CropIllustrationProps {
  cropId: string;
  size?: number;
  className?: string;
}

export const CropIllustration: React.FC<CropIllustrationProps> = ({ cropId, size = 56, className = '' }) => {
  const renderArt = () => {
    switch (cropId) {
      case 'tomato':
        return (
          <>
            <circle cx="24" cy="30" r="14" fill="#DC2626" />
            <circle cx="19" cy="25" r="4" fill="#F87171" opacity="0.65" />
            <path d="M24 16C20 13 17 15 17 17C20 17 22 18 24 19C26 18 28 17 31 17C31 15 28 13 24 16Z" fill="#16A34A" />
            <circle cx="33" cy="33" r="11" fill="#EF4444" />
            <circle cx="29.5" cy="29" r="3" fill="#FCA5A5" opacity="0.6" />
            <path d="M33 22C30.5 20 28 21.5 28 23C30 23 31.5 23.5 33 24.5C34.5 23.5 36 23 38 23C38 21.5 35.5 20 33 22Z" fill="#15803D" />
          </>
        );
      case 'mango':
        return (
          <>
            <path d="M18 17C28 11 40 17 38 29C36 40 22 44 16 37C10 30 10 21 18 17Z" fill="#F59E0B" />
            <path d="M20 19C28 14 35 19 33 27C31 31 24 31 20 26Z" fill="#FDE68A" opacity="0.55" />
            <path d="M24 14C25 9 30 7 34 9C31 12 27 13 24 14Z" fill="#15803D" />
          </>
        );
      case 'onion':
        return (
          <>
            <path d="M24 11C25 16 36 21 36 31C36 39 30 43 24 43C18 43 12 39 12 31C12 21 23 16 24 11Z" fill="#9333EA" />
            <path d="M24 13C24.5 18 31 23 31 32C31 37 28 41 24 42C20 41 17 37 17 32C17 23 23.5 18 24 13Z" fill="#C084FC" opacity="0.5" />
            <path d="M24 11V7M22 10L20 7M26 10L28 7" stroke="#A16207" strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case 'potato':
        return (
          <>
            <ellipse cx="22" cy="29" rx="13" ry="10" transform="rotate(-12 22 29)" fill="#C28E5C" />
            <ellipse cx="32" cy="34" rx="10" ry="8" transform="rotate(16 32 34)" fill="#D6A979" />
            <circle cx="19" cy="26" r="1.4" fill="#8C5E35" />
            <circle cx="26" cy="31" r="1.2" fill="#8C5E35" />
            <circle cx="33" cy="33" r="1.3" fill="#8C5E35" />
          </>
        );
      case 'chilli':
        return (
          <>
            <path d="M13 38C18 36 26 29 31 19C33 15 38 16 38 20C36 31 26 42 13 40Z" fill="#15803D" />
            <path d="M18 35C22 33 27 27 31 20" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            <path d="M35 16L37 10" stroke="#166534" strokeWidth="2.6" strokeLinecap="round" />
          </>
        );
      case 'brinjal':
        return (
          <>
            <path d="M27 16C34 19 37 29 32 37C27 44 16 42 13 35C11 29 19 23 23 16Z" fill="#6B21A8" />
            <ellipse cx="23" cy="31" rx="4" ry="8" transform="rotate(20 23 31)" fill="#A855F7" opacity="0.4" />
            <path d="M22 14L29 12L31 18L26 17L24 20L21 17Z" fill="#16A34A" />
          </>
        );
      case 'okra':
        return (
          <>
            <path d="M15 39L28 16C30 13 35 15 34 19L21 41C19 42 16 41 15 39Z" fill="#16A34A" />
            <path d="M22 39L34 21C35 19 39 20 38 23L27 40C25 41 23 40 22 39Z" fill="#22C55E" />
            <path d="M32 14L34 9" stroke="#14532D" strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case 'cauliflower':
        return (
          <>
            <circle cx="24" cy="24" r="9" fill="#F1F5F9" />
            <circle cx="17" cy="26" r="7" fill="#E2E8F0" />
            <circle cx="31" cy="26" r="7" fill="#E2E8F0" />
            <path d="M11 31C15 29 19 35 24 38C29 35 33 29 37 31C35 40 29 44 24 44C19 44 13 40 11 31Z" fill="#22C55E" />
          </>
        );
      case 'cabbage':
        return (
          <>
            <circle cx="24" cy="27" r="15" fill="#16A34A" />
            <circle cx="24" cy="27" r="11" fill="#4ADE80" />
            <path d="M16 24C20 19 28 19 32 24C29 31 19 31 16 24Z" fill="#BBF7D0" />
          </>
        );
      case 'carrot':
        return (
          <>
            <path d="M29 14L37 22L16 40C14 41 12 39 13 37L29 14Z" fill="#EA580C" />
            <path d="M23 24L27 28M19 30L22 33" stroke="#C2410C" strokeWidth="2" strokeLinecap="round" />
            <path d="M32 15L38 9M34 17L42 13M35 19L41 19" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" />
          </>
        );
      case 'spinach':
        return (
          <>
            <path d="M24 39C12 34 10 19 20 11C28 15 30 28 24 39Z" fill="#15803D" />
            <path d="M25 39C37 34 39 20 30 13C24 19 22 29 25 39Z" fill="#22C55E" />
            <path d="M24 42V20" stroke="#BBF7D0" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'banana':
        return (
          <>
            <path d="M13 33C19 37 31 35 37 22C39 18 35 15 32 18C27 27 20 31 13 33Z" fill="#EAB308" />
            <path d="M17 37C24 40 34 36 39 24" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" />
            <path d="M33 17L36 12" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
          </>
        );
      default:
        return (
          <>
            <circle cx="24" cy="24" r="14" fill="#2E7D32" />
            <path d="M17 24L22 29L32 19" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {renderArt()}
    </svg>
  );
};
