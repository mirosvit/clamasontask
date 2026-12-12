import React from 'react';
import { createPortal } from 'react-dom';

interface SnowflakeSpec {
  id: number;
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  sway: string;
  glyph: string;
}

const SNOWFLAKES: SnowflakeSpec[] = Array.from({ length: 28 }, (_, i) => {
  const glyphs = ['❄', '❅', '❆', '•'];
  return {
    id: i,
    left: `${(i * 3.6 + ((i * 17) % 7)) % 98}%`,
    size: 10 + (i % 5) * 3,
    opacity: 0.22 + (i % 4) * 0.1,
    duration: `${10 + (i % 7) * 2}s`,
    delay: `-${((i * 1.7) % 14).toFixed(1)}s`,
    sway: `${(i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 7)}px`,
    glyph: glyphs[i % glyphs.length],
  };
});

export const FestiveGarlandBar: React.FC = () => {
  const colors = [
    'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]',
    'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]',
    'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]',
    'bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.9)]',
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none no-print absolute top-0 left-0 right-0 h-2.5 overflow-hidden flex items-center justify-around px-4 z-50"
    >
      {Array.from({ length: 20 }, (_, idx) => (
        <span
          key={idx}
          style={{
            ['--twinkle-duration' as string]: `${1.8 + (idx % 5) * 0.45}s`,
            animationDelay: `${(idx % 4) * 0.35}s`,
          }}
          className={`w-1.5 h-1.5 rounded-full animate-twinkle ${colors[idx % colors.length]}`}
        />
      ))}
    </div>
  );
};

export const WinterOverlay: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  if (!enabled || typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-[9000] no-print select-none"
    >
      {SNOWFLAKES.map((flake) => (
        <span
          key={flake.id}
          style={{
            left: flake.left,
            top: '-5vh',
            fontSize: `${flake.size}px`,
            opacity: flake.opacity,
            ['--snow-duration' as string]: flake.duration,
            ['--snow-sway' as string]: flake.sway,
            animationDelay: flake.delay,
          }}
          className="absolute text-sky-100 animate-snowfall drop-shadow-[0_0_4px_rgba(186,230,253,0.5)]"
        >
          {flake.glyph}
        </span>
      ))}
    </div>,
    document.body
  );
};
