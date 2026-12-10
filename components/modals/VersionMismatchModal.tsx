import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../LanguageContext';
import { VersionMismatchInfo, clearAppCachesAndServiceWorkers } from '../../hooks/useVersionCheck';

interface VersionMismatchModalProps {
  info: VersionMismatchInfo;
  displayVersion?: string;
}

const VersionMismatchModal: React.FC<VersionMismatchModalProps> = ({ info, displayVersion }) => {
  const { language } = useLanguage();
  const [isResetting, setIsResetting] = useState(false);

  const handleHardRestart = async () => {
    setIsResetting(true);
    await clearAppCachesAndServiceWorkers();
    const cleanUrl = `${window.location.origin}${window.location.pathname}?v=${Date.now()}`;
    window.location.replace(cleanUrl);
  };

  const serverBuildTime = info.serverBuiltAt
    ? new Date(info.serverBuiltAt).toLocaleString(language === 'sk' ? 'sk-SK' : 'en-US', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/95 backdrop-blur-lg p-4 select-none"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-slate-900 border-2 border-red-500 rounded-3xl shadow-[0_0_80px_rgba(239,68,68,0.35)] w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-red-500/15 p-6 border-b border-red-500/25 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-900 border-2 border-red-500 flex items-center justify-center mx-auto mb-4 shadow-lg animate-pulse">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-9 w-9 text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.2}
                d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight leading-tight">
            {language === 'sk'
              ? 'POUŽÍVATE ZASTARANÚ VERZIU APLIKÁCIE'
              : 'OUTDATED APPLICATION VERSION'}
          </h2>
          <p className="text-xs font-bold text-red-300 uppercase tracking-widest mt-2">
            {language === 'sk'
              ? 'Na serveri je dostupná nová aktualizácia'
              : 'A new update is available on the server'}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-800/70 p-4 rounded-2xl border border-slate-700 text-center">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
                {language === 'sk' ? 'Vaša verzia' : 'Your version'}
              </p>
              <p className="text-xl font-mono font-black text-red-400">
                v{info.currentVersion}
              </p>
            </div>
            <div className="bg-emerald-950/30 p-4 rounded-2xl border border-emerald-500/40 text-center">
              <p className="text-[10px] font-black text-emerald-400/80 uppercase tracking-widest mb-1">
                {language === 'sk' ? 'Nová verzia' : 'Latest version'}
              </p>
              <p className="text-xl font-mono font-black text-emerald-400">
                v{(displayVersion || info.serverVersion).trim().replace(/^v/i, '') || info.serverVersion}
              </p>
              {serverBuildTime && (
                <p className="text-[10px] font-mono text-emerald-300/70 mt-1">
                  {serverBuildTime}
                </p>
              )}
            </div>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 space-y-2">
            <p className="text-sm sm:text-base font-black text-amber-300 uppercase tracking-wide text-center">
              {language === 'sk'
                ? 'Aplikáciu úplne zatvorte a otvorte ju nanovo'
                : 'Please completely close and reopen the application'}
            </p>
            <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed text-center">
              {language === 'sk'
                ? 'Zatvorte všetky otvorené okná a karty aplikácie (na tablete ju odstráňte aj zo zoznamu spustených aplikácií) a potom ju znova otvorte. Vyrovnávacia pamäť bola na pozadí automaticky vyčistená.'
                : 'Close all open windows and tabs of the application (on a tablet, swipe it closed from recent apps) and open it again. Cached files have been cleared automatically.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleHardRestart}
            disabled={isResetting}
            className="w-full py-4 px-5 bg-red-600 hover:bg-red-500 disabled:bg-slate-700 text-white rounded-2xl font-black uppercase text-xs tracking-[0.15em] transition-all shadow-lg active:scale-95 cursor-pointer"
          >
            {isResetting
              ? language === 'sk'
                ? 'ČISTÍM CACHE A REŠTARTUJEM...'
                : 'CLEARING CACHE & RESTARTING...'
              : language === 'sk'
                ? 'VYČISTIŤ CACHE A SKÚSIŤ REŠTART'
                : 'CLEAR CACHE & TRY RESTART'}
          </button>

          <p className="text-[11px] text-slate-500 font-bold text-center">
            {language === 'sk'
              ? 'Ak toto okno po reštarte nezmizne, úplne zatvorte prehliadač / okno aplikácie a spustite ju znova.'
              : 'If this window still appears after restarting, completely close the browser or app window and launch it again.'}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default VersionMismatchModal;
