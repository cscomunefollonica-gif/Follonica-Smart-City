
import React from 'react';
import { FileText, Map as MapIcon, MessageSquare, Settings, Clock, LogOut, Activity, Siren, User as UserIcon, LayoutGrid, Phone, ChevronRight, AlertTriangle } from 'lucide-react';
import { Role, User } from './types';
import { isManagerRole } from './utils/role';

interface SidebarProps {
  currentUser: User;
  activeTab: string;
  setActiveTab: (tab: any) => void;
  isEmergencyMode: boolean;
  onLogout: () => void;
  onToggleEmergency?: () => void;
  canToggleEmergency?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeTab,
  setActiveTab,
  isEmergencyMode,
  onLogout,
  onToggleEmergency,
  canToggleEmergency = true
}) => {
  const isManager = isManagerRole(currentUser.role);

  // Helper to get styles (icon color, border color, bar color) for specific tabs
  // UPDATED: Removed opacity from borders and added clearer outer shadows for "pop"
  const getItemStyles = (id: string) => {
    switch (id) {
      case 'dashboard': return { 
          icon: 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]',
          border: 'border-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.2),inset_0_0_10px_rgba(34,211,238,0.1)]',
          bar: 'bg-cyan-400'
      };
      case 'map': return { 
          icon: 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.6)]',
          border: 'border-emerald-500 shadow-[0_0_10px_rgba(52,211,153,0.2),inset_0_0_10px_rgba(52,211,153,0.1)]',
          bar: 'bg-emerald-400'
      };
      case 'availability': return { 
          icon: 'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]',
          border: 'border-amber-500 shadow-[0_0_10px_rgba(251,191,36,0.2),inset_0_0_10px_rgba(251,191,36,0.1)]',
          bar: 'bg-amber-400'
      };
      case 'chat': return { 
          icon: 'text-violet-400 drop-shadow-[0_0_8px_rgba(167,139,250,0.6)]',
          border: 'border-violet-500 shadow-[0_0_10px_rgba(167,139,250,0.2),inset_0_0_10px_rgba(167,139,250,0.1)]',
          bar: 'bg-violet-400'
      };
      case 'settings': return { 
          icon: 'text-fuchsia-400 drop-shadow-[0_0_8px_rgba(232,121,249,0.6)]',
          border: 'border-fuchsia-500 shadow-[0_0_10px_rgba(232,121,249,0.2),inset_0_0_10px_rgba(232,121,249,0.1)]',
          bar: 'bg-fuchsia-400'
      };
      case 'archive': return { 
          icon: 'text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.6)]',
          border: 'border-blue-500 shadow-[0_0_10px_rgba(96,165,250,0.2),inset_0_0_10px_rgba(96,165,250,0.1)]',
          bar: 'bg-blue-400'
      };
      default: return { 
          icon: 'text-white',
          border: 'border-slate-500',
          bar: 'bg-white'
      };
    }
  };

  const SidebarItem = ({ id, icon: Icon, label, onClick, badge }: any) => {
    const isActive = activeTab === id;
    const styles = getItemStyles(id);
    
    // EMERGENCY STYLE (Keep existing logic for emergency drawer items)
    if (isEmergencyMode) {
       return (
         <button
            onClick={() => {
               if (onClick) onClick();
               else setActiveTab(id);
            }}
            className={`w-full flex items-center space-x-4 px-6 py-4 transition-all duration-200 border-l-4 ${
               isActive 
               ? 'bg-red-900/30 border-red-500 text-white' 
               : 'border-transparent text-red-200/60 hover:text-white hover:bg-white/5'
            }`}
         >
            <Icon size={20} className={isActive ? 'animate-pulse' : ''} />
            <span className="font-bold tracking-widest uppercase text-sm">{label}</span>
         </button>
       );
    }

    // NEW "COLORED BORDER + GLOW" STYLE (Updated with border-2 and removed opacity)
    return (
      <button
        onClick={() => setActiveTab(id)}
        className={`group relative w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 font-medium border-2 ${
          isActive 
          ? `bg-slate-800 text-white ${styles.border}` // Active: Dark bg + Solid Colored Border 2px
          : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-800/50'
        }`}
      >
        {/* Active Indicator (Left Bar) - Matches Icon Color */}
        {isActive && (
           <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 rounded-r-full ${styles.bar} shadow-[0_0_10px_currentColor]`}></div>
        )}

        {/* Icon with Neon Color Logic */}
        <div className={`transition-all duration-300 ${isActive ? 'scale-110 translate-x-1' : 'group-hover:scale-110'} ${isActive ? styles.icon : 'text-slate-500 group-hover:text-slate-200'}`}>
           <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
        </div>

        <span className={`text-sm tracking-wide ${isActive ? 'font-bold text-white translate-x-1' : 'font-medium'} transition-transform`}>
           {label}
        </span>
        
        {badge && (
           <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm ${isActive ? 'bg-slate-900 text-white border border-slate-700' : 'bg-slate-800 text-slate-400'}`}>
              {badge}
           </span>
        )}

        {/* Hover Arrow */}
        {!isActive && (
           <ChevronRight size={14} className="ml-auto opacity-0 group-hover:opacity-100 text-slate-500 transition-all -translate-x-2 group-hover:translate-x-0" />
        )}
      </button>
    );
  };

  // --- EMERGENCY MODE: SLIDING DRAWER (Unchanged) ---
  if (isEmergencyMode) {
     return (
        <>
           {/* TRIGGER AREA (Left Edge) */}
           <div className="fixed top-0 left-0 bottom-0 z-[100] group w-6 hover:w-72 transition-[width] duration-300 ease-out print:hidden">
              
              {/* Visual Hint (The Red Line) */}
              <div className="absolute inset-y-0 left-0 w-1.5 bg-red-600/80 shadow-[0_0_20px_rgba(220,38,38,0.8)] z-[102] group-hover:opacity-0 transition-opacity flex flex-col justify-center items-center gap-2">
                 <div className="w-0.5 h-1 bg-white/50 rounded-full"></div>
                 <div className="w-0.5 h-1 bg-white/50 rounded-full"></div>
                 <div className="w-0.5 h-1 bg-white/50 rounded-full"></div>
              </div>

              {/* The Sidebar Panel */}
              <aside className="absolute inset-0 w-72 bg-[#0f0505] border-r border-red-900/50 shadow-[10px_0_30px_rgba(0,0,0,0.8)] flex flex-col -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out z-[101] backdrop-blur-xl">
                 
                 {/* War Room Header */}
                 <div className="p-6 border-b border-red-900/30 bg-gradient-to-r from-red-950/50 to-transparent">
                    <div className="flex items-center gap-4 text-red-500">
                       <div className="p-2 bg-red-950 rounded border border-red-900 animate-pulse">
                          <Siren size={24} />
                       </div>
                       <div>
                          <h2 className="font-black text-xl tracking-tighter text-white uppercase leading-none">WAR ROOM</h2>
                          <p className="text-[10px] text-red-400 font-mono mt-1 tracking-widest">PROTOCOLLO ATTIVO</p>
                       </div>
                    </div>
                 </div>

                 {/* Nav Items */}
                 <nav className="flex-1 py-6 overflow-y-auto">
                    <div className="px-6 mb-2 text-[10px] font-bold text-red-700 uppercase tracking-widest">Navigazione Tattica</div>
                    
                    <SidebarItem id="dashboard" icon={isManager ? FileText : LayoutGrid} label="Quadro Operativo" />
                    <SidebarItem id="map" icon={MapIcon} label="Mappa Strategica" />
                    <SidebarItem id="chat" icon={MessageSquare} label="Canale Radio" />
                    
                    <div className="px-6 mt-6 mb-2 text-[10px] font-bold text-red-700 uppercase tracking-widest">Sistema</div>
                    <SidebarItem id="settings" icon={Settings} label="Configurazione" />
                    <SidebarItem id="archive" icon={Clock} label="Log Eventi" />
                 </nav>

                 {/* User & Logout */}
                 <div className="p-4 border-t border-red-900/30 bg-[#1a0505]">
                    <div className="flex items-center gap-3 mb-4 px-2">
                       <img src={currentUser.avatar} alt="Av" className="w-10 h-10 rounded-lg border border-red-800 grayscale contrast-125" />
                       <div>
                          <p className="font-bold text-sm text-red-100">{currentUser.name}</p>
                          <p className="text-[10px] text-red-500 uppercase">{currentUser.role}</p>
                       </div>
                    </div>
                    
                    {/* TOGGLE BACK TO ORDINARY (MANAGER ONLY) */}
                    {canToggleEmergency && onToggleEmergency && (
                       <button 
                          onClick={onToggleEmergency}
                          className="w-full mb-3 py-3 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
                       >
                          <Activity size={14} /> Torna a Ordinario
                       </button>
                    )}

                    <button 
                       onClick={onLogout}
                       className="w-full py-3 bg-red-950/50 hover:bg-red-900/50 text-red-400 hover:text-red-200 border border-red-900/30 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
                    >
                       <LogOut size={14} /> Disconnetti
                    </button>
                 </div>
              </aside>
           </div>
        </>
     );
  }

  // --- DARK TECH SIDEBAR (With BOLD Colored Borders) ---
  return (
    <aside className="hidden md:flex print:hidden flex-col h-full w-72 bg-[#0f172a] text-slate-300 shadow-2xl z-30 transition-all duration-300 relative border-r border-slate-800">
      
      {/* 1. Brand Section */}
      <div className="px-6 py-8 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-white">
             <Activity size={22} strokeWidth={3} />
          </div>
          <div>
             <h1 className="text-xl font-black text-white tracking-tight leading-none">FOLLONICA</h1>
             <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Smart Operations</p>
          </div>
        </div>
      </div>
      
      {/* 2. Navigation */}
      <nav className="flex-1 px-4 space-y-8 overflow-y-auto custom-scrollbar py-2 relative z-10">
        
        {/* Group: Operatività */}
        <div className="space-y-1">
           <div className="px-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-3 flex items-center gap-2">
              Gestione
           </div>
           
           <SidebarItem 
              id="dashboard" 
              icon={isManager ? FileText : LayoutGrid} 
              label={isManager ? "Dashboard" : "I Miei Lavori"} 
           />
           <SidebarItem id="map" icon={MapIcon} label="Mappa Cittadina" />
           <SidebarItem id="availability" icon={Phone} label="Reperibilità" />
        </div>

        {/* Group: Comunicazione */}
        <div className="space-y-1">
           <div className="px-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-3 flex items-center gap-2">
              Team
           </div>
           <SidebarItem id="chat" icon={MessageSquare} label="Comunicazioni" badge="Live" />
        </div>
        
        {/* Group: Amministrazione */}
        <div className="space-y-1">
           <div className="px-4 text-[10px] font-bold text-slate-600 uppercase tracking-widest mb-3 flex items-center gap-2">
              Sistema
           </div>
           <SidebarItem id="archive" icon={Clock} label="Storico & Report" />
           <SidebarItem id="settings" icon={Settings} label="Impostazioni" />
        </div>

      </nav>

      {/* 3. Emergency Toggle (Manager Only) */}
      {canToggleEmergency && onToggleEmergency && (
         <div className="px-4 pb-4 relative z-10">
            <button 
               onClick={onToggleEmergency}
               className="w-full group relative overflow-hidden rounded-xl bg-slate-800/50 border border-slate-700 p-3 transition-all hover:bg-slate-800 hover:border-red-900 shadow-sm"
            >
               <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-red-500 group-hover:text-red-400 group-hover:scale-110 transition-all shadow-inner">
                        <AlertTriangle size={16} />
                     </div>
                     <div className="text-left">
                        <p className="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">Stato Emergenza</p>
                        <p className="text-[10px] text-slate-500">Protocollo Civile</p>
                     </div>
                  </div>
                  <div className="h-2 w-2 rounded-full bg-slate-700 group-hover:bg-red-500 transition-colors shadow-[0_0_5px_currentColor]"></div>
               </div>
            </button>
         </div>
      )}

      {/* 4. User Profile (Dark Card Style) */}
      <div className="px-4 pb-6 relative z-10">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-3 flex items-center justify-between group hover:bg-slate-800 hover:border-slate-600 transition-all cursor-pointer" onClick={() => setActiveTab('profile')}>
           <div className="flex items-center gap-3">
              <div className="relative">
                 <img src={currentUser.avatar} alt="Avatar" className="w-10 h-10 rounded-xl object-cover border border-slate-600 group-hover:border-slate-500 transition-colors" />
                 <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 border-2 border-slate-800 rounded-full"></div>
              </div>
              <div className="overflow-hidden">
                 <p className="font-bold text-sm text-slate-200 truncate leading-tight group-hover:text-white transition-colors">{currentUser.name}</p>
                 <p className="text-[10px] font-bold text-slate-500 uppercase truncate group-hover:text-slate-400 transition-colors">{currentUser.role === Role.MANAGER ? 'Direttore' : 'Operatore'}</p>
              </div>
           </div>
           <button 
              onClick={(e) => { e.stopPropagation(); onLogout(); }} 
              className="p-2 text-slate-500 hover:text-red-400 hover:bg-slate-900 rounded-lg transition-all"
              title="Esci"
           >
              <LogOut size={18} />
           </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
   
