import React, { useState, useEffect } from 'react';
import { DBItem, BreakSchedule, SystemConfig } from '../../types/appTypes';
import { useLanguage } from '../LanguageContext';
import { useData } from '../../context/DataContext';
import { TAB_CONFIG, DEFAULT_TAB_ORDER } from '../../constants/uiConstants';
import { APP_VERSION, APP_BUILD_ID } from '../../constants/version';

interface SystemSectionProps {
  missingReasons: DBItem[];
  erpReasons?: DBItem[];
  supportActivities?: DBItem[];
  breakSchedules: BreakSchedule[];
  onAddMissingReason: (val: string) => void;
  onDeleteMissingReason: (id: string) => void;
  onAddERPReason?: (val: string) => void;
  onDeleteERPReason?: (id: string) => void;
  onAddSupportActivity?: (val: string) => void;
  onDeleteSupportActivity?: (id: string) => void;
  onAddBreakSchedule: (start: string, end: string) => void;
  onDeleteBreakSchedule: (id: string) => void;
  onUpdateAdminKey: (oldK: string, newK: string) => Promise<void>;
  isAdminLockEnabled: boolean;
  onToggleAdminLock: (val: boolean) => void;
  systemConfig: SystemConfig;
  onUpdateSystemConfig: (config: Partial<SystemConfig>) => void;
}

const Icons = {
  Trash: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>,
  Megaphone: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>,
  UserGroup: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
  ArrowUp: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" /></svg>,
  ArrowDown: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" /></svg>,
  Layout: () => <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>,
  Eye: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>,
  EyeOff: () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>,
  Exclamation: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
  Sparkles: () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-7.714 2.143L11 21l-2.286-6.857L1 12l7.714-2.143L11 3z" /></svg>
};

const SystemSection: React.FC<SystemSectionProps> = ({ 
  missingReasons, erpReasons = [], supportActivities = [], breakSchedules, onAddMissingReason, onDeleteMissingReason,
  onAddERPReason, onDeleteERPReason, onAddSupportActivity, onDeleteSupportActivity, onAddBreakSchedule, onDeleteBreakSchedule, onUpdateAdminKey,
  isAdminLockEnabled, onToggleAdminLock, systemConfig, onUpdateSystemConfig
}) => {
  const { t, language } = useLanguage();
  const { onBroadcastNotification, users } = useData();
  
  const [newMissingReason, setNewMissingReason] = useState('');
  const [newERPReason, setNewERPReason] = useState('');
  const [newSupportActivity, setNewSupportActivity] = useState('');
  const [newBreakStart, setNewBreakStart] = useState('');
  const [newBreakEnd, setNewBreakEnd] = useState('');

  const [oldKey, setOldKey] = useState('');
  const [newKey, setNewKey] = useState('');
  const [confirmKey, setConfirmKey] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [showOldKey, setShowOldKey] = useState(false);

  // Broadcast State
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(true);
  const [forceRefresh, setForceRefresh] = useState(false);

  // Tab Order State
  const [localTabOrder, setLocalTabOrder] = useState<string[]>([]);
  const [hasOrderChanged, setHasOrderChanged] = useState(false);

  // App Display Version State
  const [displayVersionInput, setDisplayVersionInput] = useState<string>(systemConfig.displayVersion || APP_VERSION);
  const [isSavingVersion, setIsSavingVersion] = useState(false);

  // Winter Theme State
  const [winterGreetingInput, setWinterGreetingInput] = useState<string>(systemConfig.winterGreeting || '');
  const [isSavingWinter, setIsSavingWinter] = useState(false);

  useEffect(() => {
    setLocalTabOrder(systemConfig.tabOrder || DEFAULT_TAB_ORDER);
  }, [systemConfig.tabOrder]);

  useEffect(() => {
    setDisplayVersionInput(systemConfig.displayVersion || APP_VERSION);
  }, [systemConfig.displayVersion]);

  useEffect(() => {
    setWinterGreetingInput(systemConfig.winterGreeting || '');
  }, [systemConfig.winterGreeting]);

  const handleToggleWinterTheme = async () => {
    setIsSavingWinter(true);
    try {
      await onUpdateSystemConfig({ winterThemeEnabled: !systemConfig.winterThemeEnabled });
    } finally {
      setIsSavingWinter(false);
    }
  };

  const handleSaveWinterGreeting = async () => {
    setIsSavingWinter(true);
    try {
      await onUpdateSystemConfig({ winterGreeting: winterGreetingInput.trim() });
      alert(language === 'sk' ? 'Vianočný odkaz bol uložený.' : 'Winter greeting saved.');
    } finally {
      setIsSavingWinter(false);
    }
  };

  const handleResetWinterGreeting = async () => {
    setIsSavingWinter(true);
    try {
      await onUpdateSystemConfig({ winterGreeting: '' });
      setWinterGreetingInput('');
      alert(language === 'sk' ? 'Odkaz bol obnovený na predvolený text.' : 'Winter greeting reset to default.');
    } finally {
      setIsSavingWinter(false);
    }
  };

  const handleSaveDisplayVersion = async () => {
    const cleaned = displayVersionInput.trim().replace(/^v/i, '');
    if (!cleaned) {
      alert(language === 'sk' ? 'Zadajte platné číslo verzie (napr. 1.5.7).' : 'Enter a valid version number (e.g. 1.5.7).');
      return;
    }
    setIsSavingVersion(true);
    try {
      await onUpdateSystemConfig({ displayVersion: cleaned });
      setDisplayVersionInput(cleaned);
      alert(language === 'sk' ? `Zobrazovaná verzia bola zmenená na v${cleaned}.` : `Displayed version updated to v${cleaned}.`);
    } finally {
      setIsSavingVersion(false);
    }
  };

  const handleResetDisplayVersion = async () => {
    setIsSavingVersion(true);
    try {
      await onUpdateSystemConfig({ displayVersion: '' });
      setDisplayVersionInput(APP_VERSION);
      alert(language === 'sk' ? `Verzia bola obnovená na hodnotu buildu (v${APP_VERSION}).` : `Version reset to build version (v${APP_VERSION}).`);
    } finally {
      setIsSavingVersion(false);
    }
  };

  const moveTab = (index: number, direction: 'up' | 'down') => {
    const newOrder = [...localTabOrder];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;

    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIndex];
    newOrder[targetIndex] = temp;

    setLocalTabOrder(newOrder);
    setHasOrderChanged(true);
  };

  const handleSaveTabOrder = async () => {
    await onUpdateSystemConfig({ tabOrder: localTabOrder });
    setHasOrderChanged(false);
    alert(language === 'sk' ? 'Usporiadanie menu bolo uložené.' : 'Tab order saved.');
  };

  const resetToDefaultOrder = () => {
    setLocalTabOrder(DEFAULT_TAB_ORDER);
    setHasOrderChanged(true);
  };

  const toggleRecipient = (username: string) => {
    setSelectAll(false);
    setSelectedRecipients(prev => 
      prev.includes(username) ? prev.filter(u => u !== username) : [...prev, username]
    );
  };

  const handleToggleAll = () => {
    const newState = !selectAll;
    setSelectAll(newState);
    if (newState) setSelectedRecipients([]);
  };

  const handleUpdateKey = async () => {
    if (!isAdminLockEnabled) return;
    if (!oldKey && !systemConfig.adminKey) {
        // Init state
    } else if (!oldKey || !newKey || !confirmKey) {
        alert(language === 'sk' ? 'Prosím, vyplňte všetky polia.' : 'Please fill all fields.');
        return;
    }
    if (newKey !== confirmKey) {
        alert(language === 'sk' ? 'Nové kľúče sa nezhodujú.' : 'New keys do not match.');
        return;
    }

    setIsUpdating(true);
    try {
        await onUpdateAdminKey(oldKey, newKey);
        setOldKey('');
        setNewKey('');
        setConfirmKey('');
    } catch (e) {
        // Error handled in hook
    } finally {
        setIsUpdating(false);
    }
  };

  const handleBroadcast = async () => {
    if (!broadcastMsg.trim()) return;
    
    const recipientCount = selectAll ? users.length : selectedRecipients.length;
    if (recipientCount === 0) {
        alert(language === 'sk' ? 'Vyberte aspoň jedného príjemcu.' : 'Select at least one recipient.');
        return;
    }

    if (!window.confirm(language === 'sk' ? `Odoslať túto správu ${recipientCount} užívateľom?` : `Send this message to ${recipientCount} users?`)) return;
    
    setIsBroadcasting(true);
    const author = localStorage.getItem('app_user') || 'ADMIN';
    
    await onBroadcastNotification(broadcastMsg, author, selectAll ? undefined : selectedRecipients, forceRefresh);
    
    setBroadcastMsg('');
    setForceRefresh(false);
    setIsBroadcasting(false);
    alert(language === 'sk' ? 'Správa bola rozoslaná.' : 'Message broadcasted.');
  };

  const cardClass = "bg-gray-800/40 border border-slate-700/50 rounded-2xl p-6 shadow-2xl backdrop-blur-sm";
  const inputClass = "w-full h-12 bg-slate-800/80 border border-slate-700 rounded-xl px-4 text-white text-base focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition-all font-mono placeholder-gray-500 uppercase";
  const labelClass = "block text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-3";

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* BROADCAST SECTION */}
      <div className="bg-indigo-900/10 border-2 border-indigo-500/30 rounded-3xl p-6 shadow-xl ring-1 ring-indigo-500/20">
          <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-indigo-500/20 rounded-xl text-indigo-400">
                  <Icons.Megaphone />
              </div>
              <div>
                  <h3 className="text-xl font-black text-white uppercase tracking-tighter">HROMADNÁ SPRÁVA</h3>
                  <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Odoslať notifikáciu vybraným užívateľom</p>
              </div>
          </div>

          <div className="space-y-6">
              <div className="bg-slate-950/50 p-4 rounded-2xl border border-indigo-500/20">
                  <div className="flex items-center justify-between mb-4 px-2">
                      <div className="flex items-center gap-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                          <Icons.UserGroup />
                          PRÍJEMCOVIA
                      </div>
                      <button 
                        onClick={handleToggleAll}
                        className={`text-[10px] font-black px-3 py-1 rounded-full border transition-all ${selectAll ? 'bg-indigo-500 text-white border-indigo-400 shadow-md' : 'bg-slate-800 text-slate-500 border-slate-700'}`}
                      >
                        VŠETCI PRIHLÁSENÍ
                      </button>
                  </div>
                  
                  {!selectAll && (
                      <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto custom-scrollbar p-1 animate-fade-in">
                          {users.map(u => (
                              <button
                                  key={u.username}
                                  onClick={() => toggleRecipient(u.username)}
                                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide border transition-all ${selectedRecipients.includes(u.username) ? 'bg-teal-600/20 border-teal-500 text-teal-400' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
                              >
                                  {u.nickname || u.username}
                              </button>
                          ))}
                      </div>
                  )}
              </div>

              <div className="flex gap-3">
                  <div className="flex-1 space-y-4">
                      <textarea 
                          value={broadcastMsg}
                          onChange={(e) => setBroadcastMsg(e.target.value)}
                          placeholder="ZADAJTE TEXT SPRÁVY..."
                          className="w-full bg-slate-950 border border-indigo-500/30 rounded-2xl px-5 py-4 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all font-medium placeholder-slate-700 resize-none h-24"
                      />
                      <div className="flex items-center gap-3 px-2">
                          <label className="relative inline-flex items-center cursor-pointer">
                              <input 
                                type="checkbox" 
                                checked={forceRefresh}
                                onChange={(e) => setForceRefresh(e.target.checked)}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                          </label>
                          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
                              VYNÚTIŤ OBNOVENIE APLIKÁCIE (REFRESH)
                          </span>
                      </div>
                  </div>
                  <button 
                      onClick={handleBroadcast}
                      disabled={isBroadcasting || !broadcastMsg.trim() || (!selectAll && selectedRecipients.length === 0)}
                      className="w-32 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-2xl font-black shadow-lg transition-all active:scale-95 border-2 border-indigo-500 uppercase tracking-widest text-[10px]"
                  >
                      {isBroadcasting ? '...' : 'ODOSLAŤ'}
                  </button>
              </div>
          </div>
      </div>

      {/* TAB ORDER MANAGEMENT SECTION */}
      <div className={cardClass}>
        <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-3">
                <div className="p-3 bg-teal-500/10 rounded-xl text-teal-400 border border-teal-500/20">
                    <Icons.Layout />
                </div>
                <div>
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter">USPORIADANIE NAVIGÁCIE</h3>
                    <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Zmeňte poradie kariet v hlavnom menu</p>
                </div>
            </div>
            <div className="flex gap-2">
                <button 
                    onClick={resetToDefaultOrder}
                    className="h-10 px-4 rounded-lg bg-slate-800 text-slate-400 border border-slate-700 text-[9px] font-black uppercase tracking-widest hover:text-white transition-all"
                >
                    RESET
                </button>
                {hasOrderChanged && (
                    <button 
                        onClick={handleSaveTabOrder}
                        className="h-10 px-6 rounded-lg bg-teal-600 text-white border-2 border-teal-500 text-[10px] font-black uppercase tracking-widest shadow-lg animate-pulse"
                    >
                        ULOŽIŤ ZMENY
                    </button>
                )}
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {localTabOrder.map((tabId, idx) => {
                const config = TAB_CONFIG.find(c => c.id === tabId);
                if (!config) return null;
                return (
                    <div key={tabId} className="bg-slate-950/40 p-4 rounded-xl border border-white/5 flex items-center justify-between group">
                        <div className="flex items-center gap-4">
                            <span className="text-[10px] font-black text-slate-700 font-mono w-4">{idx + 1}.</span>
                            <span className="text-xs font-black text-slate-300 uppercase tracking-wider">{t(config.labelKey as any)}</span>
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                                onClick={() => moveTab(idx, 'up')} 
                                disabled={idx === 0}
                                className="p-2 rounded bg-slate-800 text-slate-500 hover:text-teal-400 disabled:opacity-10"
                            >
                                <Icons.ArrowUp />
                            </button>
                            <button 
                                onClick={() => moveTab(idx, 'down')} 
                                disabled={idx === localTabOrder.length - 1}
                                className="p-2 rounded bg-slate-800 text-slate-500 hover:text-teal-400 disabled:opacity-10"
                            >
                                <Icons.ArrowDown />
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* REASONS */}
        <div className={cardClass}>
          <h3 className="text-xl font-black text-white mb-6 uppercase tracking-tighter">DÔVODY CHÝBANIA</h3>
          <div className="space-y-4 max-h-60 overflow-y-auto custom-scrollbar pr-2 mb-6">
            {missingReasons.map(r => (
              <div key={r.id} className="flex justify-between items-center bg-slate-950/30 p-3 rounded-xl border border-white/5 group">
                <span className="text-sm font-bold text-slate-300 uppercase">{r.value}</span>
                <button onClick={() => onDeleteMissingReason(r.id)} className="text-slate-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Icons.Trash /></button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input value={newMissingReason} onChange={e=>setNewMissingReason(e.target.value)} placeholder="NOVÝ DÔVOD" className={inputClass} />
            <button onClick={()=>{if(newMissingReason.trim()){onAddMissingReason(newMissingReason.trim()); setNewMissingReason('');}}} className="bg-teal-600 hover:bg-teal-500 text-white px-6 rounded-xl font-black text-xs uppercase tracking-widest border-2 border-teal-500 shadow-lg">PRIDAŤ</button>
          </div>
        </div>

        {/* ERP BLOCKAGE REASONS */}
        <div className={cardClass}>
          <div className="flex items-center gap-2 mb-6">
            <div className="p-1.5 bg-orange-500/20 text-orange-400 rounded-lg">
              <Icons.Exclamation />
            </div>
            <h3 className="text-xl font-black text-white uppercase tracking-tighter">DÔVODY CHÝB ODVODU</h3>
          </div>
          <div className="space-y-4 max-h-60 overflow-y-auto custom-scrollbar pr-2 mb-6">
            {erpReasons.length > 0 ? (
              erpReasons.map(r => (
                <div key={r.id} className="flex justify-between items-center bg-slate-950/30 p-3 rounded-xl border border-white/5 group">
                  <span className="text-sm font-bold text-orange-200 uppercase">{r.value}</span>
                  {onDeleteERPReason && (
                    <button onClick={() => onDeleteERPReason(r.id)} className="text-slate-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Icons.Trash /></button>
                  )}
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-600 text-xs font-bold uppercase tracking-wider">
                ŽIADNE DÔVODY CHÝB ODVODU
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <input value={newERPReason} onChange={e=>setNewERPReason(e.target.value)} placeholder="NOVÝ DÔVOD CHYBY" className={inputClass} />
            <button onClick={()=>{if(newERPReason.trim() && onAddERPReason){onAddERPReason(newERPReason.trim()); setNewERPReason('');}}} className="bg-orange-600 hover:bg-orange-500 text-white px-6 rounded-xl font-black text-xs uppercase tracking-widest border-2 border-orange-500 shadow-lg">PRIDAŤ</button>
          </div>
        </div>

        {/* PREDEFINED SUPPORT ACTIVITIES */}
        <div className={cardClass}>
          <div className="flex items-center gap-2 mb-6">
            <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg">
              <Icons.Sparkles />
            </div>
            <h3 className="text-xl font-black text-white uppercase tracking-tighter">
              {language === 'sk' ? 'SUPPORT AKTIVITY (PREDVOĽBY)' : 'SUPPORT ACTIVITIES (PRESETS)'}
            </h3>
          </div>
          <div className="space-y-4 max-h-60 overflow-y-auto custom-scrollbar pr-2 mb-6">
            {supportActivities.length > 0 ? (
              supportActivities.map(act => (
                <div key={act.id} className="flex justify-between items-center bg-slate-950/30 p-3 rounded-xl border border-white/5 group">
                  <span className="text-sm font-bold text-emerald-300 uppercase">{act.value}</span>
                  {onDeleteSupportActivity && (
                    <button onClick={() => onDeleteSupportActivity(act.id)} className="text-slate-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Icons.Trash /></button>
                  )}
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-600 text-xs font-bold uppercase tracking-wider">
                {language === 'sk' ? 'ŽIADNE PREDDEFINOVANÉ AKTIVITY' : 'NO PREDEFINED ACTIVITIES'}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <input
              value={newSupportActivity}
              onChange={e => setNewSupportActivity(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && newSupportActivity.trim() && onAddSupportActivity) {
                  onAddSupportActivity(newSupportActivity.trim().toUpperCase());
                  setNewSupportActivity('');
                }
              }}
              placeholder={language === 'sk' ? 'NAPR. VYSYPAŤ ODPAD' : 'E.G. EMPTY TRASH'}
              className={inputClass}
            />
            <button
              onClick={() => {
                if (newSupportActivity.trim() && onAddSupportActivity) {
                  onAddSupportActivity(newSupportActivity.trim().toUpperCase());
                  setNewSupportActivity('');
                }
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 rounded-xl font-black text-xs uppercase tracking-widest border-2 border-emerald-500 shadow-lg"
            >
              {language === 'sk' ? 'PRIDAŤ' : 'ADD'}
            </button>
          </div>
        </div>

        {/* BREAKS */}
        <div className={cardClass}>
          <h3 className="text-xl font-black text-white mb-6 uppercase tracking-tighter">PLÁNOVANÉ PRESTÁVKY</h3>
          <div className="space-y-4 max-h-60 overflow-y-auto custom-scrollbar pr-2 mb-6">
            {breakSchedules.map(b => (
              <div key={b.id} className="flex justify-between items-center bg-slate-950/30 p-3 rounded-xl border border-white/5 group">
                <span className="text-sm font-bold text-amber-500 font-mono">{b.startTime} - {b.endTime}</span>
                <button onClick={() => onDeleteBreakSchedule(b.id)} className="text-slate-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Icons.Trash /></button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input type="time" value={newBreakStart} onChange={e=>setNewBreakStart(e.target.value)} className={inputClass} />
            <input type="time" value={newBreakEnd} onChange={e=>setNewBreakEnd(e.target.value)} className={inputClass} />
            <button onClick={()=>{if(newBreakStart && newBreakEnd){onAddBreakSchedule(newBreakStart, newBreakEnd); setNewBreakStart(''); setNewBreakEnd('');}}} className="bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest border-2 border-amber-500 shadow-lg">PRIDAŤ</button>
          </div>
        </div>
      </div>

      {/* APP VERSION SETTINGS */}
      <div className={cardClass}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-800 pb-5">
          <div>
            <h3 className="text-xl font-black text-white uppercase tracking-tighter">
              {language === 'sk' ? 'VERZIA APLIKÁCIE' : 'APPLICATION VERSION'}
            </h3>
            <p className="text-slate-400 text-xs font-medium mt-1">
              {language === 'sk'
                ? 'Nastavenie čísla verzie zobrazovaného na prihlasovacej obrazovke (napr. 1.5.7).'
                : 'Set the version number displayed on the login screen (e.g. 1.5.7).'}
            </p>
          </div>
          <div className="text-left sm:text-right bg-slate-950/50 px-4 py-2.5 rounded-xl border border-slate-800">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
              {language === 'sk' ? 'Verzia kódu (Build)' : 'Code Build Version'}
            </p>
            <p className="text-xs font-mono font-bold text-teal-400 mt-0.5">
              v{APP_VERSION} <span className="text-slate-500">({APP_BUILD_ID})</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className={labelClass}>
              {language === 'sk' ? 'ZOBRAZOVANÁ VERZIA' : 'DISPLAYED VERSION'}
            </label>
            <input
              type="text"
              value={displayVersionInput}
              onChange={(e) => setDisplayVersionInput(e.target.value)}
              placeholder={APP_VERSION}
              className={`${inputClass} normal-case`}
            />
          </div>
          <button
            type="button"
            onClick={handleSaveDisplayVersion}
            disabled={isSavingVersion || !displayVersionInput.trim()}
            className="h-12 bg-teal-600 hover:bg-teal-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl font-black uppercase tracking-widest text-[11px] transition-all border-2 border-teal-500 shadow-xl cursor-pointer"
          >
            {isSavingVersion
              ? (language === 'sk' ? 'UKLADÁM...' : 'SAVING...')
              : (language === 'sk' ? 'ULOŽIŤ VERZIU' : 'SAVE VERSION')}
          </button>
          <button
            type="button"
            onClick={handleResetDisplayVersion}
            disabled={isSavingVersion || !systemConfig.displayVersion}
            className="h-12 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all border border-slate-700 cursor-pointer"
          >
            {language === 'sk' ? `OBNOVIŤ NA BUILDU (v${APP_VERSION})` : `RESET TO BUILD (v${APP_VERSION})`}
          </button>
        </div>
      </div>

      {/* WINTER / CHRISTMAS THEME SETTINGS */}
      <div className="bg-sky-950/20 border border-sky-400/25 rounded-2xl p-6 shadow-2xl backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-sky-400/15 pb-5">
          <div>
            <h3 className="text-xl font-black text-white uppercase tracking-tighter flex items-center gap-2.5">
              <span>❄</span>
              <span>{language === 'sk' ? 'ZIMNÝ / VIANOČNÝ VZHĽAD' : 'WINTER / CHRISTMAS THEME'}</span>
            </h3>
            <p className="text-slate-400 text-xs font-medium mt-1">
              {language === 'sk'
                ? 'Zapne jemné sneženie, svetielka v hlavičke a vianočný pozdrav na prihlasovacej obrazovke pre všetkých používateľov.'
                : 'Enables gentle snowfall, header lights, and a festive greeting on the login screen for all users.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleWinterTheme}
            disabled={isSavingWinter}
            className={`px-6 py-2.5 rounded-full text-[11px] font-black uppercase tracking-widest border-2 transition-all shrink-0 cursor-pointer ${
              systemConfig.winterThemeEnabled
                ? 'bg-sky-500/20 border-sky-400 text-sky-200 shadow-[0_0_20px_rgba(56,189,248,0.25)]'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            {systemConfig.winterThemeEnabled
              ? (language === 'sk' ? '❄ AKTÍVNY' : '❄ ACTIVE')
              : (language === 'sk' ? 'VYPNUTÝ' : 'DISABLED')}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-2">
            <label className={labelClass}>
              {language === 'sk' ? 'VLASTNÝ VIANOČNÝ ODKAZ (NA PRIHLASOVACEJ OBRAZOVKE)' : 'CUSTOM HOLIDAY GREETING (LOGIN SCREEN)'}
            </label>
            <input
              type="text"
              value={winterGreetingInput}
              onChange={(e) => setWinterGreetingInput(e.target.value)}
              placeholder={
                language === 'sk'
                  ? 'Pokojné a radostné vianočné sviatky praje tím Clamason'
                  : 'Wishing you a joyful Christmas & happy holidays'
              }
              className={`${inputClass} normal-case`}
            />
          </div>
          <button
            type="button"
            onClick={handleSaveWinterGreeting}
            disabled={isSavingWinter}
            className="h-12 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl font-black uppercase tracking-widest text-[11px] transition-all border-2 border-sky-500 shadow-xl cursor-pointer"
          >
            {language === 'sk' ? 'ULOŽIŤ ODKAZ' : 'SAVE GREETING'}
          </button>
          <button
            type="button"
            onClick={handleResetWinterGreeting}
            disabled={isSavingWinter || !systemConfig.winterGreeting}
            className="h-12 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all border border-slate-700 cursor-pointer"
          >
            {language === 'sk' ? 'PREDVOLENÝ TEXT' : 'DEFAULT TEXT'}
          </button>
        </div>
      </div>

      {/* ADMIN LOCK SETTINGS */}
      <div className={cardClass}>
        <div className="flex justify-between items-center mb-8 border-b border-slate-800 pb-6">
            <h3 className="text-xl font-black text-white uppercase tracking-tighter">ZABEZPEČENIE ADMIN KONZOLY</h3>
            <button 
                onClick={() => onToggleAdminLock(!isAdminLockEnabled)}
                className={`px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border-2 transition-all ${isAdminLockEnabled ? 'bg-amber-500/10 border-amber-500 text-amber-500 shadow-lg' : 'bg-slate-800 border-slate-700 text-slate-500'}`}
            >
                {isAdminLockEnabled ? 'ZÁMOK AKTÍVNY' : 'ZÁMOK VYPNUTÝ'}
            </button>
        </div>

        {isAdminLockEnabled && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-end animate-fade-in">
                <div className="relative">
                    <label className={labelClass}>AKTUÁLNY KĽÚČ</label>
                    <input 
                      type={showOldKey ? "text" : "password"}
                      value={oldKey} 
                      onChange={e=>setOldKey(e.target.value)} 
                      className={`${inputClass} pr-10`} 
                      placeholder={showOldKey ? systemConfig.adminKey : "••••"} 
                    />
                    <button 
                      onClick={() => setShowOldKey(!showOldKey)}
                      className="absolute right-3 top-[38px] text-slate-500 hover:text-teal-400 transition-colors"
                    >
                      {showOldKey ? <Icons.EyeOff /> : <Icons.Eye />}
                    </button>
                </div>
                <div>
                    <label className={labelClass}>NOVÝ KĽÚČ</label>
                    <input type="password" value={newKey} onChange={e=>setNewKey(e.target.value)} className={inputClass} placeholder="••••" />
                </div>
                <div>
                    <label className={labelClass}>POTVRDIŤ NOVÝ</label>
                    <input type="password" value={confirmKey} onChange={e=>setConfirmKey(e.target.value)} className={inputClass} placeholder="••••" />
                </div>
                <button 
                    onClick={handleUpdateKey}
                    disabled={isUpdating}
                    className="h-12 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-black uppercase tracking-widest text-[10px] transition-all border-2 border-amber-500 shadow-xl disabled:opacity-50"
                >
                    {isUpdating ? 'AKTUALIZUJEM...' : 'ZMENIŤ KĽÚČ'}
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default SystemSection;