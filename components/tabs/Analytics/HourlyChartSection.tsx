
import React from 'react';

interface HourlyData {
  hour: number;
  label: string;
  production: number;
  logistics: number;
  activity: number;
}

interface HourlyChartSectionProps {
  hourlyData: HourlyData[];
  t: (key: any) => string;
}

const HourlyChartSection: React.FC<HourlyChartSectionProps> = ({ hourlyData, t }) => {
  
  const renderHourlyChart = (data: HourlyData[], type: 'production' | 'logistics' | 'activity') => {
    const maxVal = Math.max(...data.map(d => d[type]), 5);
    
    const colorClass = type === 'production' 
      ? 'bg-rose-500 hover:bg-rose-400' 
      : type === 'activity'
      ? 'bg-emerald-500 hover:bg-emerald-400'
      : 'bg-sky-500 hover:bg-sky-400';
      
    const borderClass = type === 'production' 
      ? 'border-t-rose-500' 
      : type === 'activity'
      ? 'border-t-emerald-500'
      : 'border-t-sky-500';

    const label = type === 'production'
      ? t('hourly_production_load')
      : type === 'activity'
      ? t('hourly_activity_load')
      : t('hourly_logistics_load');

    return (
      <div className={`bg-slate-900/40 p-4 sm:p-6 rounded-2xl border border-slate-800 border-t-4 ${borderClass} shadow-xl overflow-hidden animate-fade-in`}>
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8 border-b border-white/5 pb-4">{label}</h3>
        <div className="flex items-end justify-between gap-0.5 sm:gap-1 h-40 px-1">
          {data.map(d => {
            const heightPercent = Math.max((d[type] / maxVal) * 100, 2);
            return (
              <div key={d.hour} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                <div className="absolute -top-6 opacity-0 group-hover:opacity-10 transition-opacity whitespace-nowrap bg-slate-800 px-2 py-0.5 rounded text-[9px] font-black text-white z-20 shadow-xl border border-slate-700 pointer-events-none">
                  {Number(d[type].toFixed(1))}
                </div>
                <div 
                  style={{ height: `${heightPercent}%` }} 
                  className={`w-full rounded-t-[1px] sm:rounded-t-sm transition-all duration-500 shadow-lg ${colorClass} ${d[type] === maxVal && d[type] > 0 ? 'animate-pulse ring-1 ring-white/20' : ''}`}
                ></div>
                <div className="h-6 flex items-center justify-center w-full mt-2">
                   <span className="text-[7px] sm:text-[9px] font-black text-slate-500 rotate-45 sm:rotate-0 origin-center whitespace-nowrap uppercase">
                     {d.label}
                   </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-slate-950/40 border border-slate-800 p-4 sm:p-6 rounded-3xl shadow-2xl overflow-hidden">
      <div className="flex items-center gap-3 mb-8 border-b border-white/5 pb-6">
        <div className="w-1.5 h-6 bg-slate-500 rounded-full"></div>
        <h3 className="text-sm font-black text-white uppercase tracking-[0.25em]">{t('hourly_load_title')}</h3>
      </div>
      
      <div className="grid grid-cols-1 gap-6">
        {hourlyData.length > 0 ? (
          <>
            {renderHourlyChart(hourlyData, 'production')}
            {renderHourlyChart(hourlyData, 'logistics')}
            {renderHourlyChart(hourlyData, 'activity')}
          </>
        ) : (
          <div className="py-12 text-center bg-slate-900/20 rounded-2xl border border-dashed border-slate-800">
            <p className="text-slate-600 font-bold uppercase tracking-widest text-[10px]">{t('no_data')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HourlyChartSection;
