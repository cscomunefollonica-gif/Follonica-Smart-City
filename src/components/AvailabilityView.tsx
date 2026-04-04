
import React, { useState, useEffect } from 'react';
import { Shield, RefreshCw, Trash2 } from 'lucide-react';
import { User as UserType, Personnel, Shift, Role, FixedMaintenanceTeam, EmailSettings } from '../types';
import { TeamSidebar } from './availability/TeamSidebar';
import { CalendarHeader } from './availability/CalendarHeader';
import { ShiftSwapModal } from './availability/ShiftSwapModal';
import { PoliceAssignmentModal } from './availability/PoliceAssignmentModal';
import { WorkerPickerModal } from './availability/WorkerPickerModal';
import { useShiftLogic } from '../hooks/useShiftLogic';
import { generateUUID } from '../utils/uuid';
import { clearReperibilityCache } from '../utils/storageCleanup';
import * as db from '../services/supabaseService';
import { INITIAL_FIXED_TEAMS } from '../data/constants';

interface AvailabilityViewProps {
  users: UserType[]; 
  municipalWorkers: Personnel[]; 
  policeOfficers: Personnel[]; 
  shifts: Shift[];
  setShifts: (shifts: Shift[]) => void;
  currentUser: UserType;
  fixedTeams: FixedMaintenanceTeam[];
  setFixedTeams: (teams: FixedMaintenanceTeam[]) => void;
  emailSettings?: EmailSettings;
  isSidebarHidden?: boolean;
  setIsSidebarHidden?: (val: boolean) => void;
}

const AvailabilityView: React.FC<AvailabilityViewProps> = ({ 
  users, municipalWorkers, policeOfficers, shifts, setShifts, currentUser,
  fixedTeams, setFixedTeams, emailSettings, isSidebarHidden, setIsSidebarHidden
}) => {
  const { getCalculatedTeam, getPoliceShift, formatDate, getSubstitutionInfo } = useShiftLogic(shifts, fixedTeams);

  // Forza OGGI a mezzanotte locale per evitare problemi di fuso
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [currentMonth, setCurrentMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [showTeamConfig, setShowTeamConfig] = useState(false); 
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isResettingCache, setIsResettingCache] = useState(false);
  const [cacheResetSuccess, setCacheResetSuccess] = useState(false);
  
  const [selectedPoliceDate, setSelectedPoliceDate] = useState<string | null>(null);
  const [activePicker, setActivePicker] = useState<{teamId: string, slot: 1|2} | null>(null);
  const [swapData, setSwapData] = useState<{ date: Date, team: FixedMaintenanceTeam } | null>(null);

  const isManager = currentUser.role === Role.MANAGER;

  useEffect(() => {
     if (window.innerWidth >= 768) {
        setShowTeamConfig(true);
     }
  }, []);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay(); 
    const adjustedFirstDay = firstDay === 0 ? 6 : firstDay - 1;
    const daysArray = [];
    for (let i = 0; i < adjustedFirstDay; i++) { daysArray.push(null); }
    for (let i = 1; i <= days; i++) { daysArray.push(new Date(year, month, i, 0, 0, 0)); }
    return daysArray;
  };

  const changeMonth = (delta: number) => {
     const newDate = new Date(currentMonth);
     newDate.setMonth(newDate.getMonth() + delta);
     setCurrentMonth(newDate);
  };

  // FORZA SALVATAGGIO MANUALE
  const handleManualSave = () => {
    setIsSaving(true);
    // Chiamiamo i setter del parent che in useLocalConfig scrivono su Supabase/LocalStorage
    setFixedTeams([...fixedTeams]);
    setShifts([...shifts]);
    
    setTimeout(() => {
        setIsSaving(false);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
    }, 800);
  };

  const handlePoliceAssign = (dateStr: string, policeIds: string[]) => {
     let newShifts = [...shifts];
     newShifts = newShifts.filter(s => !(s.dateString === dateStr && s.type === 'POLICE'));
     if (policeIds.length > 0) {
        newShifts.push({
           id: generateUUID(),
           dateString: dateStr,
           type: 'POLICE' as any,
           assignedPoliceIds: policeIds,
           assignedPoliceNames: policeIds.map(id => policeOfficers.find(p => p.id === id)?.name || 'Agente')
        });
     }
     setShifts(newShifts);
  };

  const updateTeamMember = (teamId: string, memberIdx: 1 | 2, field: 'name' | 'phone' | 'qual', value: string) => {
     const updatedTeams = fixedTeams.map(t => {
        if (t.id === teamId) {
           const updatedMembers = { ...t.members };
           if (memberIdx === 1) {
              if (field === 'name') { updatedMembers.operator1Name = value; updatedMembers.operator1Id = null; }
              if (field === 'phone') updatedMembers.operator1Phone = value;
              if (field === 'qual') updatedMembers.operator1Qual = value;
           } else {
              if (field === 'name') { updatedMembers.operator2Name = value; updatedMembers.operator2Id = null; }
              if (field === 'phone') updatedMembers.operator2Phone = value;
              if (field === 'qual') updatedMembers.operator2Qual = value;
           }
           return { ...t, members: updatedMembers };
        }
        return t;
     });
     setFixedTeams(updatedTeams);
  };

  const handlePickWorker = (teamId: string, slot: 1 | 2, workerId: string) => {
     const worker = municipalWorkers.find(w => w.id === workerId);
     if (worker) {
        const updatedTeams = fixedTeams.map(t => {
           if (t.id === teamId) {
              const updatedMembers = { ...t.members };
              if (slot === 1) {
                 updatedMembers.operator1Id = worker.id;
                 updatedMembers.operator1Name = worker.name;
                 updatedMembers.operator1Phone = worker.phone || '';
                 updatedMembers.operator1Qual = worker.role || '';
              } else {
                 updatedMembers.operator2Id = worker.id;
                 updatedMembers.operator2Name = worker.name;
                 updatedMembers.operator2Phone = worker.phone || '';
                 updatedMembers.operator2Qual = worker.role || '';
              }
              return { ...t, members: updatedMembers };
           }
           return t;
        });
        setFixedTeams(updatedTeams);
     }
     setActivePicker(null);
  };

  const handleSwapConfirm = (data: { mode: 'TEAM' | 'OPERATOR', subTeamId?: string, slot?: 1 | 2, subName?: string, subPhone?: string }) => {
     if (!swapData) return;
     
     const recipientList = emailSettings?.recipients.join(',') || "ufficio.tecnico@comune.follonica.gr.it";
     const customTemplate = emailSettings?.defaultTemplate ? `\n\n--- NOTE UFFICIO ---\n${emailSettings.defaultTemplate}\n` : '';
     const subject = `VARIAZIONE REPERIBILITÀ - ${swapData.date.toLocaleDateString()}`;
     let body = '';
     let newShifts = [...shifts];
     const dateStr = formatDate(swapData.date);

     if (data.mode === 'TEAM' && data.subTeamId) {
        const subTeam = fixedTeams.find(t => t.id === data.subTeamId);
        body = `CAMBIO TOTALE SQUADRA.\nEsce: ${swapData.team.name}\nEntra: ${subTeam?.name}\n${customTemplate}\nSaluti, ${currentUser.name}`;
        newShifts = newShifts.filter(s => !(s.dateString === dateStr && s.type === 'MAINTENANCE'));
        newShifts.push({ id: generateUUID(), dateString: dateStr, type: 'MAINTENANCE' as any, assignedTeamId: data.subTeamId });
     } 
     else if (data.mode === 'OPERATOR' && data.slot && data.subName) {
        body = `SOSTITUZIONE OPERATORE.\nSquadra: ${swapData.team.name}\nNuovo Operatore: ${data.subName} (${data.subPhone})\n${customTemplate}\nSaluti, ${currentUser.name}`;
        const existingShift = newShifts.find(s => s.dateString === dateStr && s.type === 'MAINTENANCE');
        if (existingShift) {
           const currentOverrides = existingShift.overrides || [];
           const cleanOverrides = currentOverrides.filter(o => o.slot !== data.slot);
           cleanOverrides.push({ slot: data.slot, substituteName: data.subName, substitutePhone: data.subPhone || '' });
           existingShift.overrides = cleanOverrides;
           newShifts = newShifts.map(s => s.id === existingShift.id ? existingShift : s);
        } else {
           newShifts.push({ id: generateUUID(), dateString: dateStr, type: 'MAINTENANCE' as any, overrides: [{ slot: data.slot, substituteName: data.subName, substitutePhone: data.subPhone || '' }] });
        }
     }

     window.open(`mailto:${recipientList}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank');
     setShifts(newShifts);
     setSwapData(null);
  };

  const days = getDaysInMonth(currentMonth);
  const currentTeam = getCalculatedTeam(today);
  const currentPolice = getPoliceShift(today);
  const hasTeams = fixedTeams && fixedTeams.length > 0;

  // Handler per reset cache reperibilità
  const handleResetReperibilityCache = async () => {
    const confirmed = window.confirm(
      'Sei sicuro di voler resettare la cache della Reperibilità?\n\n' +
      'Verranno cancellati:\n' +
      '• Turni registrati\n' +
      '• Assegnazioni di Polizia Locale\n' +
      '• Assegnazioni Team\n\n' +
      'La pagina verrà ricaricata automaticamente.'
    );

    if (confirmed) {
      setIsResettingCache(true);
      try {
        const baseTeams = fixedTeams.length > 0 ? fixedTeams : INITIAL_FIXED_TEAMS;
        const emptyTeams = baseTeams.map(team => ({
          ...team,
          members: {
            ...team.members,
            operator1Id: null,
            operator1Name: '',
            operator1Phone: '',
            operator1Qual: '',
            operator2Id: null,
            operator2Name: '',
            operator2Phone: '',
            operator2Qual: '',
          }
        }));

        // Pulisci gli input di Polizia dal DOM per rimuovere l'autocomplete del browser
        document.querySelectorAll('[data-police-input]').forEach((input: any) => {
          input.value = '';
          console.log(`[RESET] Svuotato input Polizia: ${input.getAttribute('data-police-input')}`);
        });
        
        const result = clearReperibilityCache();
        const persistenceResult = await db.clearAvailabilityPersistence(emptyTeams);
        await Promise.resolve(setShifts([]));
        await Promise.resolve(setFixedTeams(emptyTeams));
        console.log('Reset reperibilità completato:', { local: result, remote: persistenceResult });
        setCacheResetSuccess(true);

        alert(
          'Reset Reperibilità completato con successo.\n\n' +
          `Cache locale cancellata: ${result.cleared.length} voci\n` +
          `Turni rimossi definitivamente: ${persistenceResult.clearedShifts}\n` +
          `Squadre azzerate: ${persistenceResult.resetTeams}\n\n` +
          'I nominativi nei contenitori squadre sono stati cancellati in modo definitivo.'
        );
        
        // Ricarica la pagina dopo 1.5 secondi per permettere al DB di sincronizzarsi
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (error) {
        console.error('Errore nel reset della cache:', error);
        alert('Errore durante il reset della cache. Controlla la console.');
        setIsResettingCache(false);
      }
    }
  };
  if (!hasTeams) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm max-w-lg w-full text-center">
          <h3 className="text-lg font-black text-slate-800 mb-2">Reperibilita non configurata</h3>
          <p className="text-sm text-slate-600 mb-4">
            Non risultano squadre configurate. Ripristina le squadre base per visualizzare calendario e colori.
          </p>
          <button
            onClick={() => setFixedTeams(INITIAL_FIXED_TEAMS)}
            className="px-4 py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700"
          >
            Ripristina squadre base
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col md:flex-row bg-slate-50 overflow-hidden relative">
      
      <ShiftSwapModal 
         isOpen={!!swapData} 
         onClose={() => setSwapData(null)} 
         date={swapData?.date || null}
         originalTeam={swapData?.team || null}
         fixedTeams={fixedTeams}
         municipalWorkers={municipalWorkers}
         emailSettings={emailSettings}
         onConfirm={handleSwapConfirm}
      />

      <PoliceAssignmentModal
         isOpen={!!selectedPoliceDate}
         onClose={() => setSelectedPoliceDate(null)}
         dateStr={selectedPoliceDate}
         policeOfficers={policeOfficers}
         existingShift={selectedPoliceDate ? getPoliceShift(new Date(selectedPoliceDate)) : undefined}
         onAssign={handlePoliceAssign}
      />

      <WorkerPickerModal
         isOpen={!!activePicker}
         onClose={() => setActivePicker(null)}
         workers={municipalWorkers}
         onSelect={(wId) => activePicker && handlePickWorker(activePicker.teamId, activePicker.slot, wId)}
      />

      {/* LEFT SIDEBAR CON PULSANTE SALVA */}
      <div className={`absolute md:static inset-0 z-30 w-full md:w-80 bg-white border-r border-slate-200 flex flex-col transition-all duration-300 ${showTeamConfig ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:-ml-80'}`}>
         <TeamSidebar 
            show={showTeamConfig} 
            onClose={() => setShowTeamConfig(false)}
            fixedTeams={fixedTeams}
            currentTeamId={currentTeam?.id}
            isManager={isManager}
            onUpdateMember={updateTeamMember}
            onPickRequest={(teamId, slot) => setActivePicker({teamId, slot})}
         />
         
         {isManager && (
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-col gap-2">
               <button 
                  onClick={handleManualSave}
                  disabled={isSaving}
                  className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 ${saveSuccess ? 'bg-green-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200'}`}
               >
                  {isSaving ? <RefreshCw size={18} className="animate-spin" /> : saveSuccess ? <Shield size={18} /> : null}
                  {isSaving ? 'Salvataggio...' : saveSuccess ? 'Configurazione Salvata' : 'Salva Configurazione'}
               </button>
               
               <button 
                  onClick={handleResetReperibilityCache}
                  disabled={isResettingCache}
                  className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 ${cacheResetSuccess ? 'bg-orange-500 text-white' : 'bg-red-600 text-white hover:bg-red-700 shadow-red-200'}`}
               >
                  {isResettingCache ? <RefreshCw size={18} className="animate-spin" /> : cacheResetSuccess ? <Trash2 size={18} /> : <Trash2 size={18} />}
                  {isResettingCache ? 'Reset in corso...' : cacheResetSuccess ? 'Cache Resettata' : 'Reset Cache Reperibilità'}
               </button>
            </div>
         )}
      </div>

      <div className="flex-1 flex flex-col h-full min-w-0">
         <CalendarHeader 
            currentMonth={currentMonth}
            onMonthChange={changeMonth}
            toggleConfig={() => setShowTeamConfig(!showTeamConfig)}
            currentTeam={currentTeam}
            currentPolice={currentPolice}
            toggleAppSidebar={setIsSidebarHidden ? () => setIsSidebarHidden(!isSidebarHidden) : undefined}
            isAppSidebarHidden={isSidebarHidden}
         />

         <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
            <div className="grid grid-cols-7 gap-px bg-slate-200 border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
               {['LUN', 'MAR', 'MER', 'GIO', 'VEN', 'SAB', 'DOM'].map(d => (<div key={d} className="bg-slate-100 text-slate-400 font-bold text-[10px] text-center py-2 uppercase tracking-widest">{d}</div>))}
               {days.map((date, i) => {
                  if (!date) return <div key={`empty-${i}`} className="bg-slate-50/50 min-h-[100px]"></div>;
                  const isToday = formatDate(date) === formatDate(today);
                  const team = getCalculatedTeam(date);
                  const substitutionInfo = getSubstitutionInfo(date, team);
                  const policeShift = getPoliceShift(date);
                  const hasPolice = policeShift && policeShift.assignedPoliceIds && policeShift.assignedPoliceIds.length > 0;
                  const day = date.getDate();
                  const isSlotStart = [1, 6, 11, 16, 21, 26].includes(day);

                  return (
                     <div key={date.toISOString()} className={`bg-white min-h-[120px] p-2 flex flex-col gap-1 transition-all hover:bg-blue-50/30 group relative ${isToday ? 'ring-2 ring-inset ring-blue-500 z-10' : ''}`}>
                        <div className="flex justify-between items-start">
                           <span className={`text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full ${isToday ? 'bg-blue-600 text-white' : 'text-slate-700'}`}>{date.getDate()}</span>
                           {isSlotStart && <span className="text-[8px] font-bold text-slate-300 uppercase">Cambio</span>}
                        </div>
                        {team && (
                           <div 
                              className={`mt-1 px-2 py-1.5 rounded-md text-[10px] font-black uppercase text-white shadow-sm flex flex-col gap-1 cursor-pointer hover:brightness-110 transition-all relative group/card ${
                                 substitutionInfo.hasSubstitution ? 'ring-2 ring-red-400' : ''
                              }`}
                              style={{ 
                                 backgroundColor: substitutionInfo.hasSubstitution ? '#dc2626' : team.color
                              }}
                              title={`${team.members.operator1Name} & ${team.members.operator2Name}`}
                              onClick={() => setSwapData({ date, team })}
                           >
                              <div className="flex justify-between items-center w-full">
                                 <span>{team.name}</span>
                                 <RefreshCw size={10} className="opacity-0 group-hover/card:opacity-100 transition-opacity"/>
                              </div>
                              {substitutionInfo.hasSubstitution && (
                                 <div className="text-[8px] opacity-90 text-center bg-white/20 rounded px-1 font-bold">
                                    🏥 {substitutionInfo.absentOperators.join(', ')} assente
                                 </div>
                              )}
                           </div>
                        )}
                        <div onClick={() => isManager && setSelectedPoliceDate(formatDate(date))} className={`mt-auto px-2 py-1.5 rounded-md text-[10px] font-bold uppercase border cursor-pointer transition-all flex items-center gap-1 ${hasPolice ? 'bg-indigo-100 text-indigo-700 border-indigo-200 hover:bg-indigo-200' : 'bg-slate-50 text-slate-400 border-slate-100 border-dashed hover:border-slate-300'}`}>
                           <Shield size={10} className={hasPolice ? 'text-indigo-600' : 'text-slate-300'}/><span className="truncate">{hasPolice ? policeShift.assignedPoliceNames?.join(', ') : 'No Pattuglia'}</span>
                        </div>
                     </div>
                  );
               })}
            </div>
         </div>
      </div>
    </div>
  );
};

export default AvailabilityView;
