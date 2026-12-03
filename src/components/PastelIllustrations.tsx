import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeIllustrationProps {
  src: string;
  alt: string;
  className?: string;
  fallbackBg?: string;
  fallbackLabel?: string;
}

export const SafeIllustration: React.FC<SafeIllustrationProps> = ({
  src,
  alt,
  className = '',
  fallbackBg = 'from-[#FDF2F5] to-[#F5F2FD] dark:from-[#2C212A] dark:to-[#272236]',
  fallbackLabel = 'Korean Master',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br ${fallbackBg} text-[var(--km-text-muted)] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-8 h-8 mb-2 opacity-60" />
        <span className="text-xs font-medium">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

// Custom inline SVG stationery illustration for Quiz card
export const QuizStationeryArtwork: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg
    viewBox="0 0 320 240"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="320" height="240" fill="#FEF9EB" className="dark:fill-[#312A1D]" />
    <circle cx="52" cy="54" r="24" fill="#FDEAA8" opacity="0.7" />
    <circle cx="274" cy="186" r="30" fill="#F9C6D7" opacity="0.45" />
    {/* Notebook */}
    <rect x="64" y="34" width="176" height="172" rx="18" fill="#FFFFFF" stroke="#E8D8A6" strokeWidth="2.5" />
    <rect x="82" y="54" width="60" height="10" rx="5" fill="#F5D0DC" />
    {/* Checklist rows */}
    <rect x="82" y="82" width="18" height="18" rx="6" fill="#C6EDE0" stroke="#48A885" strokeWidth="2" />
    <path d="M87 91L90.5 94.5L96.5 87.5" stroke="#1E6B52" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="110" y="86" width="104" height="10" rx="5" fill="#EFE6E2" />

    <rect x="82" y="114" width="18" height="18" rx="6" fill="#C6EDE0" stroke="#48A885" strokeWidth="2" />
    <path d="M87 123L90.5 126.5L96.5 119.5" stroke="#1E6B52" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="110" y="118" width="90" height="10" rx="5" fill="#EFE6E2" />

    <rect x="82" y="146" width="18" height="18" rx="6" fill="#DED4F8" stroke="#8B6CE0" strokeWidth="2" />
    <rect x="110" y="150" width="112" height="10" rx="5" fill="#EFE6E2" />

    {/* Pastel pen */}
    <g transform="translate(226, 62) rotate(18)">
      <rect x="0" y="0" width="16" height="104" rx="7" fill="#F7C7D8" stroke="#B85578" strokeWidth="2" />
      <rect x="0" y="16" width="16" height="10" fill="#FBE9AC" />
      <path d="M2 104L8 122L14 104H2Z" fill="#FFFBF7" stroke="#B85578" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="8" cy="119" r="2" fill="#B85578" />
    </g>

    {/* Hangul Sticker */}
    <g transform="translate(26, 152) rotate(-8)">
      <rect x="0" y="0" width="66" height="36" rx="10" fill="#FFFFFF" stroke="#DDD3F8" strokeWidth="2" />
      <text x="33" y="23" textAnchor="middle" fill="#5B3E96" fontSize="14" fontWeight="700">
        정답!
      </text>
    </g>
  </svg>
);

export const HangulStickersRow: React.FC = () => (
  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--km-text-muted)]" aria-label="Sticker từ vựng động lực">
    <span className="font-korean font-semibold px-2.5 py-1 rounded-lg bg-[#FDF2F5] dark:bg-[#3A232E] border border-[#F5D0DC] dark:border-[#6A394D] text-[#9D2B54] dark:text-[#F6A5C0]">
      안녕 · Xin chào
    </span>
    <span className="font-korean font-semibold px-2.5 py-1 rounded-lg bg-[#F5F2FD] dark:bg-[#2A233A] border border-[#DDD3F8] dark:border-[#514378] text-[#5B3E96] dark:text-[#CFC0FA]">
      공부 · Học tập
    </span>
    <span className="font-korean font-semibold px-2.5 py-1 rounded-lg bg-[#EFFAF6] dark:bg-[#1E332C] border border-[#C3EBDD] dark:border-[#2F594C] text-[#1E6B52] dark:text-[#86E0C0]">
      사랑 · Yêu thương
    </span>
    <span className="font-korean font-semibold px-2.5 py-1 rounded-lg bg-[#FEF9EB] dark:bg-[#352D1E] border border-[#F5E2A8] dark:border-[#6A5730] text-[#8A5A10] dark:text-[#F6D37C]">
      화이팅 · Cố lên
    </span>
  </div>
);
