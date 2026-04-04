
import React, { useMemo, useState } from 'react';
import { X, AlertTriangle, ArrowRight, Minus, Plus, Search, CheckCircle } from 'lucide-react';
import { Task, User, TaskStatus, Priority, TaskSector, TaskOrigin, EmergencyColor, VolunteerTeam, Personnel, InterventionTypeDefinition } from '../../types';
import MapBoard from '../MapBoard';
import { RESOURCE_OPTIONS, generateUUID, getIconComponent, projectFromLatLng, FOLLONICA_BOUNDS } from './constants';
import { buildUnifiedOperatorRoster } from '../../utils/operatorRoster';

interface EmergencyTaskFormProps {
  onClose: () => void;
  onSave: (task: Task, notifyPolice: boolean) => Promise<void>;
  users: User[];
  currentUser?: User;
  isManager: boolean;
  volunteerTeams: VolunteerTeam[];
  municipalWorkers: Personnel[];
  policeOfficers: Personnel[];
  interventionTypes: InterventionTypeDefinition[];
}

type ActivationPickerTab = 'OPERATORS' | 'POLICE';
type ExternalForceKey =
  | 'cri'
  | 'carabinieri'
  | 'poliziaStato'
  | 'medico112'
  | 'infermiere112'
  | 'automedica112'
  | 'operatoriSanitari';

interface ActivationOption {
  id: string;
  name: string;
  subtitle: string;
}

interface ActivationTabConfig {
  id: ActivationPickerTab;
  label: string;
  options: ActivationOption[];
}

const EmergencyTaskForm: React.FC<EmergencyTaskFormProps> = ({
  onClose, onSave, users, currentUser, isManager, volunteerTeams, municipalWorkers, policeOfficers, interventionTypes
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{x: number, y: number} | null>(null);
  
  // New Search State
  const [flyToLocation, setFlyToLocation] = useState<{lat: number, lng: number} | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const [selectedTypeId, setSelectedTypeId] = useState<string>('');
  const [emColor, setEmColor] = useState<EmergencyColor>(EmergencyColor.YELLOW);
  const [peopleInvolved, setPeopleInvolved] = useState<number>(0);
  const [peopleInDanger, setPeopleInDanger] = useState<number>(0); 
  const [selectedResources, setSelectedResources] = useState<string[]>([]);
  const [selectedActivationIds, setSelectedActivationIds] = useState<string[]>([]);
  const [isActivationModalOpen, setIsActivationModalOpen] = useState(false);
  const [activationModalTab, setActivationModalTab] = useState<ActivationPickerTab>('OPERATORS');
  const [activationSearch, setActivationSearch] = useState('');
  const [activationDraftIds, setActivationDraftIds] = useState<string[]>([]);
  const [externalForces, setExternalForces] = useState<Record<ExternalForceKey, number>>({
    cri: 0,
    carabinieri: 0,
    poliziaStato: 0,
    medico112: 0,
    infermiere112: 0,
    automedica112: 0,
    operatoriSanitari: 0
  });

  const toggleResource = (resKey: string) => {
     setSelectedResources(prev => prev.includes(resKey) ? prev.filter(k => k !== resKey) : [...prev, resKey]);
  };

  const toggleActivation = (id: string) => {
     setSelectedActivationIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const operatorOptions = useMemo<ActivationOption[]>(() => {
    return buildUnifiedOperatorRoster(users, municipalWorkers, {
      userSubtitle: 'Operatore comunale',
      workerSubtitleFallback: 'Operatore comunale'
    })
      .map(({ id, name, subtitle }) => ({ id, name, subtitle }))
      .sort((a, b) => a.name.localeCompare(b.name, 'it', { sensitivity: 'base' }));
  }, [users, municipalWorkers]);

  const activationTabs = useMemo<ActivationTabConfig[]>(() => {
    const tabs: ActivationTabConfig[] = [];

    if (operatorOptions.length > 0) {
      tabs.push({
        id: 'OPERATORS',
        label: 'Operatori Comunali',
        options: operatorOptions
      });
    }
    if (policeOfficers.length > 0) {
      tabs.push({
        id: 'POLICE',
        label: 'Polizia Locale',
        options: policeOfficers.map(officer => ({
          id: officer.id,
          name: officer.name,
          subtitle: officer.role || 'Agente'
        }))
      });
    }
    return tabs;
  }, [operatorOptions, policeOfficers]);

  const activationResourceIds = useMemo(() => {
    return new Set(activationTabs.flatMap(tab => tab.options.map(option => option.id)));
  }, [activationTabs]);

  const selectedOperatorIds = useMemo(() => {
    const operatorIds = new Set(activationTabs.find(tab => tab.id === 'OPERATORS')?.options.map(option => option.id) || []);
    return selectedActivationIds.filter(id => operatorIds.has(id));
  }, [activationTabs, selectedActivationIds]);

  const selectedPoliceIds = useMemo(() => {
    const policeIds = new Set(activationTabs.find(tab => tab.id === 'POLICE')?.options.map(option => option.id) || []);
    return selectedActivationIds.filter(id => policeIds.has(id));
  }, [activationTabs, selectedActivationIds]);

  const activeActivationTab = useMemo(() => {
    return activationTabs.find(tab => tab.id === activationModalTab) || activationTabs[0];
  }, [activationTabs, activationModalTab]);

  const filteredActivationOptions = useMemo(() => {
    if (!activeActivationTab) return [];
    const query = activationSearch.trim().toLowerCase();
    if (!query) return activeActivationTab.options;
    return activeActivationTab.options.filter(option => {
      const haystack = `${option.name} ${option.subtitle}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [activeActivationTab, activationSearch]);

  const activeTabSelectedCount = useMemo(() => {
    if (!activeActivationTab) return 0;
    return activeActivationTab.options.filter(option => activationDraftIds.includes(option.id)).length;
  }, [activeActivationTab, activationDraftIds]);

  const openActivationModal = (initialTab: ActivationPickerTab) => {
    const fallbackTab = activationTabs[0]?.id;
    const nextTab = activationTabs.find(tab => tab.id === initialTab)?.id || fallbackTab;
    if (!nextTab) return;
    setActivationModalTab(nextTab);
    setActivationSearch('');
    setActivationDraftIds(selectedActivationIds.filter(id => activationResourceIds.has(id)));
    setIsActivationModalOpen(true);
  };

  const closeActivationModal = () => {
    setIsActivationModalOpen(false);
    setActivationSearch('');
    setActivationDraftIds([]);
  };

  const toggleDraftActivation = (id: string) => {
    setActivationDraftIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const clearActiveTabDraft = () => {
    if (!activeActivationTab) return;
    const tabIds = new Set(activeActivationTab.options.map(option => option.id));
    setActivationDraftIds(prev => prev.filter(id => !tabIds.has(id)));
  };

  const selectAllActiveTabDraft = () => {
    if (!activeActivationTab) return;
    const tabIds = activeActivationTab.options.map(option => option.id);
    setActivationDraftIds(prev => Array.from(new Set([...prev, ...tabIds])));
  };

  const confirmActivationModal = () => {
    const preservedIds = selectedActivationIds.filter(id => !activationResourceIds.has(id));
    const merged = Array.from(new Set([...preservedIds, ...activationDraftIds]));
    setSelectedActivationIds(merged);
    closeActivationModal();
  };

  const getSelectionPreview = (ids: string[], tabId: ActivationPickerTab) => {
    const tab = activationTabs.find(item => item.id === tabId);
    if (!tab || ids.length === 0) return 'Nessuno selezionato';
    const selectedOptions = tab.options.filter(option => ids.includes(option.id));
    const names = selectedOptions.slice(0, 2).map(option => option.name);
    if (selectedOptions.length <= 2) return names.join(', ');
    return `${names.join(', ')} +${selectedOptions.length - 2}`;
  };

  const emergencyHealthFields: { key: ExternalForceKey; label: string }[] = [
    { key: 'medico112', label: 'Medico 112' },
    { key: 'infermiere112', label: 'Infermiere 112' },
    { key: 'automedica112', label: 'Automedica 112' },
    { key: 'operatoriSanitari', label: 'Operatori sanitari aggiuntivi' }
  ];

  const externalForceFields: { key: ExternalForceKey; label: string }[] = [
    { key: 'cri', label: 'Personale CRI' },
    { key: 'carabinieri', label: 'Carabinieri' },
    { key: 'poliziaStato', label: 'Polizia di Stato' }
  ];

  const updateExternalForce = (key: ExternalForceKey, delta: number) => {
    setExternalForces(prev => ({
      ...prev,
      [key]: Math.max(0, prev[key] + delta)
    }));
  };

  const setExternalForce = (key: ExternalForceKey, rawValue: string) => {
    const nextValue = Number.parseInt(rawValue, 10);
    setExternalForces(prev => ({
      ...prev,
      [key]: Number.isNaN(nextValue) ? 0 : Math.max(0, nextValue)
    }));
  };

  const apply112Preset = () => {
    setExternalForces(prev => ({
      ...prev,
      medico112: 1,
      infermiere112: 1,
      automedica112: 1
    }));
  };

  const handleSearch = async () => {
     if (!address.trim()) return;
     setIsSearching(true);
     try {
        const viewBox = `${FOLLONICA_BOUNDS.minLng},${FOLLONICA_BOUNDS.minLat},${FOLLONICA_BOUNDS.maxLng},${FOLLONICA_BOUNDS.maxLat}`;
        const cleanAddress = address.replace(/follonica/gi, '').trim().replace(/,$/, '');
        const query = `${cleanAddress}, Follonica`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=5&viewbox=${viewBox}&bounded=1&countrycodes=it`;

        const response = await fetch(url);
        if (!response.ok) {
           throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        
        if (data && data.length > 0) {
           const exactMatch = data.find((d: any) => d.address && d.address.house_number);
           const bestMatch = exactMatch || data[0];

           const lat = parseFloat(bestMatch.lat);
           const lng = parseFloat(bestMatch.lon);
           
           setFlyToLocation({ lat, lng });
           const projected = projectFromLatLng(lat, lng);
           setCoords(projected);
        } else {
           alert("Indirizzo non trovato a Follonica. Prova con via + numero civico.");
        }
     } catch (err) {
        console.error("Geocoding error", err);
        alert("Errore durante la ricerca indirizzo.");
     } finally {
        setIsSearching(false);
     }
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    if (!coords) {
       alert("Seleziona prima la posizione sulla mappa.");
       return;
    }

    const finalLocation = { ...coords, label: address || 'Posizione Selezionata' };
    const activeUser = currentUser || users.find(u => u.isOnline) || users[0];

    const newTask: Task = {
      id: generateUUID(),
      title,
      description,
      location: finalLocation,
      status: TaskStatus.PENDING,
      priority: Priority.HIGH,
      sector: TaskSector.ROADS,
      origin: isManager ? TaskOrigin.CENTRAL : TaskOrigin.AUTONOMOUS,
      assignedTo: undefined,
      assignedTeamIds: selectedActivationIds,
      createdAt: new Date(),
      createdBy: activeUser.id,
      isEmergency: true,
      emergencyData: {
        colorCode: emColor,
        riskLife: peopleInDanger > 0,
        peopleInvolved: peopleInvolved,
        peopleInDanger: peopleInDanger,
        risks: { fire: false, flood: false, collapse: false, gas: false, electric: false },
        resources: { 
           pump: selectedResources.includes('pump'), 
           earthmover: selectedResources.includes('earthmover'), 
           towerLight: selectedResources.includes('towerLight'), 
           boat: selectedResources.includes('boat'), 
           chainsaw: selectedResources.includes('chainsaw'), 
           offroad: selectedResources.includes('offroad') 
        },
        externalForces,
        roadStatus: 'Libera' as any
      }
    };
    
    if (selectedTypeId) {
        const typeDef = interventionTypes?.find(t => t.id === selectedTypeId);
        if (typeDef) newTask.type = typeDef.name;
    }

    try {
      await onSave(newTask, false); // No auto-police notification from Quick Emergency
    } catch (error) {
      alert((error instanceof Error ? error.message : 'Errore durante il salvataggio. Riprova.'));
    }
  };

  const filteredTypes = interventionTypes.filter(t => t.category === 'EMERGENCY');

  return (
    <div className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex items-center justify-center p-2 md:p-4 animate-in fade-in duration-200">
      {isActivationModalOpen && activeActivationTab && (
        <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="px-4 py-3 border-b border-slate-700 bg-slate-950/80 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white uppercase">Selezione Risorse</h3>
                <p className="text-[10px] text-slate-400">Attiva operai comunali e polizia locale da coinvolgere.</p>
              </div>
              <button onClick={closeActivationModal} className="p-1.5 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700">
                <X size={16} />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/70">
              <div className="flex gap-2 mb-3">
                {activationTabs.map(tab => {
                  const selectedCount = tab.options.filter(option => activationDraftIds.includes(option.id)).length;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => { setActivationModalTab(tab.id); setActivationSearch(''); }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase border transition-all ${
                        activationModalTab === tab.id
                          ? 'bg-white text-slate-900 border-white'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {tab.label} ({selectedCount})
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" size={13} />
                <input
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 outline-none focus:border-red-500"
                  placeholder={`Cerca in ${activeActivationTab.label.toLowerCase()}...`}
                  value={activationSearch}
                  onChange={(e) => setActivationSearch(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between mt-3">
                <div className="text-[10px] text-slate-400 font-bold">
                  {activeTabSelectedCount} selezionati in {activeActivationTab.label}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={selectAllActiveTabDraft}
                    className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 hover:border-slate-500"
                  >
                    Seleziona tutti
                  </button>
                  <button
                    onClick={clearActiveTabDraft}
                    className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300 hover:border-slate-500"
                  >
                    Pulisci tab
                  </button>
                </div>
              </div>
            </div>

            <div className="max-h-[46vh] overflow-y-auto custom-scrollbar p-4 space-y-2 bg-slate-900">
              {filteredActivationOptions.length === 0 && (
                <div className="text-center text-xs text-slate-500 italic border border-dashed border-slate-700 rounded-lg py-6">
                  Nessun risultato per la ricerca corrente.
                </div>
              )}
              {filteredActivationOptions.map(option => {
                const isSelected = activationDraftIds.includes(option.id);
                return (
                  <button
                    key={option.id}
                    onClick={() => toggleDraftActivation(option.id)}
                    className={`w-full p-2.5 rounded-lg border flex items-center justify-between transition-all text-left ${
                      isSelected
                        ? 'bg-blue-50 border-blue-300 text-blue-900'
                        : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs">{option.name}</div>
                      <div className="text-[10px] opacity-75">{option.subtitle}</div>
                    </div>
                    {isSelected && <CheckCircle size={16} className="text-blue-600" />}
                  </button>
                );
              })}
            </div>

            <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold">
                Totale selezionati: {activationDraftIds.length}
              </span>
              <div className="flex gap-2">
                <button onClick={closeActivationModal} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700 hover:border-slate-500">
                  Annulla
                </button>
                <button onClick={confirmActivationModal} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-black border border-red-700 hover:bg-red-700">
                  Conferma ({activationDraftIds.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-[#0f172a] w-full md:w-[92vw] lg:w-[85vw] h-[100dvh] md:h-[95dvh] rounded-none md:rounded-3xl shadow-2xl flex flex-col border border-slate-800 overflow-hidden">
        <div className="px-3 md:px-6 py-3 bg-slate-900 border-b border-slate-800 flex justify-between items-center shrink-0">
           <div className="flex items-center gap-3"><div className="p-1.5 bg-red-600 rounded-lg animate-pulse shadow-[0_0_15px_rgba(220,38,38,0.5)]"><AlertTriangle className="text-white" size={20} /></div><div><h2 className="text-lg font-black text-white uppercase tracking-tight leading-none">Nuova Allerta</h2><p className="text-[10px] font-bold text-red-500 mt-0.5">PROTOCOLLO EMERGENZA</p></div></div>
           <button onClick={onClose} className="p-1.5 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700"><X size={18} /></button>
        </div>
        <div className="flex-1 flex flex-col p-4 gap-4 min-h-0 bg-[#020617] overflow-y-auto custom-scrollbar">
           <div className="space-y-2 shrink-0">
              <input className="w-full p-2.5 rounded-xl font-bold text-base outline-none bg-white text-black border-2 border-slate-700 focus:border-red-500 placeholder:text-slate-400 h-10" placeholder="COSA STA SUCCEDENDO? (TITOLO)" value={title} onChange={(e) => setTitle(e.target.value)}/>
              <textarea className="w-full p-2.5 rounded-xl font-medium text-sm outline-none bg-white text-black border-2 border-slate-700 focus:border-red-500 resize-none placeholder:text-slate-400 h-16" placeholder="Dettagli operativi..." value={description} onChange={(e) => setDescription(e.target.value)}/>
           </div>
           <div className="flex flex-col sm:flex-row gap-3 md:gap-4 shrink-0">
              <div className="flex-1 flex flex-col gap-3">
                 <div><label className="text-[9px] font-bold text-slate-500 uppercase mb-1 block">Priorità</label><div className="grid grid-cols-4 gap-2 h-16">{[{ c: EmergencyColor.GREEN, l: 'VERDE', bg: 'bg-green-600', border: 'border-green-800', txt: 'text-white' },{ c: EmergencyColor.YELLOW, l: 'GIALLO', bg: 'bg-yellow-400', border: 'border-yellow-600', txt: 'text-black' },{ c: EmergencyColor.RED, l: 'ROSSO', bg: 'bg-red-600', border: 'border-red-800', txt: 'text-white' },{ c: EmergencyColor.BLACK, l: 'NERO', bg: 'bg-black', border: 'border-gray-400', txt: 'text-white' }].map(opt => (<button key={opt.c} onClick={() => setEmColor(opt.c)} className={`rounded-lg border font-black text-[10px] md:text-xs uppercase transition-all flex flex-col items-center justify-center gap-1 h-full border-b-4 active:border-b-0 active:translate-y-1 ${opt.bg} ${opt.border} ${opt.txt} ${emColor === opt.c ? 'ring-2 ring-white z-10 scale-[1.02]' : 'opacity-70 hover:opacity-100'}`}><div className={`w-3 h-3 rounded-full border-2 ${opt.c === EmergencyColor.YELLOW ? 'border-black' : 'border-white'}`}></div>{opt.l}</button>))}</div></div>
                 <div><label className="text-[9px] font-bold text-slate-500 uppercase mb-1 block">Tipologia</label><div className="grid grid-cols-4 md:grid-cols-6 gap-2">{filteredTypes?.map(t => { const IconComponent = getIconComponent(t.icon); return (<button key={t.id} onClick={() => { setSelectedTypeId(t.id); setTitle(t.name); }} className={`p-1.5 rounded-lg border flex flex-col items-center justify-center gap-1 h-16 transition-all group ${selectedTypeId === t.id ? 'bg-white border-white text-slate-900 shadow-md scale-[0.98]' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}><IconComponent size={20} style={{ color: t.color }} className={selectedTypeId === t.id ? '' : 'opacity-70 group-hover:opacity-100'} /><span className="text-[8px] font-bold uppercase text-center leading-none truncate w-full">{t.name}</span></button>)})}</div></div>
                 
                 <div>
                    <label className="text-[9px] font-bold text-slate-500 uppercase mb-1 block">Mezzi & Attrezzature</label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                       {RESOURCE_OPTIONS.map(res => {
                          const isSelected = selectedResources.includes(res.key);
                          return (
                             <button 
                                key={res.key} 
                                onClick={() => toggleResource(res.key)}
                                className={`p-2 rounded-lg border flex flex-col items-center justify-center gap-1 h-14 transition-all ${
                                   isSelected 
                                   ? 'bg-slate-800 border-white text-white shadow-[0_0_10px_rgba(255,255,255,0.2)]' 
                                   : 'bg-slate-900 border-slate-700 text-slate-500 hover:bg-slate-800 hover:text-slate-300'
                                }`}
                             >
                                <res.icon size={18} style={{ color: isSelected ? res.color : 'inherit' }} />
                                <span className="text-[8px] font-bold uppercase">{res.label}</span>
                             </button>
                          )
                       })}
                    </div>
                 </div>

              </div>
              <div className="w-full sm:w-36 md:w-48 flex sm:flex-col gap-3 pt-1 sm:pt-5">
                 <div className="flex-1 bg-slate-800 border-2 border-slate-700 rounded-xl flex flex-col items-center justify-between p-2 relative"><label className="text-[9px] font-bold text-slate-400 uppercase text-center mb-1">Coinvolti</label><div className="flex-1 w-full flex flex-col justify-center items-center"><button onClick={() => setPeopleInvolved(peopleInvolved + 1)} className="w-full p-2 bg-slate-700 hover:bg-slate-600 rounded-t-lg text-slate-300 flex justify-center"><Plus size={20}/></button><input type="number" min="0" value={peopleInvolved} onChange={(e) => setPeopleInvolved(parseInt(e.target.value) || 0)} className="w-full bg-slate-900 text-white font-black text-3xl text-center outline-none py-2 border-y border-slate-700"/><button onClick={() => setPeopleInvolved(Math.max(0, peopleInvolved - 1))} className="w-full p-2 bg-slate-700 hover:bg-slate-600 rounded-b-lg text-slate-300 flex justify-center"><Minus size={20}/></button></div></div>
                 <div className={`flex-1 border-2 rounded-xl flex flex-col items-center justify-between p-2 relative transition-all ${peopleInDanger > 0 ? 'bg-red-900/50 border-red-500 animate-pulse' : 'bg-slate-800 border-slate-700'}`}><label className={`text-[9px] font-bold uppercase text-center mb-1 ${peopleInDanger > 0 ? 'text-red-400' : 'text-slate-400'}`}>Pericolo Vita</label><div className="flex-1 w-full flex flex-col justify-center items-center"><button onClick={() => setPeopleInDanger(peopleInDanger + 1)} className={`w-full p-2 rounded-t-lg flex justify-center ${peopleInDanger > 0 ? 'bg-red-800 text-white hover:bg-red-700' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}><Plus size={20}/></button><input type="number" min="0" value={peopleInDanger} onChange={(e) => setPeopleInDanger(parseInt(e.target.value) || 0)} className={`w-full font-black text-3xl text-center outline-none py-2 border-y border-transparent ${peopleInDanger > 0 ? 'bg-red-950 text-red-500' : 'bg-slate-900 text-slate-500'}`}/><button onClick={() => setPeopleInDanger(Math.max(0, peopleInDanger - 1))} className={`w-full p-2 rounded-b-lg flex justify-center ${peopleInDanger > 0 ? 'bg-red-800 text-white hover:bg-red-700' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}><Minus size={20}/></button></div></div>
              </div>
           </div>
           
           {/* MAP & TEAMS ROW */}
           <div className="flex-1 flex flex-col lg:flex-row gap-4 min-h-[300px]">
              
              {/* Activations Selector */}
              <div className="w-full lg:w-[37.33rem] lg:shrink-0 bg-slate-900/50 rounded-xl border border-slate-800 flex flex-col p-3 overflow-hidden">
                 <div className="flex justify-between items-end mb-2">
                    <label className="text-[9px] font-bold text-slate-500 uppercase">Risorse Attivabili</label>
                    {selectedActivationIds.length > 0 && <span className="text-[9px] text-green-400 font-bold">{selectedActivationIds.length} Selezionate</span>}
                 </div>
                 <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-1">
                    {volunteerTeams.length > 0 && (
                      <div>
                        <div className="text-[9px] font-black uppercase text-yellow-500 mb-1">Volontari</div>
                        <div className="space-y-2">
                           {volunteerTeams.map(team => {
                              const isSelected = selectedActivationIds.includes(team.id);
                              return (
                                <button key={team.id} onClick={() => toggleActivation(team.id)} className={`w-full p-2.5 rounded-lg border flex items-center justify-between transition-all ${isSelected ? 'bg-white border-white text-slate-900 shadow-md' : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'}`}>
                                   <div className="text-left">
                                      <div className="font-bold text-xs">{team.name}</div>
                                      <div className="text-[9px] opacity-70 flex gap-2"><span>{team.members.length} Uomini</span><span>• {team.availableVehicles.length} Mezzi</span></div>
                                   </div>
                                   {isSelected && <CheckCircle size={16} className="text-green-600" fill="currentColor" color="white" />}
                                </button>
                              );
                           })}
                        </div>
                      </div>
                    )}

                    {activationTabs.find(tab => tab.id === 'OPERATORS') && (
                      <div>
                        <div className="text-[9px] font-black uppercase text-blue-400 mb-1">Operai Comunali</div>
                        <button
                          onClick={() => openActivationModal('OPERATORS')}
                          className={`w-full p-2.5 rounded-lg border transition-all text-left ${
                            selectedOperatorIds.length > 0
                              ? 'bg-blue-50 border-blue-300 text-blue-900'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-bold text-xs">
                                {selectedOperatorIds.length > 0 ? `${selectedOperatorIds.length} selezionati` : 'Nessun operaio selezionato'}
                              </div>
                              <div className="text-[9px] opacity-80 mt-0.5 truncate">
                                {getSelectionPreview(selectedOperatorIds, 'OPERATORS')}
                              </div>
                            </div>
                            <span className="text-[9px] font-black uppercase px-2 py-1 rounded border border-current/30">
                              {selectedOperatorIds.length > 0 ? 'Modifica' : 'Seleziona'}
                            </span>
                          </div>
                        </button>
                      </div>
                    )}

                    {activationTabs.find(tab => tab.id === 'POLICE') && (
                      <div>
                        <div className="text-[9px] font-black uppercase text-indigo-400 mb-1">Polizia Locale</div>
                        <button
                          onClick={() => openActivationModal('POLICE')}
                          className={`w-full p-2.5 rounded-lg border transition-all text-left ${
                            selectedPoliceIds.length > 0
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                              : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-bold text-xs">
                                {selectedPoliceIds.length > 0 ? `${selectedPoliceIds.length} selezionati` : 'Nessun agente selezionato'}
                              </div>
                              <div className="text-[9px] opacity-80 mt-0.5 truncate">
                                {getSelectionPreview(selectedPoliceIds, 'POLICE')}
                              </div>
                            </div>
                            <span className="text-[9px] font-black uppercase px-2 py-1 rounded border border-current/30">
                              {selectedPoliceIds.length > 0 ? 'Modifica' : 'Seleziona'}
                            </span>
                          </div>
                        </button>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <div className="text-[9px] font-black uppercase text-red-400">Sanita 112 (solo numero)</div>
                        <button
                          onClick={apply112Preset}
                          className="text-[9px] font-black uppercase px-2 py-1 rounded-md border border-red-700 bg-red-900/30 text-red-300 hover:bg-red-800/40"
                        >
                          Preset 112
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {emergencyHealthFields.map(field => (
                          <div key={field.key} className="rounded-lg border border-slate-700 bg-slate-800 p-2 flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-200">{field.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => updateExternalForce(field.key, -1)}
                                className="h-6 w-6 rounded-md bg-slate-900 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700"
                              >
                                <Minus size={12} />
                              </button>
                              <input
                                type="number"
                                min="0"
                                value={externalForces[field.key]}
                                onChange={(e) => setExternalForce(field.key, e.target.value)}
                                className="w-12 h-6 text-center text-[10px] font-black bg-slate-900 border border-slate-700 rounded-md text-white outline-none focus:border-red-500"
                              />
                              <button
                                onClick={() => updateExternalForce(field.key, 1)}
                                className="h-6 w-6 rounded-md bg-slate-900 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[9px] font-black uppercase text-orange-400 mb-1">Forze Esterne (solo numero)</div>
                      <div className="space-y-1.5">
                        {externalForceFields.map(field => (
                          <div key={field.key} className="rounded-lg border border-slate-700 bg-slate-800 p-2 flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold text-slate-200">{field.label}</span>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => updateExternalForce(field.key, -1)}
                                className="h-6 w-6 rounded-md bg-slate-900 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700"
                              >
                                <Minus size={12} />
                              </button>
                              <input
                                type="number"
                                min="0"
                                value={externalForces[field.key]}
                                onChange={(e) => setExternalForce(field.key, e.target.value)}
                                className="w-12 h-6 text-center text-[10px] font-black bg-slate-900 border border-slate-700 rounded-md text-white outline-none focus:border-orange-500"
                              />
                              <button
                                onClick={() => updateExternalForce(field.key, 1)}
                                className="h-6 w-6 rounded-md bg-slate-900 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    
                 </div>
              </div>
              
              {/* Map Container - FORCE HEIGHT */}
              <div className="flex-1 min-w-0 rounded-xl overflow-hidden border-2 border-slate-700 relative shadow-xl bg-slate-900 flex flex-col min-h-[300px]">
                 <div className="p-2.5 border-b border-slate-700 bg-slate-900/90 shrink-0">
                    <div className="relative flex gap-2">
                       <div className="relative flex-1">
                          <input
                             className="w-full pl-8 pr-3 py-2 bg-slate-800 border border-slate-600 rounded-lg font-bold text-white text-xs outline-none focus:border-red-500 focus:bg-slate-900 transition-all placeholder:text-slate-500"
                             placeholder="Cerca via e civico..."
                             value={address}
                             onChange={(e) => setAddress(e.target.value)}
                             onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                          />
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14}/>
                       </div>
                       <button
                          onClick={handleSearch}
                          disabled={isSearching || !address.trim()}
                          className="px-3 py-2 rounded-lg bg-red-600 text-white text-[10px] font-black tracking-wide disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed"
                       >
                          {isSearching ? '...' : 'CERCA'}
                       </button>
                    </div>
                 </div>
                 <div className="flex-1 relative w-full h-full">
                    <MapBoard tasks={[]} onTaskClick={() => {}} isEmergencyMode={true} enableClickToPick={true} selectedLocation={coords} onLocationSelect={(c) => setCoords({x: c.x, y: c.y})} flyToPoint={flyToLocation} />
                 </div>
              </div>
           </div>
        </div>
        <div className="px-3 md:px-6 py-2.5 md:py-3 pb-[env(safe-area-inset-bottom)] bg-slate-900 border-t border-slate-800 flex gap-3 shrink-0 min-h-16 items-center">
           <button onClick={onClose} className="w-24 py-2.5 rounded-xl font-bold text-slate-400 bg-slate-800 hover:bg-slate-700 hover:text-white transition-colors text-xs">ANNULLA</button>
           <button onClick={handleSave} className="flex-1 py-2.5 rounded-xl font-black text-sm md:text-base text-white bg-red-600 hover:bg-red-700 shadow-[0_0_20px_rgba(220,38,38,0.4)] flex items-center justify-center gap-2 transition-transform active:scale-[0.98] group border-b-4 border-red-800 active:border-b-0 active:translate-y-1"><AlertTriangle size={18} className="group-hover:animate-pulse"/><div className="flex flex-col items-start leading-none"><span>LANCIA & VAI AL QUADRO TATTICO</span><span className="text-[9px] font-medium opacity-80 flex items-center gap-1">GESTIONE IMMEDIATA RISORSE <ArrowRight size={8}/></span></div></button>
        </div>
      </div>
    </div>
  );
};

export default EmergencyTaskForm;
