import React, { useEffect, useMemo, useState } from 'react';
import { Target, Plus, Cone, Trash2, MapPin, CheckCircle, Save, RefreshCw } from 'lucide-react';
import { TacticalDeployment, Personnel, VolunteerTeam } from '../types';

interface TaskDetailTacticalProps {
  deployments: TacticalDeployment[];
  onRemoveDeployment: (id: string) => void;
  onUpdateDeployment: (deployment: TacticalDeployment) => void;
  onAddDeployment: () => void;
  onGoToMapForBlock?: () => void;
  onManualSave?: () => void; // New prop for manual save
  // Resource pools for name lookup
  volunteerTeams?: VolunteerTeam[];
  municipalWorkers?: Personnel[];
  policeOfficers?: Personnel[];
  teamTaskOptions?: string[];
  operators?: OperatorRosterItem[];
}

const DEFAULT_TEAM_TASK_OPTIONS = [
  'Chiusura strada',
  'Spegnimento incendio',
  'Soccorso feriti',
  'Chiusura strada + Spegnimento incendio',
  'Spegnimento incendio + Soccorso feriti',
  'Supporto logistico',
  'Monitoraggio area',
];

type TeamCategory = 'VAB' | 'VVF' | 'CRI' | 'ASSOCIATIONS' | 'OPERATORS' | 'POLICE';

const TEAM_TABS: { id: TeamCategory; label: string }[] = [
  { id: 'VAB', label: 'VAB' },
  { id: 'VVF', label: 'VVF' },
  { id: 'CRI', label: 'Croce Rossa' },
  { id: 'ASSOCIATIONS', label: 'Associazioni' },
  { id: 'OPERATORS', label: 'Operatori' },
  { id: 'POLICE', label: 'Polizia Locale' },
];

type TeamCatalogItem = {
  id: string;
  name: string;
  type: VolunteerTeam['type'] | 'POLICE_LOCAL' | 'MUNICIPAL_OPERATOR';
  category: TeamCategory;
  subtitle?: string;
};

type OperatorRosterItem = {
  id: string;
  name: string;
  subtitle?: string;
};

const TaskDetailTactical: React.FC<TaskDetailTacticalProps> = ({
  deployments, onRemoveDeployment, onUpdateDeployment, onAddDeployment, onGoToMapForBlock, onManualSave,
  volunteerTeams = [], municipalWorkers = [], policeOfficers = [], teamTaskOptions = [], operators = []
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<TeamCategory>('VAB');

  // handleInternalSave manages the local UI state for the save operation
  const handleInternalSave = async () => {
    if (!onManualSave) return;
    setIsSaving(true);
    try {
        await onManualSave();
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
        console.error("Save failed", e);
    } finally {
        setIsSaving(false);
    }
  };

  // Helper to find person name by ID across all pools (volunteers, workers, police)
  const getResourceName = (id: string) => {
     let p = municipalWorkers.find(w => w.id === id);
     if (p) return { name: p.name, role: p.role, type: 'WORKER' };
     
     p = policeOfficers.find(po => po.id === id);
     if (p) return { name: p.name, role: p.role, type: 'POLICE' };

     for (const team of volunteerTeams) {
        p = team.members.find(m => m.id === id);
        if (p) return { name: p.name, role: p.role, type: 'VOLUNTEER', teamName: team.name };
     }
     return { name: 'Sconosciuto', role: 'N/A', type: 'UNKNOWN' };
  };

  const teamCatalog = useMemo(() => {
    const teams: TeamCatalogItem[] = [];
    const getVolunteerCategory = (team: VolunteerTeam): TeamCategory => {
      const normalized = team.name.toLowerCase();
      if (team.type === 'VAB' || normalized.includes('vab')) return 'VAB';
      if (team.type === 'VVF' || normalized.includes('vvf') || normalized.includes('vigili del fuoco')) return 'VVF';
      if (team.type === 'CRI' || normalized.includes('cri') || normalized.includes('croce rossa')) return 'CRI';
      // Keep non-standard volunteer associations in their own tactical tab.
      return 'ASSOCIATIONS';
    };

    volunteerTeams.forEach(team => {
      teams.push({
        id: team.id,
        name: team.name,
        type: team.type,
        category: getVolunteerCategory(team),
        subtitle: 'Squadra volontari'
      });
    });
    operators.forEach(operator => {
      teams.push({
        id: operator.id,
        name: operator.name,
        type: 'MUNICIPAL_OPERATOR',
        category: 'OPERATORS',
        subtitle: operator.subtitle || 'Operatore comunale'
      });
    });
    policeOfficers.forEach(police => {
      teams.push({
        id: police.id,
        name: police.name,
        type: 'POLICE_LOCAL',
        category: 'POLICE',
        subtitle: police.role || 'Agente'
      });
    });
    return teams;
  }, [volunteerTeams, operators, policeOfficers]);

  const teamCounts = useMemo(() => {
    const counts: Record<TeamCategory, number> = {
      VAB: 0,
      VVF: 0,
      CRI: 0,
      ASSOCIATIONS: 0,
      OPERATORS: 0,
      POLICE: 0
    };
    teamCatalog.forEach(team => {
      counts[team.category] += 1;
    });
    return counts;
  }, [teamCatalog]);

  const filteredTeams = useMemo(
    () => teamCatalog.filter(team => team.category === activeTab),
    [teamCatalog, activeTab]
  );

  useEffect(() => {
    if (teamCounts[activeTab] > 0) return;
    const firstAvailable = TEAM_TABS.find(tab => teamCounts[tab.id] > 0);
    if (firstAvailable) {
      setActiveTab(firstAvailable.id);
    }
  }, [activeTab, teamCounts]);

  const getTeamTask = (dep: TacticalDeployment, teamId: string) =>
    dep.teamAssignments?.find(assignment => assignment.teamId === teamId)?.task || '';

  const updateTeamTask = (dep: TacticalDeployment, team: TeamCatalogItem, task: string) => {
    const baseAssignments = (dep.teamAssignments || []).filter(a => a.teamId !== team.id);
    const nextAssignments = task.trim()
      ? [...baseAssignments, { teamId: team.id, teamName: team.name, task }]
      : baseAssignments;

    onUpdateDeployment({
      ...dep,
      teamAssignments: nextAssignments
    });
  };

  const applyEmergencyPreset = (dep: TacticalDeployment) => {
    const presetAssignments = teamCatalog
      .map(team => {
        const normalizedName = team.name.toLowerCase();

        if (team.type === 'POLICE_LOCAL') {
          return { teamId: team.id, teamName: team.name, task: 'Chiusura strada' };
        }
        if (team.type === 'VAB' || normalizedName.includes('vab')) {
          return { teamId: team.id, teamName: team.name, task: 'Spegnimento incendio' };
        }
        if (team.type === 'CRI' || normalizedName.includes('cri') || normalizedName.includes('croce rossa')) {
          return { teamId: team.id, teamName: team.name, task: 'Soccorso feriti' };
        }
        if (team.type === 'VVF' || normalizedName.includes('vvf') || normalizedName.includes('vigili del fuoco')) {
          return { teamId: team.id, teamName: team.name, task: 'Spegnimento incendio + Soccorso feriti' };
        }

        return null;
      })
      .filter((assignment): assignment is { teamId: string; teamName: string; task: string } => assignment !== null);

    onUpdateDeployment({
      ...dep,
      teamAssignments: presetAssignments
    });
  };

  const clearTeamAssignments = (dep: TacticalDeployment) => {
    onUpdateDeployment({
      ...dep,
      teamAssignments: []
    });
  };

  const availableTeamTaskOptions = teamTaskOptions.length > 0 ? teamTaskOptions : DEFAULT_TEAM_TASK_OPTIONS;
  const selectableTeamTaskOptions = availableTeamTaskOptions.includes('Da definire')
    ? availableTeamTaskOptions
    : ['Da definire', ...availableTeamTaskOptions];
  const isUnconfirmedTask = (task?: string) => !task || task === 'Da definire';

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6 border-l-4 border-l-red-500 h-full flex flex-col">
       <div className="flex flex-col md:flex-row justify-between md:items-center mb-4 border-b pb-4 gap-2 shrink-0">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
             <Target className="text-red-600"/> Schieramento Tattico
          </h2>
          
          <div className="flex flex-wrap gap-2">
             {onGoToMapForBlock && (
               <button 
                  onClick={onGoToMapForBlock}
                  className="text-[10px] font-black bg-orange-500 hover:bg-orange-600 text-white px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md active:scale-95"
               >
                  <Cone size={14} /> BLOCCO STRADALE
               </button>
             )}

             <button 
                onClick={onAddDeployment}
                className="text-[10px] font-black bg-red-600 text-white px-3 py-2 rounded-xl flex items-center gap-1.5 hover:bg-red-700 transition-all shadow-[0_0_15px_rgba(220,38,38,0.5)] active:scale-95 animate-pulse"
             >
                <Plus size={14} /> AGGIUNGI POSIZIONE
             </button>

             {onManualSave && (
                <button 
                    onClick={handleInternalSave}
                    disabled={isSaving}
                    className={`text-[10px] font-black px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md active:scale-95 ${saveSuccess ? 'bg-green-600 text-white' : 'bg-slate-800 text-white hover:bg-black'}`}
                >
                    {isSaving ? <RefreshCw size={14} className="animate-spin" /> : saveSuccess ? <CheckCircle size={14} /> : <Save size={14} />}
                    {isSaving ? 'SALVATAGGIO...' : saveSuccess ? 'SALVATO' : 'SALVA MODIFICHE'}
                </button>
             )}
          </div>
       </div>

       <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-1">
          {deployments.length === 0 && (
             <div className="text-center p-6 text-slate-400 text-sm italic border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                Nessun dispiegamento tattico attivo. <br/>
                Usa i pulsanti in alto per posizionare squadre o blocchi.
             </div>
          )}
          {deployments.map(dep => (
             <div key={dep.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 relative group">
                <div className="flex justify-between items-start mb-2">
                   <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                      <span className="font-bold text-sm text-slate-800 uppercase">{dep.label}</span>
                   </div>
                   <button onClick={() => onRemoveDeployment(dep.id)} className="text-slate-400 hover:text-red-500 p-1"><Trash2 size={16}/></button>
                </div>
                <div className="flex flex-wrap gap-1">
                   {dep.assignedResources.personnelIds.map(pid => {
                      const info = getResourceName(pid);
                      let badgeColor = 'bg-gray-200 text-gray-700';
                      if (info.type === 'POLICE') badgeColor = 'bg-indigo-100 text-indigo-700 border-indigo-200';
                      if (info.type === 'VOLUNTEER') badgeColor = 'bg-orange-100 text-orange-700 border-orange-200';
                      if (info.type === 'WORKER') badgeColor = 'bg-blue-100 text-blue-700 border-blue-200';

                      return (
                         <span key={pid} className={`text-[10px] px-2 py-0.5 rounded border ${badgeColor} font-bold`}>
                            {info.name}
                         </span>
                      );
                   })}
                   {dep.assignedResources.personnelIds.length === 0 && <span className="text-xs text-slate-400 italic">Nessuna risorsa assegnata</span>}
                </div>
                <div className="mt-2 text-[10px] text-slate-400 font-mono flex items-center gap-2">
                   <MapPin size={10} /> LOC: {dep.location.x.toFixed(4)}, {dep.location.y.toFixed(4)}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-200">
                   <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase text-slate-500 tracking-wide">Compiti Squadre</span>
                      <div className="flex gap-1">
                         <button
                            onClick={() => applyEmergencyPreset(dep)}
                            disabled={teamCatalog.length === 0}
                            className="px-2 py-1 text-[9px] font-black uppercase rounded border border-indigo-200 bg-indigo-50 text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
                         >
                            Preset PL/VAB/CRI/VVF
                         </button>
                         <button
                            onClick={() => clearTeamAssignments(dep)}
                            disabled={!dep.teamAssignments || dep.teamAssignments.length === 0}
                            className="px-2 py-1 text-[9px] font-black uppercase rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed"
                         >
                            Azzera
                         </button>
                      </div>
                   </div>

                   {teamCatalog.length === 0 ? (
                      <div className="mt-2 text-[11px] italic text-slate-400">
                         Nessuna squadra disponibile per assegnare compiti.
                      </div>
                   ) : (
                      <div className="mt-2 space-y-2">
                         <div className="flex flex-wrap gap-1 pb-1">
                           {TEAM_TABS.map(tab => (
                             <button
                               key={`${dep.id}-${tab.id}`}
                               onClick={() => setActiveTab(tab.id)}
                               className={`px-2 py-1 text-[9px] font-black uppercase rounded border transition-all ${
                                 activeTab === tab.id
                                   ? 'bg-slate-900 text-white border-slate-900'
                                   : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                               }`}
                             >
                               {tab.label} ({teamCounts[tab.id]})
                             </button>
                           ))}
                         </div>

                         {filteredTeams.length === 0 && (
                           <div className="text-[11px] italic text-slate-400 bg-white border border-dashed border-slate-200 rounded-md p-2">
                             Nessun nominativo in questa scheda.
                           </div>
                         )}

                         {filteredTeams.map(team => (
                            <div key={`${dep.id}-${team.id}`} className="flex items-center gap-2">
                               {(() => {
                                  const currentTask = getTeamTask(dep, team.id);
                                  const isAssigned = !!dep.teamAssignments?.find(assignment => assignment.teamId === team.id);
                                  const isUnconfirmed = isAssigned && isUnconfirmedTask(currentTask);
                                  const datalistId = `task-options-${dep.id}-${team.id}`;
                                  return (
                                    <>
                               <div className="w-40 shrink-0">
                                 <div className="text-[11px] font-bold text-slate-700 truncate">{team.name}</div>
                                 {team.subtitle && <div className="text-[9px] text-slate-400">{team.subtitle}</div>}
                               </div>
                               <div className="flex-1 flex items-center gap-1">
                                  <input
                                     list={datalistId}
                                     value={currentTask}
                                     onChange={(e) => updateTeamTask(dep, team, e.target.value)}
                                     placeholder="Es. Spostati in via Buonarroti / Aggiorna situazione"
                                     className={`w-full text-[11px] bg-white border rounded-md px-2 py-1.5 font-medium ${isUnconfirmed ? 'border-amber-300 text-amber-800 bg-amber-50' : 'border-slate-300 text-slate-700'}`}
                                  />
                                  <datalist id={datalistId}>
                                     {selectableTeamTaskOptions.map(option => (
                                        <option key={`${datalistId}-${option}`} value={option}>{option}</option>
                                     ))}
                                  </datalist>
                                  <button
                                     onClick={() => updateTeamTask(dep, team, '')}
                                     className="px-2 py-1 text-[9px] font-black uppercase rounded border border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                                  >
                                     Reset
                                  </button>
                               </div>
                               {isUnconfirmed && (
                                  <span className="text-[9px] px-2 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-700 font-black uppercase">
                                     Non confermato
                                  </span>
                               )}
                                    </>
                                  );
                               })()}
                            </div>
                         ))}
                      </div>
                   )}

                   {dep.teamAssignments && dep.teamAssignments.length > 0 && (
                      <>
                        {dep.teamAssignments.filter(assignment => isUnconfirmedTask(assignment.task)).length > 0 && (
                           <div className="mt-2 text-[10px] font-black uppercase text-amber-700">
                              {dep.teamAssignments.filter(assignment => isUnconfirmedTask(assignment.task)).length} compiti non confermati
                           </div>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1">
                           {dep.teamAssignments.map(assignment => {
                              const isUnconfirmed = isUnconfirmedTask(assignment.task);
                              return (
                                <span
                                  key={`${dep.id}-${assignment.teamId}`}
                                  className={`text-[10px] px-2 py-0.5 rounded border font-bold ${isUnconfirmed ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}
                                >
                                   {assignment.teamName}: {isUnconfirmed ? 'Da definire (non confermato)' : assignment.task}
                                </span>
                              );
                           })}
                        </div>
                      </>
                   )}
                </div>
             </div>
          ))}
       </div>
    </div>
  );
};

// FIX: Added missing default export to satisfy import in TaskDetailView
export default TaskDetailTactical;
