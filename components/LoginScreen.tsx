
import React, { useState, useEffect } from 'react';
import { UserData, SystemConfig } from '../App';
import { useLanguage } from './LanguageContext';
import { APP_VERSION } from '../constants/version';
import { FestiveGarlandBar } from './WinterOverlay';

interface LoginScreenProps {
  onLoginSuccess: (username: string, role: 'ADMIN' | 'USER' | 'LEADER') => void;
  users: UserData[];
  systemConfig: SystemConfig;
}

const OrimLogo: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 370 80" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#2dd4bf" /> {/* teal-400 */}
        <stop offset="100%" stopColor="#059669" /> {/* emerald-600 */}
      </linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>
    
    {/* OK Unity Mark - Pulse remains for life, but discreet due to parent opacity */}
    <g className="animate-pulse-slow" style={{ animation: 'pulse 6s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}>
      {/* The "O" Ring Frame */}
      <path 
        d="M45 15C28.4315 15 15 28.4315 15 45C15 61.5685 28.4315 75 45 75C53.2843 75 60.7843 71.6421 66.2132 66.2132L57.7279 57.7279C54.5208 60.935 50.0208 63 45 63C35.0589 63 27 54.9411 27 45C27 35.0589 35.0589 27 45 27C50.0208 27 54.5208 29.065 57.7279 32.2721L66.2132 23.7868C60.7843 18.3579 53.2843 15 45 15Z" 
        fill="url(#logo-gradient)" 
      />
      
      {/* The "K" Stems */}
      <path 
        d="M50 45L72 23V37L58 45L72 53V67L50 45Z" 
        fill="white" 
      />
      
      {/* Accent Vertical Bar of the K */}
      <rect x="42" y="30" width="7" height="30" rx="1.5" fill="white" />
    </g>
    
    {/* Text Section - Preserved colors but low visibility via container */}
    <g transform="translate(95, 42)">
      <text 
        fill="white" 
        style={{ 
          font: '36px ui-sans-serif, system-ui', 
          textTransform: 'uppercase'
        }}
      >
        <tspan style={{ fontWeight: 900, letterSpacing: '0.02em' }}>ORIM</tspan>
        <tspan style={{ fontWeight: 400, letterSpacing: '0.08em' }}> KOTIVS</tspan>
      </text>
      <text 
        y="20" 
        fill="#cbd5e1" 
        style={{ 
          font: '700 10px ui-sans-serif, system-ui', 
          letterSpacing: '0.7em',
          textTransform: 'uppercase'
        }}
      >
        INTELLIGENCE
      </text>
    </g>
  </svg>
);

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, users, systemConfig }) => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const { t, language } = useLanguage();
  const isWinter = !!systemConfig.winterThemeEnabled;
  const winterGreetingText =
    systemConfig.winterGreeting?.trim() ||
    (language === 'sk'
      ? 'Pokojné a radostné vianočné sviatky praje tím Clamason'
      : 'Wishing you a joyful Christmas & happy holidays');
  const [showLicense, setShowLicense] = useState<boolean>(false);

  // IP Check State
  const [clientIP, setClientIP] = useState<string | null>(null);
  const [isIpAllowed, setIsIpAllowed] = useState<boolean>(true);
  const [loadingIp, setLoadingIp] = useState<boolean>(false);

  // Scheduled Maintenance Check
  const now = new Date();
  const currentISO = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
  const isScheduledMaintenance = systemConfig.maintenanceStart && systemConfig.maintenanceEnd && 
                                 currentISO >= systemConfig.maintenanceStart && 
                                 currentISO <= systemConfig.maintenanceEnd;
  const isMaintenance = systemConfig.maintenanceMode || isScheduledMaintenance;

  useEffect(() => {
      if (systemConfig.ipCheckEnabled) {
          setLoadingIp(true);
          fetch('https://api.ipify.org?format=json')
              .then(res => res.json())
              .then(data => {
                  setClientIP(data.ip);
                  checkIpAgainstWhitelist(data.ip);
              })
              .catch(err => {
                  console.error('IP fetch failed', err);
                  setClientIP('Unknown');
                  setIsIpAllowed(true); 
              })
              .finally(() => setLoadingIp(false));
      } else {
          setIsIpAllowed(true);
      }
  }, [systemConfig.ipCheckEnabled, systemConfig.allowedIPs]);

  const checkIpAgainstWhitelist = (ip: string) => {
      if (!systemConfig.allowedIPs || systemConfig.allowedIPs.length === 0) {
          setIsIpAllowed(true);
          return;
      }
      
      const allowed = systemConfig.allowedIPs.some(pattern => {
          if (pattern.includes('*')) {
              const prefix = pattern.split('*')[0];
              return ip.startsWith(prefix);
          }
          return pattern === ip;
      });
      setIsIpAllowed(allowed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedInputUsername = username.trim().toUpperCase();
    
    if (systemConfig.ipCheckEnabled && !isIpAllowed) {
        const foundUser = users.find(u => u.username.toUpperCase() === normalizedInputUsername);
        if (foundUser && foundUser.password === password) {
             if (foundUser.role === 'ADMIN') {
                 onLoginSuccess(foundUser.username, foundUser.role);
                 return;
             }
        }
        setError(t('ip_blocked_title')); 
        return;
    }

    const foundUser = users.find(u => u.username.toUpperCase() === normalizedInputUsername);

    if (foundUser && foundUser.password === password) {
      if (isMaintenance && foundUser.role !== 'ADMIN') {
          setError(t('login_error_maint'));
      } else {
          setError('');
          onLoginSuccess(foundUser.username, foundUser.role);
      }
    } else {
      setError(t('login_error'));
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto px-4">
      
      {/* High-End App Logo Section - Styled as a Watermark */}
      <div className="mb-12 w-full max-w-[340px] mx-auto transform opacity-[0.12] hover:opacity-25 hover:scale-[1.02] transition-all duration-1000 ease-in-out pointer-events-none sm:pointer-events-auto">
          <OrimLogo className="w-full h-auto" />
      </div>

      {/* Maintenance Banner */}
      {isMaintenance && (
          <div className="w-full mb-6 bg-yellow-900/40 border border-yellow-500/50 backdrop-blur-md p-4 rounded-2xl text-center animate-pulse shadow-2xl">
              <h3 className="text-sm font-black text-yellow-500 uppercase tracking-[0.2em]">{t('maint_active_title')}</h3>
              <p className="text-yellow-100/70 text-[10px] font-bold mt-1 uppercase">{t('maint_active_desc')}</p>
          </div>
      )}

      {/* IP Block Banner */}
      {systemConfig.ipCheckEnabled && !loadingIp && !isIpAllowed && (
           <div className="w-full mb-6 bg-red-900/40 border border-red-500/50 backdrop-blur-md p-4 rounded-2xl text-center shadow-2xl">
               <h3 className="text-sm font-black text-red-500 uppercase tracking-[0.2em]">{t('ip_blocked_title')}</h3>
               <p className="text-red-100/70 text-[10px] font-bold mt-1 uppercase">{t('ip_blocked_desc', { ip: clientIP || 'Unknown' })}</p>
           </div>
      )}

      <div className={`w-full p-8 sm:p-10 space-y-8 bg-slate-800/80 backdrop-blur-xl rounded-[2.5rem] relative overflow-hidden ${isWinter ? 'border border-sky-300/30 shadow-[0_20px_70px_rgba(14,165,233,0.22)]' : 'border border-white/5 shadow-[0_20px_70px_rgba(0,0,0,0.4)]'}`}>
        {isWinter && <FestiveGarlandBar />}
        {/* Decorative inner glow */}
        <div className={`absolute -top-24 -left-24 w-48 h-48 rounded-full blur-[80px] ${isWinter ? 'bg-sky-400/20' : 'bg-teal-500/10'}`}></div>
        {isWinter && <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-indigo-400/15 rounded-full blur-[80px]"></div>}
        
        {loadingIp && (
            <div className="absolute inset-0 bg-slate-900/90 flex items-center justify-center z-50">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-teal-400 text-[10px] font-black uppercase tracking-[0.3em]">{t('checking_ip')}</p>
                </div>
            </div>
        )}

        <div className="text-center relative z-10">
          {isWinter && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-200 text-[10px] font-black uppercase tracking-[0.2em] mb-3">
              <span>❄</span>
              <span>{language === 'sk' ? 'Vianočná edícia' : 'Holiday Edition'}</span>
              <span>❄</span>
            </div>
          )}
          <h2 className="text-2xl font-black text-[#97c21e] mb-2 whitespace-pre-line leading-tight tracking-tight">
            {`Clamason Task Manager\nv${(systemConfig.displayVersion || APP_VERSION).trim().replace(/^v/i, '') || APP_VERSION}`}
          </h2>
          {/* Jasnejšia farba podnadpisu */}
          <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">
            {t('login_subtitle')}
          </p>
          {isWinter && (
            <div className="mt-4 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500/10 via-emerald-500/10 to-sky-500/10 border border-sky-300/25">
              <p className="font-seasonal text-xl sm:text-2xl text-sky-100 leading-normal tracking-wide">
                🎄 {winterGreetingText} ✨
              </p>
            </div>
          )}
        </div>
        
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <input
                type="text"
                required
                autoFocus
                className="w-full h-14 bg-slate-900/50 border-2 border-slate-700/50 rounded-2xl px-6 text-white font-bold focus:outline-none focus:border-teal-500/50 transition-all uppercase placeholder:text-slate-500"
                placeholder={t('username').toUpperCase()}
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>
            <div>
              <input
                type="password"
                required
                className="w-full h-14 bg-slate-900/50 border-2 border-slate-700/50 rounded-2xl px-6 text-white font-bold focus:outline-none focus:border-teal-500/50 transition-all placeholder:text-slate-500"
                placeholder={t('password').toUpperCase()}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 py-3 rounded-xl">
              <p className="text-[10px] text-red-500 text-center font-black uppercase tracking-wider">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={systemConfig.ipCheckEnabled && !isIpAllowed}
            className={`w-full h-16 rounded-2xl font-black uppercase tracking-[0.25em] text-xs transition-all shadow-xl active:scale-[0.98] border-b-4 
                ${systemConfig.ipCheckEnabled && !isIpAllowed 
                  ? 'bg-slate-700 border-slate-800 text-slate-500 cursor-not-allowed opacity-50' 
                  : 'bg-teal-600 border-teal-800 hover:bg-teal-500 text-white shadow-[0_10px_30px_rgba(20,184,166,0.25)]'
                }`}
          >
            {t('login_btn')}
          </button>
        </form>
      </div>
      
      {/* Footer - Updated with custom string as requested */}
      <div className="mt-10 text-center space-y-2 flex flex-col items-center">
          <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.4em]">
            created by: Miroslav Svítok © 2026
          </p>
          <p className="text-[10px] font-semibold text-slate-400 tracking-wider">
            Licencované pre Clamason Slovakia, s.r.o. <span className="text-slate-500 font-medium">(Iba na interné použitie)</span>
          </p>
          <button 
            type="button" 
            onClick={() => setShowLicense(true)}
            className="text-[10px] font-bold text-teal-500 hover:text-teal-400 transition-all duration-200 uppercase tracking-widest cursor-pointer mt-0.5 hover:underline"
          >
            Viac o licencii
          </button>
      </div>

      {/* License Modal */}
      {showLicense && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl max-w-lg w-full relative transform transition-all scale-100 border-t-4 border-t-teal-500">
            <h3 className="text-sm font-black text-white uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
              <span className="w-1.5 h-3 bg-teal-500 rounded-sm"></span>
              Licenčné podmienky
            </h3>
            
            <div className="max-h-[60vh] overflow-y-auto pr-2 space-y-4 text-slate-300 text-xs leading-relaxed text-justify styled-scrollbar">
              <h4 className="font-extrabold text-teal-400 text-center uppercase tracking-wider text-[11px] mb-2">
                LICENČNÉ PODMIENKY POUŽÍVANIA SOFTVÉRU
              </h4>
              
              <div className="space-y-1">
                <h5 className="font-bold text-white text-[11px]">1. Úvodné ustanovenia</h5>
                <p className="text-slate-300">
                  Tento softvér (ďalej len „Aplikácia“) je autorským dielom v zmysle Autorského zákona. Výhradným vlastníkom všetkých majetkových a osobnostných autorských práv k Aplikácii je autor: <span className="text-white font-semibold">Miroslav Svítok</span> (ďalej len „Poskytovateľ“).
                </p>
              </div>

              <div className="space-y-1">
                <h5 className="font-bold text-white text-[11px]">2. Udelenie licencie</h5>
                <p className="text-slate-300">
                  Poskytovateľ udeľuje používateľovi (spoločnosti <span className="text-white font-semibold">Clamason Slovakia, s.r.o.</span>) bezodplatnú, nevýhradnú a neprenosnú licenciu na používanie Aplikácie, a to výhradne pre interné prevádzkové potreby spoločnosti. Táto licencia oprávňuje spoločnosť iba na spustenie a užívanie Aplikácie v stave, v akom sa nachádza.
                </p>
              </div>

              <div className="space-y-1">
                <h5 className="font-bold text-white text-[11px]">3. Obmedzenie práv a zákaz úprav</h5>
                <p className="text-slate-300">
                  Používateľ nesmie Aplikáciu ani žiadnu jej časť kopírovať, upravovať, prekladať, vykonávať spätnú analýzu (reverse engineering), dekompilovať, predávať, prenajímať, sublicencovať ani inak distribuovať tretím stranám bez predchádzajúceho písomného súhlasu Poskytovateľa.
                </p>
              </div>

              <div className="space-y-1">
                <h5 className="font-bold text-white text-[11px]">4. Odvolateľnosť licencie a ukončenie</h5>
                <p className="text-slate-300">
                  Licencia sa udeľuje na dobu neurčitú. Poskytovateľ si vyhradzuje výslovné právo kedykoľvek, bez udania dôvodu a s okamžitou platnosťou túto licenciu odvolať a ukončiť tak právo spoločnosti Aplikáciu používať. V prípade odvolania licencie alebo zániku oprávnenia je spoločnosť povinná okamžite prestať Aplikáciu používať a na výzvu Poskytovateľa ju odstrániť zo svojich zariadení a serverov.
                </p>
              </div>

              <div className="space-y-1">
                <h5 className="font-bold text-white text-[11px]">5. Vylúčenie zodpovednosti</h5>
                <p className="text-slate-300">
                  Aplikácia je poskytovaná „tak, ako stojí a leží“ (as is). Poskytovateľ nezodpovedá za žiadne priame, nepriame ani následné škody, ušlý zisk, stratu dát alebo prerušenie prevádzky, ktoré by spoločnosti vznikli v dôsledku používania alebo nemožnosti používanja Aplikácie. Spoločnosť používa Aplikáciu výhradne na vlastné riziko.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button 
                type="button"
                onClick={() => setShowLicense(false)}
                className="bg-slate-800 hover:bg-slate-700 active:scale-95 text-teal-400 hover:text-teal-300 px-5 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all border border-slate-700 cursor-pointer"
              >
                Zavrieť
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginScreen;
