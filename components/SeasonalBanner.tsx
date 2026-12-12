import React from 'react';
import { SystemConfig } from '../types/appTypes';

export type SeasonThemeKey = 'winter' | 'easter' | 'summer' | 'autumn';

interface SeasonVisualConfig {
  containerClass: string;
  textClass: string;
  leftIcon: string;
  rightIcon: string;
  defaultSk: string;
  defaultEn: string;
}

const SEASONAL_THEMES: Record<SeasonThemeKey, SeasonVisualConfig> = {
  winter: {
    containerClass:
      'bg-gradient-to-r from-slate-900 via-sky-950/90 to-slate-900 border-y border-sky-400/25 shadow-[0_4px_20px_rgba(14,165,233,0.12)]',
    textClass: 'text-sky-100 drop-shadow-[0_1px_6px_rgba(56,189,248,0.4)]',
    leftIcon: '🎄',
    rightIcon: '✨',
    defaultSk: 'Pokojné a radostné vianočné sviatky praje tím Clamason',
    defaultEn: 'Wishing you a joyful Christmas & happy holidays',
  },
  easter: {
    containerClass:
      'bg-gradient-to-r from-slate-900 via-emerald-950/85 to-slate-900 border-y border-lime-400/25 shadow-[0_4px_20px_rgba(132,204,22,0.12)]',
    textClass: 'text-lime-100 drop-shadow-[0_1px_6px_rgba(163,230,53,0.35)]',
    leftIcon: '🌷',
    rightIcon: '🐣',
    defaultSk: 'Veselé veľkonočné sviatky a príjemnú jar praje tím Clamason',
    defaultEn: 'Happy Easter and a wonderful spring season',
  },
  summer: {
    containerClass:
      'bg-gradient-to-r from-slate-900 via-amber-950/80 to-slate-900 border-y border-amber-400/25 shadow-[0_4px_20px_rgba(251,191,36,0.12)]',
    textClass: 'text-amber-100 drop-shadow-[0_1px_6px_rgba(251,191,36,0.35)]',
    leftIcon: '☀️',
    rightIcon: '🌴',
    defaultSk: 'Slnečné a úspešné letné dni praje tím Clamason',
    defaultEn: 'Wishing you sunny and successful summer days',
  },
  autumn: {
    containerClass:
      'bg-gradient-to-r from-slate-900 via-orange-950/85 to-slate-900 border-y border-orange-400/25 shadow-[0_4px_20px_rgba(249,115,22,0.12)]',
    textClass: 'text-orange-100 drop-shadow-[0_1px_6px_rgba(251,146,60,0.35)]',
    leftIcon: '🍂',
    rightIcon: '🍁',
    defaultSk: 'Krásne a pokojné jesenné dni praje tím Clamason',
    defaultEn: 'Wishing you a warm and pleasant autumn season',
  },
};

export const resolveActiveSeason = (systemConfig?: SystemConfig): SeasonThemeKey | null => {
  if (!systemConfig) return null;
  const futureSeason = (systemConfig as SystemConfig & { activeSeason?: string }).activeSeason;
  if (
    futureSeason === 'winter' ||
    futureSeason === 'easter' ||
    futureSeason === 'summer' ||
    futureSeason === 'autumn'
  ) {
    return futureSeason;
  }
  if (systemConfig.winterThemeEnabled) {
    return 'winter';
  }
  return null;
};

interface SeasonalBannerProps {
  systemConfig: SystemConfig;
  language: 'sk' | 'en';
}

const SeasonalBanner: React.FC<SeasonalBannerProps> = ({ systemConfig, language }) => {
  const activeSeason = resolveActiveSeason(systemConfig);
  if (!activeSeason) return null;

  const theme = SEASONAL_THEMES[activeSeason];
  const customGreeting =
    (systemConfig as SystemConfig & { seasonalGreeting?: string }).seasonalGreeting?.trim() ||
    systemConfig.winterGreeting?.trim();

  const message = customGreeting || (language === 'sk' ? theme.defaultSk : theme.defaultEn);

  return (
    <div
      className={`w-full px-4 py-2 flex items-center justify-center relative no-print z-30 ${theme.containerClass}`}
    >
      <div className="max-w-7xl mx-auto w-full flex items-center justify-center gap-2.5 text-center">
        <span className="text-sm sm:text-base leading-none shrink-0" aria-hidden="true">
          {theme.leftIcon}
        </span>
        <p className={`font-seasonal text-lg sm:text-2xl leading-normal py-0.5 tracking-wide ${theme.textClass}`}>
          {message}
        </p>
        <span className="text-sm sm:text-base leading-none shrink-0" aria-hidden="true">
          {theme.rightIcon}
        </span>
      </div>
    </div>
  );
};

export default SeasonalBanner;
