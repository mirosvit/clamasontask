import React, { useState, useEffect, useCallback } from 'react';
import LoginScreen from './components/LoginScreen';
import AppAuthenticated from './AppAuthenticated';
import VersionMismatchModal from './components/modals/VersionMismatchModal';
import { WinterOverlay } from './components/WinterOverlay';
import { useAppSecurity } from './hooks/useAppSecurity';
import { useVersionCheck } from './hooks/useVersionCheck';
import { DataProvider, useData } from './context/DataContext';
import { SystemConfig, UserData, Task, DBItem, MapSector, PriorityLevel, InventorySession, Notification, PartRequest, BOMRequest, BreakSchedule, SystemBreak, BOMComponent, Role, Permission } from './types/appTypes';

// Export types for backward compatibility with components
export type { 
  UserData, Task, DBItem, MapSector, PriorityLevel, InventorySession,
  Notification, PartRequest, BOMRequest, BreakSchedule, SystemBreak,
  BOMComponent, Role, Permission, SystemConfig 
};

// --- INNER COMPONENT (Consumes Context) ---
const AppContent = ({ 
  isAuthenticated, 
  currentUser, 
  currentUserRole, 
  onLoginSuccess, 
  onLogout, 
  systemConfig, 
  isUnlocked, 
  onUnlockAttempt, 
  onUpdateAdminKey, 
  onToggleAdminLock, 
  onUpdateSystemConfig, 
  installPrompt, 
  onInstallApp 
}: any) => {
  const { users } = useData(); 
  const [unlockKey, setUnlockKey] = useState("");

  // SERVICE MODE WATCHER: Okamžité vyhodenie ne-adminov pri zapnutí údržby alebo hromadnom odhlásení
  useEffect(() => {
    if (isAuthenticated && currentUserRole !== 'ADMIN') {
      const nowMs = Date.now();
      
      // Prevod plánovaných časov na milisekundy pre presné porovnanie
      const startMs = systemConfig.maintenanceStart ? new Date(systemConfig.maintenanceStart).getTime() : null;
      const endMs = systemConfig.maintenanceEnd ? new Date(systemConfig.maintenanceEnd).getTime() : null;
      
      const isScheduled = startMs && endMs && nowMs >= startMs && nowMs <= endMs;
      
      if (systemConfig.maintenanceMode || isScheduled) {
        onLogout();
        return;
      }

      // Kontrola hromadného odhlásenia všetkých na aktívnych zariadeniach
      if (systemConfig.lastForceLogout) {
        const storedLoginTime = localStorage.getItem('app_login_time');
        const loginTime = storedLoginTime ? parseInt(storedLoginTime, 10) : 0;
        if (loginTime < systemConfig.lastForceLogout) {
          onLogout();
        }
      }
    }
  }, [systemConfig.maintenanceMode, systemConfig.maintenanceStart, systemConfig.maintenanceEnd, systemConfig.lastForceLogout, isAuthenticated, currentUserRole, onLogout]);

  if (!isAuthenticated) {
    return (
      <LoginScreen 
        onLoginSuccess={onLoginSuccess} 
        users={users} 
        systemConfig={systemConfig} 
      />
    );
  }

  // Admin Lock Screen
  if (currentUserRole === 'ADMIN' && systemConfig.adminLockEnabled && !isUnlocked) {
    return (
        <div className="flex flex-col items-center justify-center p-10 bg-gray-900 w-full h-full">
            <div className="flex flex-col items-center justify-center p-10 bg-gray-800 rounded-3xl border-2 border-amber-600 shadow-[0_0_50px_rgba(217,119,6,0.2)] max-w-md w-full">
                <div className="text-amber-500 mb-6 animate-pulse">
                    <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                </div>
                <h2 className="text-white text-2xl font-black mb-2 tracking-widest uppercase text-center">Zabezpečený prístup</h2>
                <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-8 text-center leading-relaxed">Zadajte kľúč pre prístup k nastaveniam</p>
                
                <input 
                    type="password" 
                    inputMode="numeric"
                    value={unlockKey} 
                    onChange={(e) => setUnlockKey(e.target.value)}
                    placeholder="ADMIN KĽÚČ"
                    className="w-full bg-slate-900 border-2 border-slate-700 text-white text-center px-4 py-4 rounded-2xl mb-4 focus:border-amber-500 outline-none font-mono text-2xl"
                    onKeyDown={(e) => e.key === 'Enter' && onUnlockAttempt(unlockKey)}
                />
                
                <button 
                    onClick={() => onUnlockAttempt(unlockKey)}
                    className="w-full py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl font-black transition-all shadow-xl active:scale-95 border-b-4 border-amber-800 mb-6"
                >
                    ODOMKNÚŤ SYSTÉM
                </button>

                <div className="w-full pt-6 border-t border-slate-700 flex flex-col items-center gap-4">
                    <button onClick={onLogout} className="text-slate-500 hover:text-white text-[10px] uppercase font-black tracking-widest transition-colors">Odhlásiť sa</button>
                    
                    {/* EMERGENCY RECOVERY INFO */}
                    <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5 text-center">
                        <p className="text-[9px] text-slate-600 font-bold uppercase mb-2">Zabudli ste kľúč?</p>
                        <a 
                            href="https://console.firebase.google.com/u/0/project/sklad-ulohy/firestore/databases/-default-/data/~2Fsystem_data~2Fconfig"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[9px] text-amber-500/60 hover:text-amber-400 font-black uppercase tracking-tighter underline"
                        >
                            Resetovať cez Firebase Console
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
  }

  return (
    <AppAuthenticated
      currentUser={currentUser}
      currentUserRole={currentUserRole}
      onLogout={onLogout}
      systemConfig={systemConfig}
      onUpdateSystemConfig={onUpdateSystemConfig}
      onUpdateAdminKey={onUpdateAdminKey}
      onToggleAdminLock={onToggleAdminLock}
      installPrompt={installPrompt}
      onInstallApp={onInstallApp}
    />
  );
};

// --- MAIN COMPONENT ---
const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<string>('');
  const [currentUserRole, setCurrentUserRole] = useState<'ADMIN' | 'USER' | 'LEADER'>('USER');
  const { versionMismatch } = useVersionCheck();
  const [isSnowMuted, setIsSnowMuted] = useState<boolean>(() => localStorage.getItem('winter_snow_hidden') === 'true');

  useEffect(() => {
    const syncSnowPref = () => {
      setIsSnowMuted(localStorage.getItem('winter_snow_hidden') === 'true');
    };
    window.addEventListener('winter-snow-pref-changed', syncSnowPref);
    window.addEventListener('storage', syncSnowPref);
    return () => {
      window.removeEventListener('winter-snow-pref-changed', syncSnowPref);
      window.removeEventListener('storage', syncSnowPref);
    };
  }, []);

  // Security Hooks
  const { 
    isUnlocked, 
    setIsUnlocked, 
    systemConfig, 
    handleUnlockAttempt, 
    handleUpdateAdminKey, 
    handleUpdateSystemConfig 
  } = useAppSecurity(currentUserRole, isAuthenticated);

  // Auth Restoration
  useEffect(() => {
    const storedUser = localStorage.getItem('app_user');
    const storedRole = localStorage.getItem('app_role');
    if (storedUser && storedRole) {
      setCurrentUser(storedUser);
      setCurrentUserRole(storedRole as any);
      setIsAuthenticated(true);
      // Ak obnovujeme reláciu a nemáme nastavený čas prihlásenia, vytvoríme ho
      if (!localStorage.getItem('app_login_time')) {
        localStorage.setItem('app_login_time', Date.now().toString());
      }
    }
  }, []);

  const handleLogin = (u: string, r: any) => { 
    localStorage.setItem('app_user', u); 
    localStorage.setItem('app_role', r); 
    localStorage.setItem('app_login_time', Date.now().toString());
    
    if (r !== 'ADMIN' || !systemConfig.adminLockEnabled) { 
        sessionStorage.setItem('app_unlocked', 'true'); 
    }

    // Prístup 1: Automatický soft reload pre okamžité stiahnutie najnovšieho kódu / cache
    window.location.reload();
  };

  const handleLogout = useCallback(() => { 
    setIsAuthenticated(false); 
    setIsUnlocked(false);
    setCurrentUser(''); 
    setCurrentUserRole('USER'); 
    localStorage.removeItem('app_user'); 
    localStorage.removeItem('app_role'); 
    sessionStorage.removeItem('app_unlocked');
  }, [setIsUnlocked]);

  // PWA Logic
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then((result: any) => {
      if (result.outcome === 'accepted') setInstallPrompt(null);
    });
  };

  return (
    <div className={`min-h-screen bg-gray-900 flex flex-col ${!isAuthenticated ? 'items-center justify-center' : ''}`}>
       <DataProvider isAuthenticated={isAuthenticated} currentUserRole={currentUserRole}>
          <AppContent 
             isAuthenticated={isAuthenticated}
             currentUser={currentUser}
             currentUserRole={currentUserRole}
             onLoginSuccess={handleLogin}
             onLogout={handleLogout}
             systemConfig={systemConfig}
             isUnlocked={isUnlocked}
             onUnlockAttempt={handleUnlockAttempt}
             onUpdateAdminKey={handleUpdateAdminKey}
             onToggleAdminLock={(val: boolean) => handleUpdateSystemConfig({ adminLockEnabled: val })}
             onUpdateSystemConfig={handleUpdateSystemConfig}
              installPrompt={installPrompt}
              onInstallApp={handleInstallApp}
           />
        </DataProvider>
        <WinterOverlay enabled={!!systemConfig.winterThemeEnabled && !isSnowMuted} />
        {versionMismatch && <VersionMismatchModal info={versionMismatch} displayVersion={systemConfig.displayVersion} />}
     </div>
   );
 };

export default App;