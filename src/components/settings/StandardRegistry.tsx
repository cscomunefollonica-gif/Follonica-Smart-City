
import React, { useState } from 'react';
import { Briefcase, Plus, Trash2, Users, Tag, HardHat, Phone, Loader2, AlertCircle, Edit } from 'lucide-react';
import { InterventionTypeDefinition, InterventionCategory, SectorDefinition, Qualification, Personnel, User, Role } from '../../types';
import IconPicker, { getIconComponentByToken } from './IconPicker';
import { generateUUID } from '../../utils/uuid';
import { normalizeRole } from '../../utils/role';

interface StandardRegistryProps {
  users?: User[];
  interventionTypes: InterventionTypeDefinition[];
  setInterventionTypes: (types: InterventionTypeDefinition[]) => void;
  sectors?: SectorDefinition[];
  setSectors?: (sectors: SectorDefinition[]) => void;
  qualifications?: Qualification[];
  setQualifications?: (quals: Qualification[]) => void;
  // NEW: Workers
  municipalWorkers?: Personnel[];
  setMunicipalWorkers?: (workers: Personnel[]) => void;
  showOnlyWorkers?: boolean;
}

const normalizeRegistryName = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

const StandardRegistry: React.FC<StandardRegistryProps> = ({ 
   users = [],
   interventionTypes, setInterventionTypes, 
   sectors = [], setSectors, 
   qualifications = [], setQualifications,
   municipalWorkers = [], setMunicipalWorkers,
   showOnlyWorkers = false
}) => {
  // Local State for Sectors
  const [newSector, setNewSector] = useState('');
  const [newSectorIcon, setNewSectorIcon] = useState('Briefcase'); 

  // Local State for Qualifications
  const [newQual, setNewQual] = useState('');

  // Local State for Workers
  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerPhone, setNewWorkerPhone] = useState('');
  const [newWorkerQual, setNewWorkerQual] = useState('');

  // Types State
  const [newType, setNewType] = useState('');
  const [newTypeIcon, setNewTypeIcon] = useState('Tag'); 
  const [newTypeCategory, setNewTypeCategory] = useState<InterventionCategory>('STANDARD'); 
  const [newTypeSector, setNewTypeSector] = useState<string>(''); 

  const [showIconPicker, setShowIconPicker] = useState<'sector' | 'type' | null>(null);
  
  // Loading & Error States for Async Operations
  const [isSavingType, setIsSavingType] = useState(false);
  const [typeError, setTypeError] = useState('');
  const [isSavingSector, setIsSavingSector] = useState(false);
  const [sectorError, setSectorError] = useState('');
  const [editingSectorIconId, setEditingSectorIconId] = useState<string | null>(null);
  const [editingTypeIconId, setEditingTypeIconId] = useState<string | null>(null);
  const [isSavingQual, setIsSavingQual] = useState(false);
  const [qualError, setQualError] = useState('');
  const inferredWorkersFromUsers: Personnel[] = users
    .filter((u) => normalizeRole(u.role) === Role.OPERATOR)
    .map((u) => ({
      id: u.id,
      name: u.name,
      role: 'Operatore',
      phone: undefined,
    }));

  const workersForList = municipalWorkers;
  // --- ACTIONS ---
  const addSector = async () => {
    if(!newSector.trim() || !setSectors) return;
    const trimmedSector = newSector.trim().replace(/\s+/g, ' ');

    if (sectors.some((item) => normalizeRegistryName(item.name) === normalizeRegistryName(trimmedSector))) {
      setSectorError('Esiste già un settore con questo nome.');
      return;
    }
    
    setIsSavingSector(true);
    setSectorError('');
    
    try {
      const newItem: SectorDefinition = { id: generateUUID(), name: trimmedSector, color: '#94a3b8', icon: newSectorIcon };
      await setSectors([...sectors, newItem]);
      setNewSector(''); 
      setNewSectorIcon('Briefcase');
    } catch (error) {
      setSectorError(`Errore nel salvataggio: ${error instanceof Error ? error.message : 'Riprova'}`);
    } finally {
      setIsSavingSector(false);
    }
  };

  const deleteSectorItem = async (id: string) => {
     if(setSectors) {
       try {
         await setSectors(sectors.filter(item => item.id !== id));
       } catch (error) {
         setSectorError(`Errore nella cancellazione: ${error instanceof Error ? error.message : 'Riprova'}`);
       }
     }
  };

  const updateSectorColor = async (id: string, color: string) => {
     if(setSectors) {
       try {
         await setSectors(sectors.map(item => item.id === id ? { ...item, color } : item));
       } catch (error) {
         setSectorError(`Errore nell'aggiornamento: ${error instanceof Error ? error.message : 'Riprova'}`);
       }
     }
  };

  const updateSectorIcon = async (id: string, icon: string) => {
     if(setSectors) {
       try {
         await setSectors(sectors.map(item => item.id === id ? { ...item, icon } : item));
         setEditingSectorIconId(null);
       } catch (error) {
         setSectorError(`Errore nell'aggiornamento icona: ${error instanceof Error ? error.message : 'Riprova'}`);
       }
     }
  };

  // QUALIFICATION HANDLERS
  const addQualification = async () => {
    if(!newQual.trim() || !setQualifications) return;
    setIsSavingQual(true);
    setQualError('');
    const newQ = { id: generateUUID(), name: newQual };
    try {
      await setQualifications([...qualifications, newQ]);
      setNewQual('');
    } catch (error) {
      setQualError(`Errore nel salvataggio: ${error instanceof Error ? error.message : 'Riprova'}`);
    } finally {
      setIsSavingQual(false);
    }
  };

  const deleteQualification = async (id: string) => {
     if(!setQualifications) return;
     try {
       await setQualifications(qualifications.filter(q => q.id !== id));
     } catch (error) {
       setQualError(`Errore nella cancellazione: ${error instanceof Error ? error.message : 'Riprova'}`);
     }
  };

  // WORKER HANDLERS
  const addWorker = () => {
     if (!newWorkerName.trim() || !setMunicipalWorkers) return;
     // If no qualification selected, default to generic
     const role = newWorkerQual || 'Operatore Generico';
     
     const newW: Personnel = {
        id: generateUUID(),
        name: newWorkerName,
        role: role,
        phone: newWorkerPhone
     };
     setMunicipalWorkers([...workersForList, newW]);
     setNewWorkerName('');
     setNewWorkerPhone('');
     setNewWorkerQual('');
  };

  const deleteWorker = (id: string) => {
     if(setMunicipalWorkers) setMunicipalWorkers(workersForList.filter(w => w.id !== id));
  };

  const importWorkersFromUsers = () => {
     if (!setMunicipalWorkers || inferredWorkersFromUsers.length === 0) return;
     setMunicipalWorkers(inferredWorkersFromUsers);
  };

  // TYPES HANDLERS - with async support
  const addType = async () => {
    if(!newType.trim()) return;
    if (!newTypeSector) {
       setTypeError("Devi selezionare un Settore per la tipologia.");
       return;
    }
    const trimmedType = newType.trim().replace(/\s+/g, ' ');
    const trimmedSector = newTypeSector.trim().replace(/\s+/g, ' ');
    const duplicateType = interventionTypes.some((item) =>
      normalizeRegistryName(item.name) === normalizeRegistryName(trimmedType) &&
      item.category === newTypeCategory &&
      normalizeRegistryName(item.sector || '') === normalizeRegistryName(trimmedSector)
    );
    if (duplicateType) {
      setTypeError('Esiste già una tipologia con questo nome nello stesso settore.');
      return;
    }

    setIsSavingType(true);
    setTypeError('');

    try {
      const newItem: InterventionTypeDefinition = { 
         id: generateUUID(), 
         name: trimmedType, 
         color: newTypeCategory === 'EMERGENCY' ? '#dc2626' : '#94a3b8', 
         icon: newTypeIcon,
         category: newTypeCategory,
         sector: trimmedSector
      };
      
      // Call setInterventionTypes (which is async) and wait for it
      await setInterventionTypes([...interventionTypes, newItem]);
      
      setNewType(''); 
      setNewTypeIcon('Tag'); 
      setNewTypeCategory('STANDARD'); 
      setNewTypeSector('');
    } catch (error) {
      setTypeError(`Errore nel salvataggio: ${error instanceof Error ? error.message : 'Riprova'}`);
    } finally {
      setIsSavingType(false);
    }
  };

  const deleteType = async (id: string) => {
    try {
      await setInterventionTypes(interventionTypes.filter(t => t.id !== id));
    } catch (error) {
      setTypeError(`Errore nella cancellazione: ${error instanceof Error ? error.message : 'Riprova'}`);
    }
  };
  
  const updateTypeColor = async (id: string, color: string) => {
    try {
      await setInterventionTypes(interventionTypes.map(t => t.id === id ? {...t, color} : t));
    } catch (error) {
      setTypeError(`Errore nell'aggiornamento: ${error instanceof Error ? error.message : 'Riprova'}`);
    }
  };

  const updateTypeIcon = async (id: string, icon: string) => {
    try {
      await setInterventionTypes(interventionTypes.map(t => t.id === id ? { ...t, icon } : t));
      setEditingTypeIconId(null);
    } catch (error) {
      setTypeError(`Errore nell'aggiornamento icona: ${error instanceof Error ? error.message : 'Riprova'}`);
    }
  };

  if (showOnlyWorkers) {
    return (
       <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-auto md:h-[500px]">
           <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                 <div className="p-1.5 bg-indigo-100 text-indigo-600 rounded-lg"><HardHat size={18} /></div>
                 <h4 className="font-bold text-slate-800">Operatori</h4>
              </div>
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{workersForList.length}</span>
           </div>

           {municipalWorkers.length === 0 && inferredWorkersFromUsers.length > 0 && (
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 flex items-center justify-between gap-2">
                 <span className="text-[11px] font-semibold text-amber-700">
                    Operatori trovati negli account utente. Importali in questa anagrafica.
                 </span>
                 <button
                    onClick={importWorkersFromUsers}
                    className="px-2 py-1 rounded-md text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 hover:bg-amber-200 transition-colors"
                 >
                    Importa
                 </button>
              </div>
           )}
           
           <div className="p-4 border-b border-slate-100 shrink-0 space-y-2">
              <input 
                 placeholder="Nome Cognome" 
                 value={newWorkerName} 
                 onChange={(e) => setNewWorkerName(e.target.value)} 
                 className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
              />
              <input 
                 placeholder="Telefono" 
                 value={newWorkerPhone} 
                 onChange={(e) => setNewWorkerPhone(e.target.value)} 
                 className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
              />
              <div className="flex gap-2">
                 <select 
                    value={newWorkerQual}
                    onChange={(e) => setNewWorkerQual(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-xs font-medium outline-none"
                 >
                    <option value="">-- Seleziona Qualifica --</option>
                    {qualifications.map(q => <option key={q.id} value={q.name}>{q.name}</option>)}
                 </select>
                 <button onClick={addWorker} className="bg-indigo-500 hover:bg-indigo-600 text-white p-2 rounded-lg transition-colors"><Plus size={20} /></button>
              </div>
           </div>

           <div className="flex-1 overflow-visible md:overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {workersForList.map(w => (
                 <div key={w.id} className="flex items-center gap-3 p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 group transition-all">
                    <div className="flex-1 min-w-0">
                       <span className="font-bold text-slate-700 text-xs block truncate">{w.name}</span>
                       <div className="flex items-center gap-2 text-[10px] text-slate-400 uppercase font-medium">
                          <span>{w.role}</span>
                          {w.phone && <span className="flex items-center gap-1 text-slate-500"><Phone size={10}/> {w.phone}</span>}
                       </div>
                    </div>
                    <button onClick={() => deleteWorker(w.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                 </div>
              ))}
           </div>
       </div>
    );
  }

  return (
    <div className={`grid gap-6 items-start animate-in fade-in slide-in-from-bottom-2 ${showOnlyWorkers ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'}`}>
       
       {!showOnlyWorkers && (
       <>
       <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-visible flex flex-col relative h-auto md:h-[500px]">
           <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                 <div className="p-1.5 bg-blue-100 text-blue-600 rounded-lg"><Briefcase size={18} /></div>
                 <h4 className="font-bold text-slate-800">Settori</h4>
              </div>
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{sectors.length}</span>
           </div>
           
           <div className="p-4 border-b border-slate-100 relative shrink-0">
              <div className="flex gap-2">
                 <button onClick={() => setShowIconPicker(showIconPicker === 'sector' ? null : 'sector')} className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-500 hover:border-blue-500 hover:text-blue-600 transition-colors">
                    {(() => { const Icon = getIconComponentByToken(newSectorIcon, Briefcase); return <Icon size={18}/> })()}
                 </button>
                 <input placeholder="Nuovo Settore..." value={newSector} onChange={(e) => setNewSector(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all"/>
                 <button onClick={addSector} disabled={isSavingSector} className={`p-2 rounded-lg transition-colors flex items-center justify-center ${isSavingSector ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600 text-white'}`}>{isSavingSector ? <Loader2 size={20} className="animate-spin"/> : <Plus size={20} />}</button>
              </div>
              {sectorError && (
                 <div className="flex items-start gap-2 p-3 mt-2 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5"/>
                    <span className="text-xs text-red-700 font-medium">{sectorError}</span>
                 </div>
              )}
              {showIconPicker === 'sector' && <IconPicker currentIcon={newSectorIcon} onSelect={setNewSectorIcon} onClose={() => setShowIconPicker(null)} />}
           </div>

           <div className="flex-1 overflow-visible md:overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {sectors.map(item => {
                 const ItemIcon = getIconComponentByToken(item.icon, Briefcase);
                 return (
                    <div key={item.id} className="relative">
                       <div className="flex items-center gap-3 p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 group transition-all">
                          <div className="relative group/picker cursor-pointer">
                             <input type="color" value={item.color} onChange={(e) => updateSectorColor(item.id, e.target.value)} className="absolute inset-0 opacity-0 w-8 h-8 cursor-pointer z-10"/>
                             <div className="w-8 h-8 rounded-lg shadow-sm border border-slate-200 group-hover/picker:scale-110 transition-transform flex items-center justify-center text-white" style={{ backgroundColor: item.color }}><ItemIcon size={14} /></div>
                          </div>
                          <span className="font-bold text-slate-700 text-xs flex-1 truncate">{item.name}</span>
                          <button
                            onClick={() => {
                              setEditingSectorIconId(editingSectorIconId === item.id ? null : item.id);
                              setEditingTypeIconId(null);
                            }}
                            className="text-slate-300 hover:text-blue-500 transition-colors p-1"
                            title="Modifica icona"
                          >
                            <Edit size={14} />
                          </button>
                          <button onClick={() => deleteSectorItem(item.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                       </div>
                       {editingSectorIconId === item.id && (
                          <IconPicker currentIcon={item.icon} onSelect={(icon) => updateSectorIcon(item.id, icon)} onClose={() => setEditingSectorIconId(null)} />
                       )}
                    </div>
                 );
              })}
           </div>
       </div>
       </>
       )}

       {!showOnlyWorkers && (
       <>
       <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-auto md:h-[500px]">
           <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                 <div className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg"><Users size={18} /></div>
                 <h4 className="font-bold text-slate-800">Qualifiche</h4>
              </div>
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{qualifications.length}</span>
           </div>
           
           <div className="p-4 border-b border-slate-100 shrink-0">
              <div className="flex gap-2">
                 <input placeholder="Es. Fabbro" value={newQual} onChange={(e) => setNewQual(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-100 focus:border-emerald-400 transition-all"/>
                 <button onClick={addQualification} disabled={isSavingQual} className={`p-2 rounded-lg transition-colors ${isSavingQual ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600 text-white'}`}>
                    {isSavingQual ? <Loader2 size={20} className="animate-spin"/> : <Plus size={20} />}
                 </button>
              </div>
              {qualError && (
                 <div className="flex items-start gap-2 p-3 mt-2 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5"/>
                    <span className="text-xs text-red-700 font-medium">{qualError}</span>
                 </div>
              )}
           </div>

           <div className="flex-1 overflow-visible md:overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {qualifications.map(item => (
                 <div key={item.id} className="flex items-center gap-3 p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 group transition-all">
                    <span className="font-medium text-slate-700 text-xs flex-1 truncate pl-2">{item.name}</span>
                    <button onClick={() => deleteQualification(item.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                 </div>
              ))}
           </div>
       </div>
       </>
       )}

       {/* CARD 3: PERSONALE OPERATIVO (NEW) */}
       <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-auto md:h-[500px]">
           <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                 <div className="p-1.5 bg-indigo-100 text-indigo-600 rounded-lg"><HardHat size={18} /></div>
                 <h4 className="font-bold text-slate-800">Operatori</h4>
              </div>
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{workersForList.length}</span>
           </div>

           {municipalWorkers.length === 0 && inferredWorkersFromUsers.length > 0 && (
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-100 flex items-center justify-between gap-2">
                 <span className="text-[11px] font-semibold text-amber-700">
                    Operatori trovati negli account utente. Importali in questa anagrafica.
                 </span>
                 <button
                    onClick={importWorkersFromUsers}
                    className="px-2 py-1 rounded-md text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 hover:bg-amber-200 transition-colors"
                 >
                    Importa
                 </button>
              </div>
           )}
           
           <div className="p-4 border-b border-slate-100 shrink-0 space-y-2">
              <input 
                 placeholder="Nome Cognome" 
                 value={newWorkerName} 
                 onChange={(e) => setNewWorkerName(e.target.value)} 
                 className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
              />
              <input 
                 placeholder="Telefono" 
                 value={newWorkerPhone} 
                 onChange={(e) => setNewWorkerPhone(e.target.value)} 
                 className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
              />
              <div className="flex gap-2">
                 <select 
                    value={newWorkerQual}
                    onChange={(e) => setNewWorkerQual(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-xs font-medium outline-none"
                 >
                    <option value="">-- Seleziona Qualifica --</option>
                    {qualifications.map(q => <option key={q.id} value={q.name}>{q.name}</option>)}
                 </select>
                 <button onClick={addWorker} className="bg-indigo-500 hover:bg-indigo-600 text-white p-2 rounded-lg transition-colors"><Plus size={20} /></button>
              </div>
           </div>

           <div className="flex-1 overflow-visible md:overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {workersForList.map(w => (
                 <div key={w.id} className="flex items-center gap-3 p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 group transition-all">
                    <div className="flex-1 min-w-0">
                       <span className="font-bold text-slate-700 text-xs block truncate">{w.name}</span>
                       <div className="flex items-center gap-2 text-[10px] text-slate-400 uppercase font-medium">
                          <span>{w.role}</span>
                          {w.phone && <span className="flex items-center gap-1 text-slate-500"><Phone size={10}/> {w.phone}</span>}
                       </div>
                    </div>
                    <button onClick={() => deleteWorker(w.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                 </div>
              ))}
           </div>
       </div>

       {!showOnlyWorkers && (
       <>
       <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-visible flex flex-col relative h-auto md:h-[500px]">
           <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                 <div className="p-1.5 bg-orange-100 text-orange-600 rounded-lg"><Tag size={18} /></div>
                 <h4 className="font-bold text-slate-800">Tipologie</h4>
              </div>
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{interventionTypes.length}</span>
           </div>
           
           <div className="p-4 border-b border-slate-100 relative space-y-3 shrink-0">
              <div className="flex gap-2">
                 <button onClick={() => setShowIconPicker(showIconPicker === 'type' ? null : 'type')} className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-500 hover:border-orange-500 hover:text-orange-600 transition-colors">
                    {(() => { const Icon = getIconComponentByToken(newTypeIcon, Tag); return <Icon size={18}/> })()}
                 </button>
                 <input placeholder="Es. Manutenzione" value={newType} onChange={(e) => setNewType(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-400 transition-all"/>
                 <button onClick={addType} disabled={isSavingType} className={`p-2 rounded-lg transition-colors flex items-center justify-center ${isSavingType ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-orange-400 hover:bg-orange-500 text-white'}`}>{isSavingType ? <Loader2 size={20} className="animate-spin"/> : <Plus size={20} />}</button>
              </div>
              
              <div className="flex gap-2">
                 <select value={newTypeSector} onChange={(e) => setNewTypeSector(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-medium outline-none">
                    <option value="">-- Settore (Obbligatorio) --</option>
                    {sectors.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                 </select>
                 <div className="flex bg-slate-100 rounded-lg p-0.5 shrink-0">
                    <button onClick={() => setNewTypeCategory('STANDARD')} className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase transition-all ${newTypeCategory === 'STANDARD' ? 'bg-white shadow text-blue-700' : 'text-slate-400'}`}>STD</button>
                    <button onClick={() => setNewTypeCategory('EMERGENCY')} className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase transition-all ${newTypeCategory === 'EMERGENCY' ? 'bg-white shadow text-red-700' : 'text-slate-400'}`}>EMG</button>
                 </div>
              </div>
              {typeError && (
                 <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5"/>
                    <span className="text-xs text-red-700 font-medium">{typeError}</span>
                 </div>
              )}
              {showIconPicker === 'type' && <IconPicker currentIcon={newTypeIcon} onSelect={setNewTypeIcon} onClose={() => setShowIconPicker(null)} />}
           </div>

           <div className="flex-1 overflow-visible md:overflow-y-auto p-2 space-y-1 custom-scrollbar">
              {interventionTypes.map(item => {
                 const ItemIcon = getIconComponentByToken(item.icon, Tag);
                 return (
                    <div key={item.id} className="relative">
                       <div className="flex items-center gap-3 p-3 bg-white hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 group transition-all">
                          <div className="relative group/picker cursor-pointer">
                             <input type="color" value={item.color} onChange={(e) => updateTypeColor(item.id, e.target.value)} className="absolute inset-0 opacity-0 w-8 h-8 cursor-pointer z-10"/>
                             <div className="w-8 h-8 rounded-lg shadow-sm border border-slate-200 group-hover/picker:scale-110 transition-transform flex items-center justify-center text-white" style={{ backgroundColor: item.color }}><ItemIcon size={14} /></div>
                          </div>
                          <div className="flex-1 min-w-0">
                             <span className="font-bold text-slate-700 text-xs truncate block">{item.name}</span>
                             <div className="flex items-center gap-1 mt-0.5">
                                <span className={`text-[8px] font-black uppercase px-1.5 rounded inline-block ${item.category === 'EMERGENCY' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'}`}>{item.category === 'EMERGENCY' ? 'Emergenza' : 'Standard'}</span>
                                {item.sector && <span className="text-[8px] font-bold uppercase px-1.5 rounded inline-block bg-blue-50 text-blue-600 border border-blue-100">{item.sector}</span>}
                             </div>
                          </div>
                          <button
                            onClick={() => {
                              setEditingTypeIconId(editingTypeIconId === item.id ? null : item.id);
                              setEditingSectorIconId(null);
                            }}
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
       </>
       )}
    </div>
  );
};

export default StandardRegistry;
