
import React, { useState, useEffect } from 'react';
import { X, Search, ChevronRight, ChevronLeft, Send, Zap, Plus, Users, CheckCircle, Flame, AlertTriangle, ArrowLeft, Tag, Briefcase, Ban, Siren, Shield, Loader2 } from 'lucide-react';
import { Task, User, TaskStatus, Priority, TaskOrigin, Role, InterventionTypeDefinition, SectorDefinition } from '../../types';
import MapBoard from '../MapBoard';
import AIAssistant from './AIAssistant';
import { PRIORITY_CONFIG, generateUUID, projectFromLatLng, FOLLONICA_BOUNDS } from './constants';
import { ALL_ICONS } from '../settings/IconPicker';

interface StandardTaskFormProps {
  onClose: () => void;
  onSave: (task: Task, notifyPolice: boolean) => Promise<void>;
  users: User[];
  currentUser?: User;
  isManager: boolean;
  interventionTypes: InterventionTypeDefinition[];
  createMode: 'STANDARD' | 'QUICK' | 'REPORT';
  sectors?: SectorDefinition[];
}

const StandardTaskForm: React.FC<StandardTaskFormProps> = ({
  onClose, onSave, users, currentUser, isManager, interventionTypes, createMode, sectors = []
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [priority, setPriority] = useState<Priority>(Priority.MEDIUM);
  const [sector, setSector] = useState<string>(''); 
  const [coords, setCoords] = useState<{x: number, y: number} | null>(null);
  const [flyToLocation, setFlyToLocation] = useState<{lat: number, lng: number} | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  
  const [mobileStep, setMobileStep] = useState(1);
  const TOTAL_STEPS = 3;

  const [selectedTypeId, setSelectedTypeId] = useState<string>('');
  const [assignedOperatorIds, setAssignedOperatorIds] = useState<string[]>([]);
  
  const [notifyPolice, setNotifyPolice] = useState(false);
  const [isRoadClosed, setIsRoadClosed] = useState(false); // NEW
  
  const [showAssignmentError, setShowAssignmentError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const requiresAssignment = isManager && createMode === 'STANDARD';

  useEffect(() => {
     if (createMode === 'QUICK') {
        // No default
     } else if (createMode === 'REPORT') {
        const manager = users.find(u => u.role === Role.MANAGER);
        if (manager) {
           setAssignedOperatorIds([manager.id]);
        }
     }
  }, [createMode, users]);

  // Effect to sync road closure with police notification
  useEffect(() => {
     if (isRoadClosed) {
        setNotifyPolice(true);
     }
  }, [isRoadClosed]);

  const toggleOperator = (userId: string) => {
     if (createMode === 'REPORT') return;
     setShowAssignmentError(false);
     setAssignedOperatorIds(prev => prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]);
  };

  const assignAllOperators = () => {
     if (createMode === 'REPORT') return;
     setShowAssignmentError(false);
     const allOpIds = users.filter(u => u.role === Role.OPERATOR).map(u => u.id);
     if (assignedOperatorIds.length === allOpIds.length) {
        setAssignedOperatorIds([]);
     } else {
        setAssignedOperatorIds(allOpIds);
     }
  };

  const handleAiData = (data: Partial<Task> & { typeId?: string }) => {
      if (data.title) setTitle(data.title);
      if (data.description) setDescription(data.description);
      if (data.priority) setPriority(data.priority as Priority);
      if (data.sector) setSector(data.sector); 
      if (data.typeId) setSelectedTypeId(data.typeId);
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
           alert("Indirizzo non trovato a Follonica. Verifica il nome della via.");
        }
     } catch (err) {
        console.error("Geocoding error", err);
        alert("Errore di connessione durante la ricerca.");
     } finally {
        setIsSearching(false);
     }
  };

  const handleSave = async () => {
    let effectiveTitle = title.trim();
    if (!effectiveTitle) {
        if (createMode === 'QUICK') effectiveTitle = 'Intervento Rapido';
        else if (createMode === 'REPORT') effectiveTitle = 'Nuova Segnalazione';
    }

    if (!effectiveTitle) {
       setSaveError('Scrivi un titolo per l\'intervento');
       if (mobileStep !== 1) setMobileStep(1);
       return;
    }

    if (!coords) {
       setSaveError('Fissa la posizione sulla mappa (Step 3)');
       if (mobileStep !== 3) setMobileStep(3);
       return;
    }

    // OBBLIGATORIO: Settore + Tipo
    if (!sector) {
       setSaveError('Seleziona un settore di intervento');
       if (mobileStep !== 2) setMobileStep(2);
       return;
    }

    if (!selectedTypeId) {
       setSaveError('Seleziona una tipologia di intervento');
       if (mobileStep !== 2) setMobileStep(2);
       return;
    }
    
    if (requiresAssignment && assignedOperatorIds.length === 0) {
       setShowAssignmentError(true);
       if (mobileStep !== 2) setMobileStep(2);
       return;
    }

    const finalLocation = { ...coords, label: address || 'Posizione Selezionata' };

    const activeUser = currentUser || users.find(u => u.isOnline);
    if (!activeUser) {
       setSaveError('Errore: Utente non identificato.');
       return;
    }

    let primaryAssignedTo = undefined;
    let finalAssignedIds: string[] = [];

    if (assignedOperatorIds.length > 0) {
        primaryAssignedTo = assignedOperatorIds[0];
        finalAssignedIds = assignedOperatorIds;
    } else {
        if (createMode === 'REPORT') {
            const manager = users.find(u => u.role === Role.MANAGER);
            if (manager) {
                primaryAssignedTo = manager.id;
                finalAssignedIds = [manager.id];
            }
        } else {
            primaryAssignedTo = activeUser.id;
            finalAssignedIds = [activeUser.id];
        }
    }

    let status = TaskStatus.PENDING;
    if (createMode === 'QUICK') {
        status = TaskStatus.COMPLETED;
    } else if (!isManager && createMode === 'STANDARD') {
        status = TaskStatus.IN_PROGRESS;
    }
    
    // Acquisisci il tipo selezionato
    const typeDef = interventionTypes?.find(t => t.id === selectedTypeId);
    const typeNameForTask = typeDef?.name || 'Standard';

    const newTask: Task = {
      id: generateUUID(),
      title: effectiveTitle,
      description: isRoadClosed ? `[CHIUSURA STRADA RICHIESTA] ${description}` : description,
      location: finalLocation,
      status: status,
      priority,
      sector: sector || 'Strade',
      type: typeNameForTask, // OBBLIGATORIO - mai null
      origin: isManager ? TaskOrigin.CENTRAL : TaskOrigin.AUTONOMOUS,
      assignedTo: primaryAssignedTo, 
      assignedTeamIds: finalAssignedIds, 
      createdAt: new Date(),
      createdBy: activeUser.id, 
      isEmergency: false,
    };

    // Set loading state and clear previous errors
    setIsSaving(true);
    setSaveError('');

    try {
      await onSave(newTask, notifyPolice);
      // Success - modal will close automatically
    } catch (error) {
      setSaveError((error instanceof Error ? error.message : 'Errore durante il salvataggio. Riprova.'));
      setIsSaving(false);
    } finally {
      // Assicurati di non rimanere bloccato
      setTimeout(() => setIsSaving(false), 100);
    }
  };

  const getPlaceholderTitle = () => {
      if (createMode === 'QUICK') return 'Intervento Rapido';
      if (createMode === 'REPORT') return 'Nuova Segnalazione';
      return 'Titolo...';
  };

  const standardTypes = interventionTypes.filter(t => t.category === 'STANDARD');
  const typesBySector = standardTypes.filter(t => t.sector === sector);

  const isStep1Valid = title.trim().length > 0 || createMode !== 'STANDARD';
  const isStep2Valid = !!sector && !!selectedTypeId && (!requiresAssignment || assignedOperatorIds.length > 0);

  const handleNextStep = () => {
     if (mobileStep === 1 && !isStep1Valid) return;
     if (mobileStep === 2 && !isStep2Valid) {
        if (requiresAssignment) setShowAssignmentError(true);
        return;
     }
     setMobileStep(prev => Math.min(prev + 1, TOTAL_STEPS));
  };

  const handlePrevStep = () => {
     setMobileStep(prev => Math.max(prev - 1, 1));
  };

  return (
    <div className={`bg-white w-full h-[100dvh] md:h-[95dvh] md:max-w-[98vw] xl:max-w-[95vw] xl:h-[90dvh] md:rounded-3xl shadow-2xl flex flex-col overflow-hidden ${createMode === 'QUICK' ? 'border-4 border-orange-400' : createMode === 'REPORT' ? 'border-4 border-blue-400' : ''}`}>
      
      {/* Header */}
      <div className={`px-6 py-4 border-b flex justify-between items-center shrink-0 ${createMode === 'QUICK' ? 'bg-orange-50 border-orange-100' : createMode === 'REPORT' ? 'bg-blue-50 border-blue-100' : 'bg-white border-slate-100'}`}>
         <div className="flex items-center gap-3">
            <div className={`w-10 h-10 text-white rounded-xl flex items-center justify-center shadow-lg ${createMode === 'QUICK' ? 'bg-orange-500 shadow-orange-200' : createMode === 'REPORT' ? 'bg-blue-600 shadow-blue-200' : 'bg-blue-600 shadow-blue-200'}`}>
               {createMode === 'QUICK' ? <Zap size={24} fill="currentColor"/> : createMode === 'REPORT' ? <Send size={24}/> : <Plus size={24} strokeWidth={3} />}
            </div>
            <div>
               <h2 className="text-xl xl:text-2xl font-black text-slate-800 tracking-tight leading-none">
                  {createMode === 'QUICK' ? 'Intervento Rapido' : createMode === 'REPORT' ? 'Nuova Segnalazione' : 'Nuovo Intervento'}
               </h2>
               <p className="text-xs xl:text-sm font-medium text-slate-500 mt-0.5">
                  {createMode === 'QUICK' ? 'Chiusura Immediata • Autonomo' : createMode === 'REPORT' ? 'Inoltro alla Centrale' : 'Gestione Ordinaria • Ufficio Tecnico'}
               </p>
            </div>
         </div>
         
         <div className="xl:hidden flex gap-1">
            {[1, 2, 3].map(step => (
               <div key={step} className={`h-1.5 w-6 rounded-full transition-all ${step <= mobileStep ? 'bg-blue-600' : 'bg-slate-200'}`}></div>
            ))}
         </div>

         <button onClick={onClose} className="hidden xl:block p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors">
            <X size={24} />
         </button>
      </div>

      {/* Body */}
      <div className="flex-1 flex flex-col xl:flex-row overflow-hidden bg-slate-50 relative min-h-0">
         
         {/* AI Sidebar */}
         <AIAssistant onAnalysisComplete={handleAiData} interventionTypes={interventionTypes} />

         {/* Desktop Form & Map */}
         <div className="hidden xl:flex flex-1 overflow-hidden">
            <div className="flex-1 p-8 overflow-y-auto custom-scrollbar border-r border-slate-200 bg-white">
                <div className="space-y-6">
                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Oggetto <span className="text-red-500">*</span></label>
                      <input 
                         className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-lg outline-none focus:border-blue-500 text-slate-900 placeholder:text-slate-400" 
                         placeholder={getPlaceholderTitle()}
                         value={title} 
                         onChange={(e) => setTitle(e.target.value)}
                      />
                   </div>
                   
                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Descrizione</label>
                      <textarea 
                         className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 resize-none text-sm min-h-[100px] text-slate-700" 
                         placeholder="Dettagli dell'intervento..." 
                         value={description} 
                         onChange={(e) => setDescription(e.target.value)}
                      />
                   </div>

                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Priorità</label>
                      <div className="grid grid-cols-3 gap-3">
                         {[Priority.LOW, Priority.MEDIUM, Priority.HIGH].map(p => {
                            const config = PRIORITY_CONFIG[p];
                            return (
                               <button key={p} onClick={() => setPriority(p)} className={`py-3 rounded-xl text-xs font-black uppercase border-b-4 transition-all ${priority === p ? `${config.color} ${config.border} ${config.text} translate-y-0` : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'}`}>
                                  {config.label}
                               </button>
                            )
                         })}
                      </div>
                   </div>
                   
                   {/* DYNAMIC SECTOR & TYPE SELECTION */}
                   <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Classificazione</label>
                      <div className="grid grid-cols-2 gap-4">
                         
                         {/* 1. SECTOR SELECTOR (DYNAMIC) */}
                         <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 h-64 overflow-y-auto custom-scrollbar">
                            <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block sticky top-0 bg-slate-50 z-10">Settore</label>
                            <div className="space-y-2">
                               {sectors.map(s => {
                                  const isActive = sector === s.name;
                                  // USE ALL_ICONS
                                  const Icon = ALL_ICONS[s.icon] || Briefcase;
                                  return (
                                     <button 
                                        key={s.id} 
                                        onClick={() => { setSector(s.name); setSelectedTypeId(''); }}
                                        className={`w-full flex items-center gap-3 p-2 rounded-lg border-2 transition-all ${isActive ? `bg-white shadow-md` : 'border-transparent hover:bg-white'}`}
                                        style={{ borderColor: isActive ? s.color : 'transparent' }}
                                     >
                                        <div className={`p-1.5 rounded-md text-white shadow-sm`} style={{backgroundColor: s.color}}>
                                           <Icon size={16}/>
                                        </div>
                                        <span className={`text-xs font-bold ${isActive ? 'text-slate-800' : 'text-slate-500'}`}>{s.name}</span>
                                     </button>
                                  )
                               })}
                            </div>
                         </div>

                         {/* 2. TYPE SELECTOR (Filtered + Custom Colors) */}
                         <div className="border border-slate-200 rounded-xl p-3 bg-white h-64 overflow-y-auto custom-scrollbar">
                            <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block sticky top-0 bg-white z-10">
                               {sector ? `Tipologie (${sector})` : 'Seleziona un settore...'}
                            </label>
                            {sector ? (
                               <div className="grid grid-cols-2 gap-2">
                                  {typesBySector.length > 0 ? typesBySector.map(t => {
                                     // USE ALL_ICONS
                                     const IconComp = ALL_ICONS[t.icon] || Tag;
                                     const isSelected = selectedTypeId === t.id;
                                     return (
                                        <button 
                                           key={t.id} 
                                           onClick={() => { setSelectedTypeId(t.id); if(!title) setTitle(t.name); }} 
                                           className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 h-20 justify-center transition-all ${isSelected ? 'shadow-md' : 'bg-white hover:bg-slate-50'}`}
                                           // DYNAMIC STYLE FOR TYPE
                                           style={{ 
                                              borderColor: isSelected ? t.color : `${t.color}40`,
                                              borderWidth: isSelected ? '2px' : '1px',
                                              backgroundColor: isSelected ? `${t.color}10` : 'white' // 10% opacity hex
                                           }}
                                        >
                                           <IconComp size={18} style={{ color: t.color }} />
                                           <span className="text-[9px] font-bold uppercase text-center leading-tight" style={{ color: isSelected ? t.color : '#64748b' }}>
                                              {t.name}
                                           </span>
                                        </button>
                                     )
                                  }) : (
                                     <div className="col-span-2 flex flex-col items-center justify-center p-6 text-center text-slate-400 italic gap-2">
                                        <Tag size={24} className="opacity-30"/>
                                        <p className="text-xs">Nessuna tipologia specifica per questo settore.</p>
                                     </div>
                                  )}
                               </div>
                            ) : (
                               <div className="flex flex-col items-center justify-center h-full text-slate-300 gap-2">
                                  <AlertTriangle size={32}/>
                                  <p className="text-xs">Scegli un settore a sinistra</p>
                               </div>
                            )}
                         </div>
                      </div>
                   </div>

                   {/* Assignment */}
                   {createMode === 'STANDARD' && (
                   <div className={`p-4 rounded-xl border-2 ${showAssignmentError ? 'bg-red-50 border-red-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex justify-between items-center mb-3">
                         <label className="text-xs font-bold uppercase flex items-center gap-2">
                            <Users size={16}/> Squadra <span className="text-red-500">*</span>
                         </label>
                         <button onClick={assignAllOperators} className="text-[10px] font-bold text-blue-600 underline">Seleziona Tutti</button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar">
                         {users.filter(u => u.role === Role.OPERATOR).map(u => (
                            <button key={u.id} onClick={() => toggleOperator(u.id)} className={`flex items-center gap-2 p-2 rounded-lg border text-left ${assignedOperatorIds.includes(u.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'}`}>
                               <img src={u.avatar} className="w-6 h-6 rounded-md"/>
                               <span className="text-xs font-bold truncate">{u.name}</span>
                            </button>
                         ))}
                      </div>
                   </div>
                   )}
                </div>
            </div>
            <div className="flex-1 bg-slate-100 flex flex-col relative border-l border-slate-200">
                <div className="p-4 bg-white border-b border-slate-200 z-10 shrink-0">
                   <div className="relative flex gap-2">
                      <div className="relative flex-1">
                         <input 
                            value={address} 
                            onChange={(e) => setAddress(e.target.value)} 
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()} 
                            placeholder="Cerca Via e Civico..." 
                            className="w-full pl-10 pr-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold outline-none focus:border-blue-500 shadow-sm text-slate-900 placeholder:text-slate-400"
                         />
                         <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                      </div>
                      <button onClick={handleSearch} disabled={isSearching || !address.trim()} className="bg-blue-600 text-white px-4 rounded-xl font-bold min-w-[70px] disabled:bg-slate-300 disabled:cursor-not-allowed">{isSearching ? '...' : 'CERCA'}</button>
                   </div>
                </div>
                <div className="w-full h-full">
                   <MapBoard tasks={[]} onTaskClick={()=>{}} isEmergencyMode={false} enableClickToPick={true} selectedLocation={coords} onLocationSelect={(c) => { setCoords({x:c.x, y:c.y}); if(!address) setAddress("Posizione Mappa"); }} flyToPoint={flyToLocation}/>
                </div>
            </div>
         </div>

         {/* Mobile View */}
         <div className="xl:hidden flex-1 flex flex-col relative w-full h-full overflow-hidden bg-slate-50">
            {/* Step 1 */}
            <div className={`flex-1 overflow-y-auto p-5 space-y-6 ${mobileStep === 1 ? 'block' : 'hidden'}`}>
                <div className="space-y-4">
                   <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">1. Cosa e Dove</label>
                   <input 
                      className="w-full p-4 bg-white border-2 border-slate-200 rounded-2xl font-bold text-lg text-slate-900 outline-none focus:border-blue-500 transition-all shadow-sm placeholder:text-slate-400" 
                      placeholder={getPlaceholderTitle()}
                      value={title} 
                      onChange={(e) => setTitle(e.target.value)} 
                      autoFocus
                   />
                   <textarea 
                      className="w-full h-32 p-4 bg-white border-2 border-slate-200 rounded-2xl outline-none focus:border-blue-500 resize-none text-sm font-medium shadow-sm text-slate-900 placeholder:text-slate-400" 
                      placeholder="Descrizione dettagliata..." 
                      value={description} 
                      onChange={(e) => setDescription(e.target.value)}
                   />
                </div>
                <AIAssistant variant="mobile" onAnalysisComplete={handleAiData} interventionTypes={interventionTypes} />
                <div className="space-y-3">
                   <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">Priorità</label>
                   <div className="grid grid-cols-3 gap-3">
                      {[Priority.LOW, Priority.MEDIUM, Priority.HIGH].map(p => {
                         const config = PRIORITY_CONFIG[p];
                         return (
                            <button key={p} onClick={() => setPriority(p)} className={`py-4 rounded-2xl flex flex-col items-center gap-2 border-b-4 transition-all active:scale-95 ${priority === p ? `${config.color} ${config.border} ${config.text} shadow-lg` : 'bg-white border-slate-200 text-slate-400 shadow-sm'}`}>
                               <config.icon size={24}/>
                               <span className="text-[10px] font-black uppercase">{config.label}</span>
                            </button>
                         )
                      })}
                   </div>
                </div>

                {/* NEW: MOBILE TRAFFIC/POLICE TOGGLE */}
                <div className="space-y-3 pt-2">
                   <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">Viabilità & Sicurezza</label>
                   <button 
                      onClick={() => setIsRoadClosed(!isRoadClosed)}
                      className={`w-full p-4 rounded-2xl border-2 flex items-center gap-4 transition-all active:scale-95 ${
                         isRoadClosed 
                         ? 'bg-red-50 border-red-500 shadow-lg shadow-red-100' 
                         : 'bg-white border-slate-200 shadow-sm'
                      }`}
                   >
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${isRoadClosed ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-100 text-slate-400'}`}>
                         {isRoadClosed ? <Siren size={24} /> : <Ban size={24} />}
                      </div>
                      <div className="text-left flex-1">
                         <h4 className={`font-bold text-sm ${isRoadClosed ? 'text-red-700' : 'text-slate-700'}`}>
                            {isRoadClosed ? 'CHIUSURA STRADA ATTIVA' : 'Richiesta Chiusura / PL'}
                         </h4>
                         <p className={`text-xs ${isRoadClosed ? 'text-red-600' : 'text-slate-400'}`}>
                            {isRoadClosed ? 'Notifica automatica alla Polizia Locale.' : 'Tocca per segnalare necessità viabilità.'}
                         </p>
                      </div>
                      {isRoadClosed && <div className="w-4 h-4 bg-red-600 rounded-full animate-ping"></div>}
                   </button>
                </div>
            </div>
            
            {/* Step 2: Dynamic Sectors */}
            <div className={`flex-1 overflow-hidden flex flex-col ${mobileStep === 2 ? 'block' : 'hidden'}`}>
                {/* Simplified Mobile Sector Selection */}
                {!sector ? (
                   <div className="flex-1 overflow-y-auto p-5">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-wider block mb-4">2. Seleziona Settore</label>
                      <div className="grid grid-cols-2 gap-3">
                         {sectors.map(s => {
                            const Icon = ALL_ICONS[s.icon] || Briefcase;
                            return (
                               <button 
                                  key={s.id} 
                                  onClick={() => setSector(s.name)}
                                  className="p-4 rounded-2xl bg-white border-2 border-slate-100 flex flex-col items-center justify-center gap-3 shadow-sm active:scale-95 transition-all hover:border-blue-200 h-32"
                               >
                                  <div className="p-3 rounded-full text-white shadow-md" style={{ backgroundColor: s.color }}>
                                     <Icon size={24} />
                                  </div>
                                  <span className="text-xs font-bold text-slate-700 uppercase text-center leading-tight">{s.name}</span>
                               </button>
                            )
                         })}
                      </div>
                   </div>
                ) : (
                   <div className="flex-1 flex flex-col overflow-hidden">
                      <div className="p-4 border-b border-slate-100 flex items-center gap-2 shrink-0 bg-slate-50">
                         <button onClick={() => { setSector(''); setSelectedTypeId(''); }} className="p-2 bg-white rounded-xl border border-slate-200 shadow-sm">
                            <ArrowLeft size={18} className="text-slate-600"/>
                         </button>
                         <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Settore Selezionato</span>
                            <span className="text-sm font-black text-slate-800 uppercase flex items-center gap-2">{sector}</span>
                         </div>
                      </div>
                      <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
                         <label className="text-xs font-black text-slate-400 uppercase tracking-wider block mb-4">Scegli Tipologia</label>
                         <div className="grid grid-cols-2 gap-3">
                            {typesBySector.map(t => {
                               const IconComp = ALL_ICONS[t.icon] || Tag;
                               const isSelected = selectedTypeId === t.id;
                               return (
                                  <button 
                                     key={t.id} 
                                     onClick={() => { setSelectedTypeId(t.id); if(!title) setTitle(t.name); }} 
                                     className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-2 h-28 justify-center transition-all active:scale-95 ${isSelected ? 'shadow-md' : 'bg-white shadow-sm'}`}
                                     style={{ 
                                        borderColor: isSelected ? t.color : `${t.color}40`,
                                        backgroundColor: isSelected ? `${t.color}10` : 'white' 
                                     }}
                                  >
                                     <IconComp size={28} style={{ color: t.color }} />
                                     <span className="text-[10px] font-bold uppercase text-center leading-tight" style={{ color: isSelected ? t.color : '#64748b' }}>{t.name}</span>
                                  </button>
                               )
                            })}
                         </div>
                         {requiresAssignment && (
                            <div className={`mt-6 p-4 rounded-2xl border-2 ${showAssignmentError ? 'bg-red-50 border-red-300' : 'bg-white border-slate-200'}`}>
                               <div className="flex items-center justify-between mb-3">
                                  <label className="text-xs font-black uppercase flex items-center gap-2 text-slate-700">
                                     <Users size={16}/> Assegna Operatore <span className="text-red-500">*</span>
                                  </label>
                                  <button onClick={assignAllOperators} className="text-[10px] font-bold text-blue-600 underline">Tutti</button>
                               </div>
                               <div className="grid grid-cols-2 gap-2">
                                  {users.filter(u => u.role === Role.OPERATOR).map(u => (
                                     <button
                                        key={u.id}
                                        onClick={() => toggleOperator(u.id)}
                                        className={`flex items-center gap-2 p-2 rounded-xl border text-left active:scale-95 transition-all ${assignedOperatorIds.includes(u.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'}`}
                                     >
                                        <img src={u.avatar} className="w-6 h-6 rounded-md" />
                                        <span className="text-[11px] font-bold truncate">{u.name}</span>
                                     </button>
                                  ))}
                               </div>
                               {showAssignmentError && assignedOperatorIds.length === 0 && (
                                  <div className="mt-3 text-[11px] font-bold text-red-600 flex items-center gap-2">
                                     <AlertTriangle size={14}/> Seleziona almeno un operatore
                                  </div>
                               )}
                            </div>
                         )}
                      </div>
                   </div>
                )}
            </div>

            {/* Step 3 */}
            <div className={`flex-1 flex flex-col h-full overflow-hidden ${mobileStep === 3 ? 'flex' : 'hidden'}`}>
                <div className="p-4 bg-white z-10 shadow-sm shrink-0">
                   <div className="relative flex gap-2">
                      <input 
                         value={address} 
                         onChange={(e) => setAddress(e.target.value)} 
                         onKeyDown={(e) => e.key === 'Enter' && handleSearch()} 
                         placeholder="Cerca Via e Civico..." 
                         className="flex-1 pl-10 pr-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold outline-none focus:border-blue-500 text-slate-900 placeholder:text-slate-400"
                      />
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                      <button onClick={handleSearch} disabled={isSearching} className="bg-blue-600 text-white px-4 rounded-xl font-bold text-sm">{isSearching ? '...' : 'CERCA'}</button>
                   </div>
                </div>
                <div className="flex-1 relative border-t border-slate-200">
                   {mobileStep === 3 && (
                      <MapBoard tasks={[]} onTaskClick={()=>{}} isEmergencyMode={false} enableClickToPick={true} selectedLocation={coords} onLocationSelect={(c) => { setCoords({x:c.x, y:c.y}); if(!address) setAddress("Posizione Mappa"); }} flyToPoint={flyToLocation}/>
                   )}
                   {!coords && <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/90 px-4 py-2 rounded-full text-xs font-bold shadow-lg text-slate-600 border border-slate-200 z-[1000] pointer-events-none animate-bounce">Tocca la mappa per fissare il punto</div>}
                </div>
            </div>
         </div>
      </div>

      {/* Desktop Footer */}
      <div className="hidden xl:flex p-5 bg-white border-t border-slate-100 justify-end gap-4 shrink-0 items-center z-20 shadow-[0_-5px_20px_rgba(0,0,0,0.02)]">
         <div className="mr-auto hidden sm:flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer mr-4" title="Attiva protocollo chiusura strada con notifica polizia">
               <input type="checkbox" checked={isRoadClosed} onChange={e => setIsRoadClosed(e.target.checked)} className="w-4 h-4 rounded text-red-600 focus:ring-red-500"/>
               <span className={`text-xs font-black select-none ${isRoadClosed ? 'text-red-600' : 'text-slate-600'}`}>RICHIESTA CHIUSURA STRADA</span>
               {isRoadClosed && <Ban size={14} className="text-red-600 animate-pulse"/>}
            </label>
            
            <div className="h-4 w-px bg-slate-300 mx-2"></div>

            <label className="flex items-center gap-2 cursor-pointer">
               <input type="checkbox" checked={notifyPolice} onChange={e => setNotifyPolice(e.target.checked)} className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500" disabled={isRoadClosed}/>
               <span className={`text-xs font-bold select-none ${isRoadClosed ? 'text-slate-400' : 'text-slate-600'}`}>Notifica Polizia Locale</span>
            </label>
         </div>
         <button onClick={onClose} className="px-8 py-3.5 rounded-xl font-bold text-slate-500 bg-white border-2 border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-sm transition-all">Annulla</button>
         <button onClick={handleSave} className={`px-10 py-3.5 rounded-xl font-bold text-white shadow-lg flex items-center gap-2 transition-transform active:scale-95 hover:-translate-y-0.5 ${createMode === 'QUICK' ? 'bg-orange-600 hover:bg-orange-700 shadow-orange-500/30' : createMode === 'REPORT' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30'}`}>
            <Send size={18} /> {createMode === 'QUICK' ? 'Salva e Chiudi' : createMode === 'REPORT' ? 'Invia a Centrale' : 'Invia Segnalazione'}
         </button>
      </div>

      {/* Mobile Footer */}
      <div className="xl:hidden p-4 pb-[env(safe-area-inset-bottom)] bg-white border-t border-slate-200 shrink-0 z-30 flex justify-between items-center gap-4 shadow-[0_-5px_20px_rgba(0,0,0,0.05)] relative sticky bottom-0">
         {mobileStep > 1 ? (
            <button onClick={handlePrevStep} className="w-14 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all"><ChevronLeft size={24}/></button>
         ) : (
            <button onClick={onClose} className="w-14 h-12 rounded-2xl bg-slate-100 text-red-500 flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all"><X size={24}/></button>
         )}
         {mobileStep < TOTAL_STEPS ? (
            <button onClick={handleNextStep} disabled={(mobileStep === 1 && !isStep1Valid) || (mobileStep === 2 && !isStep2Valid)} className={`flex-1 h-12 rounded-2xl font-black uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all ${((mobileStep === 1 && !isStep1Valid) || (mobileStep === 2 && !isStep2Valid)) ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none' : createMode === 'QUICK' ? 'bg-orange-600 text-white shadow-orange-200' : createMode === 'REPORT' ? 'bg-blue-600 text-white shadow-blue-200' : 'bg-blue-600 text-white shadow-blue-200'}`}>Avanti <ChevronRight size={20}/></button>
         ) : (
            <button onClick={handleSave} disabled={isSaving} className={`flex-1 h-12 text-white rounded-2xl font-black uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all ${isSaving ? 'bg-slate-400' : createMode === 'QUICK' ? 'bg-orange-600 shadow-orange-200' : createMode === 'REPORT' ? 'bg-blue-600 shadow-blue-200' : 'bg-green-600 shadow-green-200'}`}>{isSaving ? <><Loader2 size={20} className="animate-spin"/> Salvo...</> : <><Send size={20}/> Conferma</>}</button>
         )}
      </div>

      {/* Error Message */}
      {saveError && (
         <div className="fixed bottom-20 xl:bottom-auto left-0 right-0 p-4 bg-red-50 border-t-4 border-red-600 shadow-lg z-50 animate-in slide-in-from-bottom">
            <div className="flex items-center gap-3 max-w-2xl mx-auto">
               <AlertTriangle size={20} className="text-red-600 shrink-0"/>
               <p className="text-red-700 font-bold flex-1 text-sm">{saveError}</p>
               <button onClick={() => setSaveError('')} className="text-red-400 hover:text-red-600"><X size={18}/></button>
            </div>
         </div>
      )}
    </div>
  );
};

export default StandardTaskForm;
