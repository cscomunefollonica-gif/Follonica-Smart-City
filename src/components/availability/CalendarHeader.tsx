
import React from 'react';
import { ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { FixedMaintenanceTeam, Shift } from '../../types';

interface CalendarHeaderProps {
  currentMonth: Date;
  onMonthChange: (delta: number) => void;
  toggleConfig: () => void;
  currentTeam?: FixedMaintenanceTeam;
  currentPolice?: Shift;
  toggleAppSidebar?: () => void;
  isAppSidebarHidden?: boolean;
}

export const CalendarHeader: React.FC<CalendarHeaderProps> = ({
  currentMonth, onMonthChange, toggleConfig, currentTeam, currentPolice, toggleAppSidebar, isAppSidebarHidden
}) => {
  const monthName = currentMonth.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  const today = new Date();

  return (
    <div className="bg-white border-b border-slate-200 p-4 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0 shadow-sm z-10">
      <div className="flex items-center gap-4 w-full md:w-auto flex-wrap">
        <button onClick={toggleConfig} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600"><Settings size={20}/></button>
        {toggleAppSidebar && (
          <button
            onClick={toggleAppSidebar}
            className="hidden md:inline-flex px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-bold text-slate-600"
          >
            {isAppSidebarHidden ? 'Mostra Menu' : 'Nascondi Menu'}
          </button>
        )}
        <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-200">
          <button onClick={() => onMonthChange(-1)} className="p-2 hover:bg-white rounded-md shadow-sm transition-all"><ChevronLeft size={18}/></button>
          <span className="font-black text-lg text-slate-800 w-40 text-center uppercase tracking-tight">{monthName}</span>
          <button onClick={() => onMonthChange(1)} className="p-2 hover:bg-white rounded-md shadow-sm transition-all"><ChevronRight size={18}/></button>
        </div>
      </div>
      <div className="flex items-center gap-6 bg-slate-800 text-white px-6 py-2 rounded-xl shadow-lg w-full md:w-auto justify-between md:justify-end">
        <div className="text-right">
          <span className="block text-[9px] font-bold text-green-400 uppercase tracking-widest">OGGI</span>
          <span className="text-xs font-mono opacity-80">{today.toLocaleDateString()}</span>
        </div>
        <div className="h-8 w-px bg-slate-600"></div>
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-xs font-bold" style={{ color: currentTeam?.color || 'white' }}>{currentTeam?.name || 'N/A'}</span>
            <span className="text-[9px] text-slate-400">Reperibilità</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-xs font-bold text-indigo-300">{currentPolice?.assignedPoliceIds?.length ? `${currentPolice.assignedPoliceIds.length} Agenti` : 'Nessuno'}</span>
            <span className="text-[9px] text-slate-400">Polizia</span>
          </div>
        </div>
      </div>
    </div>
  );
};
