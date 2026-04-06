
import React, { useState } from 'react';
import { ShieldAlert, Plus, Palette, Trash2, UserPlus, Users, Siren, Tag, Loader2, AlertCircle, Edit } from 'lucide-react';
import { VolunteerTeam, Personnel, TeamStatus, InterventionTypeDefinition, Qualification } from '../../types';
import IconPicker, { getIconComponentByToken } from './IconPicker';
import { generateUUID } from '../../utils/uuid';

const TEAM_TYPE_OPTIONS: Array<{ value: VolunteerTeam['type']; label: string }> = [
  { value: 'VAB', label: 'VAB' },
  { value: 'VVF', label: 'VVF / Vigili del Fuoco' },
  { value: 'CRI', label: 'Croce Rossa' },
  { value: 'PROT_CIV', label: 'Protezione Civile' },
  { value: 'OTHER', label: 'Altra Associazione' }
];

interface EmergencyRegistryProps {
  volunteerTeams: VolunteerTeam[];
  setVolunteerTeams: (teams: VolunteerTeam[]) => void;
  municipalWorkers: Personnel[];
  setMunicipalWorkers: (workers: Personnel[]) => void;
  policeOfficers: Personnel[];
  setPoliceOfficers: (police: Personnel[]) => void;
  // NEW PROPS FOR TYPES
  interventionTypes?: InterventionTypeDefinition[];
  setInterventionTypes?: (types: InterventionTypeDefinition[]) => void;
  // NEW PROPS FOR QUALIFICATIONS
  qualifications?: Qualification[];
  emergencyTeamTasks?: string[];
  setEmergencyTeamTasks?: (tasks: string[]) => void;
}

const normalizeRegistryName = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

const EmergencyRegistry: React.FC<EmergencyRegistryProps> = ({
  volunteerTeams, setVolunteerTeams,
  municipalWorkers, setMunicipalWorkers,
  policeOfficers, setPoliceOfficers,
  interventionTypes = [], setInterventionTypes,
  qualifications = [],
  emergencyTeamTasks = [],
  setEmergencyTeamTasks
}) => {
  // State Teams
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamColor, setNewTeamColor] = useState('#2563eb');
  const [newTeamType, setNewTeamType] = useState<VolunteerTeam['type']>('OTHER');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');

  // State Personnel
  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerRole, setNewWorkerRole] = useState('');
  const [newPoliceName, setNewPoliceName] = useState('');
  const [newPoliceRole, setNewPoliceRole] = useState('Agente');

  // State Types
  const [newType, setNewType] = useState('');
  const [newTypeIcon, setNewTypeIcon] = useState('Siren');
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [editingTypeIconId, setEditingTypeIconId] = useState<string | null>(null);
  const [isSavingType, setIsSavingType] = useState(false);
  const [typeError, setTypeError] = useState('');
  const [newEmergencyTask, setNewEmergencyTask] = useState('');

  // --- ACTIONS TEAMS ---
  const addTeam = () => { 
     const teamName = newTeamName.trim();
     if (!teamName) return; 
     const updated = [...volunteerTeams, { id: generateUUID(), name: teamName, type: newTeamType, status: TeamStatus.AVAILABLE, members: [], availableVehicles: [], color: newTeamColor }];
     setVolunteerTeams(updated); 
     setNewTeamName('');
     setNewTeamColor('#2563eb');
  };
  const deleteTeam = (id: string) => { 
    const updated = volunteerTeams.filter(t => t.id !== id);
    setVolunteerTeams(updated); 
    if (selectedTeamId === id) setSelectedTeamId(null); 
  };
  
  const addMemberToTeam = () => { 
     if (!selectedTeamId || !newMemberName.trim() || !newMemberRole.trim()) return; 
     const updated = volunteerTeams.map(team => { if (team.id === selectedTeamId) { return { ...team, members: [...team.members, { id: generateUUID(), name: newMemberName, role: newMemberRole }] }; } return team; });
     setVolunteerTeams(updated); 
     setNewMemberName(''); setNewMemberRole(''); 
  };
  const deleteMemberFromTeam = (teamId: string, memberId: string) => { 
     const updated = volunteerTeams.map(team => { if (team.id === teamId) { return { ...team, members: team.members.filter(m => m.id !== memberId) }; } return team; });
     setVolunteerTeams(updated);
  };

  const addWorker = () => { 
    if (!newWorkerName.trim() || !newWorkerRole.trim()) return; 
    const updated = [...municipalWorkers, { id: generateUUID(), name: newWorkerName, role: newWorkerRole }];
    setMunicipalWorkers(updated); 
    setNewWorkerName(''); 
    setNewWorkerRole(''); 
  };
  const deleteWorker = (id: string) => {
    const updated = municipalWorkers.filter(w => w.id !== id);
    setMunicipalWorkers(updated);
  };

  const addPolice = () => { 
    if (!newPoliceName.trim() || !newPoliceRole.trim()) return; 
    const updated = [...policeOfficers, { id: generateUUID(), name: newPoliceName, role: newPoliceRole }];
    setPoliceOfficers(updated); 
    setNewPoliceName(''); 
    setNewPoliceRole('Agente'); 
  };
  const deletePolice = (id: string) => {
    const updated = policeOfficers.filter(p => p.id !== id);
    setPoliceOfficers(updated);
  };

  // --- ACTIONS TYPES ---
  const addType = async () => {
    if(!newType.trim() || !setInterventionTypes) return;
    const trimmedType = newType.trim().replace(/\s+/g, ' ');
    const hasDuplicate = interventionTypes.some((item) =>
      item.category === 'EMERGENCY' &&
      normalizeRegistryName(item.name) === normalizeRegistryName(trimmedType)
    );
    if (hasDuplicate) {
      setTypeError('Esiste già uno scenario emergenza con questo nome.');
      return;
    }
    setIsSavingType(true);
    setTypeError('');
    const newItem: InterventionTypeDefinition = { 
       id: generateUUID(), 
       name: trimmedType, 
       color: '#dc2626', // Default Red for emergency
       icon: newTypeIcon,
       category: 'EMERGENCY', // FORCED EMERGENCY
       sector: 'Emergenza'
    };
    const updated = [...interventionTypes, newItem];
    try {
      await setInterventionTypes(updated);
      setNewType(''); 
      setNewTypeIcon('Siren');
    } catch (error) {
      setTypeError(`Errore nel salvataggio: ${error instanceof Error ? error.message : 'Riprova'}`);
    } finally {
      setIsSavingType(false);
    }
  };

  const deleteType = async (id: string) => {
    if (!setInterventionTypes) return;
    const updated = interventionTypes.filter(t => t.id !== id);
    try {
      await setInterventionTypes(updated);
    } catch (error) {
      setTypeError(`Errore nella cancellazione: ${error instanceof Error ? error.message : 'Riprova'}`);
    }
  };

  const updateTypeColor = async (id: string, color: string) => {
     if(setInterventionTypes) {
       const updated = interventionTypes.map(t => t.id === id ? {...t, color} : t);
       try {
         await setInterventionTypes(updated);
       } catch (error) {
         setTypeError(`Errore nell'aggiornamento: ${error instanceof Error ? error.message : 'Riprova'}`);
       }
     }
  };

  const updateTypeIcon = async (id: string, icon: string) => {
    if (!setInterventionTypes) return;
    const updated = interventionTypes.map(t => t.id === id ? { ...t, icon } : t);
    try {
      await setInterventionTypes(updated);
      setEditingTypeIconId(null);
    } catch (error) {
      setTypeError(`Errore nell'aggiornamento icona: ${error instanceof Error ? error.message : 'Riprova'}`);
    }
  };

  const emergencyTypes = interventionTypes.filter(t => t.category === 'EMERGENCY');

  const addEmergencyTeamTask = () => {
    if (!setEmergencyTeamTasks || !newEmergencyTask.trim()) return;
    const next = [...emergencyTeamTasks, newEmergencyTask.trim()];
    const unique = Array.from(new Set(next));
    setEmergencyTeamTasks(unique);
    setNewEmergencyTask('');
  };

  const deleteEmergencyTeamTask = (task: string) => {
    if (!setEmergencyTeamTasks) return;
    setEmergencyTeamTasks(emergencyTeamTasks.filter(item => item !== task));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start animate-in fade-in slide-in-from-bottom-2">
       
       {/* COLUMN 1: TEAMS & TYPES */}
       <div className="flex flex-col gap-6 h-full">
           
           {/* 1A: TIPOLOGIE EMERGENZA (NEW) */}
           {setInterventionTypes && (
           <div className="bg-white rounded-2xl shadow-sm border border-red-200 overflow-visible flex flex-col relative">
               <div className="p-4 border-b border-red-50 bg-red-50/30 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                     <div className="p-1.5 bg-red-100 text-red-700 rounded-lg"><Tag size={18} /></div>
                     <h4 className="font-bold text-slate-800">Scenari & Tipologie</h4>
                  </div>
                  <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{emergencyTypes.length}</span>
               </div>
               
               <div className="p-4 border-b border-slate-100 relative space-y-3">
                  <div className="flex gap-2">
                     <button onClick={() => setShowIconPicker(!showIconPicker)} className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-500 hover:border-red-500 hover:text-red-600 transition-colors">
                        {(() => { const Icon = getIconComponentByToken(newTypeIcon, Siren); return <Icon size={18}/> })()}
                     </button>
                     <input placeholder="Es. Allagamento" value={newType} onChange={(e) => setNewType(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-100 focus:border-red-400 transition-all"/>
                     <button onClick={addType} disabled={isSavingType} className={`p-2 rounded-lg transition-colors ${isSavingType ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-red-500 hover:bg-red-600 text-white'}`}>
                        {isSavingType ? <Loader2 size={20} className="animate-spin"/> : <Plus size={20} />}
                     </button>
                  </div>
                  {typeError && (
                     <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <AlertCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5"/>
                        <span className="text-xs text-red-700 font-medium">{typeError}</span>
                     </div>
                  )}
                  {showIconPicker && <IconPicker currentIcon={newTypeIcon} onSelect={setNewTypeIcon} onClose={() => setShowIconPicker(false)} />}
               </div>

               <div className="flex-1 max-h-none md:max-h-[250px] overflow-y-auto p-2 space-y-1 custom-scrollbar">
                  {emergencyTypes.map(item => {
                     const ItemIcon = getIconComponentByToken(item.icon, Siren);
                     return (
                        <div key={item.id} className="relative">
                           <div className="flex items-center gap-3 p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 group transition-all">
                              <div className="relative group/picker cursor-pointer">
                                 <input type="color" value={item.color} onChange={(e) => updateTypeColor(item.id, e.target.value)} className="absolute inset-0 opacity-0 w-8 h-8 cursor-pointer z-10"/>
                                 <div className="w-8 h-8 rounded-lg shadow-sm border border-slate-200 group-hover/picker:scale-110 transition-transform flex items-center justify-center text-white" style={{ backgroundColor: item.color }}><ItemIcon size={14} /></div>
                              </div>
                              <span className="font-bold text-slate-700 text-xs flex-1 truncate">{item.name}</span>
                              <button
                                onClick={() => setEditingTypeIconId(editingTypeIconId === item.id ? null : item.id)}
                                className="text-slate-300 hover:text-blue-500 transition-colors p-1"
                                title="Modifica icona"
                              >
                                <Edit size={14} />
                              </button>
                              <button onClick={() => deleteType(item.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                           </div>
                           {editingTypeIconId === item.id && (
                              <IconPicker currentIcon={item.icon} onSelect={(icon) => updateTypeIcon(item.id, icon)} onClose={() => setEditingTypeIconId(null)} />
                           )}
                        </div>
                     );
                  })}
               </div>
           </div>
           )}

           {setEmergencyTeamTasks && (
           <div className="bg-white rounded-2xl shadow-sm border border-emerald-200 overflow-hidden flex flex-col">
               <div className="p-4 border-b border-emerald-50 bg-emerald-50/30 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                     <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg"><Tag size={18} /></div>
                     <h4 className="font-bold text-slate-800">Compiti Squadre</h4>
                  </div>
                  <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{emergencyTeamTasks.length}</span>
               </div>

               <div className="p-4 border-b border-slate-100">
                  <div className="flex gap-2">
                     <input
                        placeholder="Es. Evacuazione area"
                        value={newEmergencyTask}
                        onChange={(e) => setNewEmergencyTask(e.target.value)}
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-400 transition-all"
                     />
                     <button onClick={addEmergencyTeamTask} className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-lg transition-colors">
                        <Plus size={20} />
                     </button>
                  </div>
               </div>

               <div className="flex-1 max-h-[220px] overflow-y-auto p-2 space-y-1 custom-scrollbar">
                  {emergencyTeamTasks.map(task => (
                     <div key={task} className="flex items-center justify-between p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 transition-all">
                        <span className="font-bold text-slate-700 text-xs">{task}</span>
                        <button onClick={() => deleteEmergencyTeamTask(task)} className="text-slate-300 hover:text-red-500 transition-colors p-1">
                           <Trash2 size={16} />
                        </button>
                     </div>
                  ))}
               </div>
           </div>
           )}

           {/* 1B: TEAMS */}
           <div className="bg-white rounded-2xl shadow-sm border border-yellow-200 overflow-hidden flex flex-col">
               <div className="p-4 border-b border-yellow-50 bg-yellow-50/30 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                     <div className="p-1.5 bg-yellow-100 text-yellow-700 rounded-lg"><ShieldAlert size={18} /></div>
                     <h4 className="font-bold text-slate-800">Squadre Volontari</h4>
                  </div>
               </div>
               
               <div className="p-4 grid grid-cols-1 gap-4">
                  {/* CREATE NEW TEAM */}
                  <div className="bg-yellow-50/50 p-3 rounded-xl border border-yellow-100">
                     <label className="text-[10px] font-bold text-yellow-700 uppercase mb-2 block">Nuova Associazione</label>
                     <div className="space-y-2">
                        <select
                          value={newTeamType}
                          onChange={(e) => setNewTeamType(e.target.value as VolunteerTeam['type'])}
                          className="w-full p-2 bg-white border border-yellow-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-yellow-400 transition-all"
                        >
                          {TEAM_TYPE_OPTIONS.map(option => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </select>

                        <div className="flex gap-2">
                          <input placeholder="Es. VAB" value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} className="flex-1 p-2 bg-white border border-yellow-200 rounded-lg text-sm outline-none focus:ring-1 focus:ring-yellow-400 transition-all"/>
                          <div className="relative w-10 h-10 shrink-0">
                             <input type="color" value={newTeamColor} onChange={(e) => setNewTeamColor(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"/>
                             <div className="w-full h-full rounded-lg border-2 border-white shadow-sm flex items-center justify-center" style={{ backgroundColor: newTeamColor }}><Palette size={14} className="text-white drop-shadow-md"/></div>
                          </div>
                          <button onClick={addTeam} className="bg-yellow-500 text-white p-2 rounded-lg hover:bg-yellow-600 shadow-sm"><Plus size={20}/></button>
                        </div>
                     </div>
                  </div>

                  {/* SELECTOR & MEMBERS */}
                  <div>
                     <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Gestione Membri</label>
                     <select className="w-full p-2 rounded-lg border border-slate-200 font-bold text-sm bg-slate-50 mb-2" onChange={(e) => setSelectedTeamId(e.target.value)} value={selectedTeamId || ''}>
                        <option value="">-- Seleziona Squadra --</option>
                        {volunteerTeams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                     </select>
                     
                     {selectedTeamId && (
                        <div className="flex justify-end mb-2">
                           <button onClick={() => deleteTeam(selectedTeamId)} className="text-[10px] text-red-500 hover:underline flex items-center gap-1"><Trash2 size={12}/> Elimina Squadra</button>
                        </div>
                     )}

                     {selectedTeamId ? (
                        <div className="flex flex-col border-t border-slate-100 pt-4">
                           <div className="flex gap-2 mb-2">
                              <input placeholder="Nome" className="flex-1 p-2 rounded border border-slate-200 text-sm" value={newMemberName} onChange={e => setNewMemberName(e.target.value)}/>
                              <input placeholder="Ruolo" className="flex-1 p-2 rounded border border-slate-200 text-sm" value={newMemberRole} onChange={e => setNewMemberRole(e.target.value)}/>
                              <button onClick={addMemberToTeam} className="bg-yellow-500 text-white p-2 rounded hover:bg-yellow-600"><UserPlus size={18}/></button>
                           </div>
                           <div className="bg-slate-50 rounded-lg border border-slate-200 p-2 overflow-y-auto max-h-[150px]">
                              {volunteerTeams.find(t => t.id === selectedTeamId)?.members.map(m => (
                                 <div key={m.id} className="flex justify-between items-center p-2 border-b border-slate-100 last:border-0">
                                    <div>
                                       <div className="font-bold text-sm text-slate-700">{m.name}</div>
                                       <div className="text-xs text-slate-500">{m.role}</div>
                                    </div>
                                    <button onClick={() => deleteMemberFromTeam(selectedTeamId, m.id)} className="text-red-400 hover:text-red-600"><Trash2 size={14}/></button>
                                 </div>
                              ))}
                           </div>
                        </div>
                     ) : (
                        <div className="flex items-center justify-center p-4 text-slate-400 text-sm italic border border-dashed border-slate-200 rounded-lg">Seleziona una squadra</div>
                     )}
                  </div>
               </div>
           </div>
       </div>

       {/* COLUMN 2: PERSONNEL MANAGEMENT */}
       <div className="flex flex-col gap-6 h-full">
           {/* 2A: PERSONALE COMUNALE */}
           <div className="bg-white rounded-2xl shadow-sm border border-blue-200 overflow-hidden flex flex-col flex-1">
              <div className="p-4 border-b border-blue-50 bg-blue-50/30 flex justify-between items-center">
                 <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-100 text-blue-600 rounded-lg"><Users size={18} /></div>
                    <h4 className="font-bold text-slate-800">Personale Comunale</h4>
                 </div>
                 <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{municipalWorkers.length}</span>
              </div>
              <div className="p-4 border-b border-slate-100">
                 <div className="flex gap-2 mb-2">
                    <input placeholder="Nome e Cognome" value={newWorkerName} onChange={(e) => setNewWorkerName(e.target.value)} autoComplete="off" className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all"/>
                    
                    {/* USE DATALIST FOR ROLE AUTOSUGGEST */}
                    <input 
                       list="qualifications-list" 
                       placeholder="Ruolo" 
                       value={newWorkerRole} 
                       onChange={(e) => setNewWorkerRole(e.target.value)} 
                       className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all"
                    />
                    <datalist id="qualifications-list">
                       {qualifications.map(q => <option key={q.id} value={q.name} />)}
                    </datalist>

                    <button onClick={addWorker} className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-lg transition-colors"><Plus size={20} /></button>
                 </div>
              </div>
              <div className="flex-1 max-h-[200px] overflow-y-auto p-2 space-y-1 custom-scrollbar">
                 {municipalWorkers.map(item => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 group transition-all">
                       <div>
                          <div className="font-bold text-slate-700 text-sm">{item.name}</div>
                          <div className="text-xs text-slate-500 font-medium">{item.role}</div>
                       </div>
                       <button onClick={() => deleteWorker(item.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                    </div>
                 ))}
              </div>
           </div>

           {/* 2B: POLIZIA LOCALE */}
           <div className="bg-white rounded-2xl shadow-sm border border-indigo-200 overflow-hidden flex flex-col flex-1">
              <div className="p-4 border-b border-indigo-50 bg-indigo-50/30 flex justify-between items-center">
                 <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg"><Siren size={18} /></div>
                    <h4 className="font-bold text-slate-800">Polizia Locale</h4>
                 </div>
                 <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{policeOfficers.length}</span>
              </div>
              <div className="p-4 border-b border-slate-100">
                 <div className="flex gap-2 mb-2">
                    <input placeholder="Agente / Ufficiale" value={newPoliceName} onChange={(e) => setNewPoliceName(e.target.value)} autoComplete="off" data-police-input="name" className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"/>
                    <input placeholder="Ruolo" value={newPoliceRole} onChange={(e) => setNewPoliceRole(e.target.value)} autoComplete="off" data-police-input="role" className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"/>
                    <button onClick={addPolice} className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg transition-colors"><Plus size={20} /></button>
                 </div>
              </div>
              <div className="flex-1 max-h-[200px] overflow-y-auto p-2 space-y-1 custom-scrollbar">
                 {policeOfficers.map(item => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 group transition-all">
                       <div>
                          <div className="font-bold text-slate-700 text-sm">{item.name}</div>
                          <div className="text-xs text-slate-500 font-medium">{item.role}</div>
                       </div>
                       <button onClick={() => deletePolice(item.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                    </div>
                 ))}
              </div>
           </div>
       </div>

    </div>
  );
};

export default EmergencyRegistry;
