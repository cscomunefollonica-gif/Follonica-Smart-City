
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import MapBoard from './MapBoard';
import { Task, User, TaskStatus, Priority, RoadBlock, RoadBlockType, TrackingFrequency } from '../types';
import { Filter, X, Check, Cone, Ban, Footprints, List, Trash2, CarFront, Radio, Battery, Signal, Navigation, User as UserIcon, Zap, Settings, PauseCircle, PlayCircle, Power, ArrowLeft, CheckCircle } from 'lucide-react';

interface MapViewProps {
  tasks: Task[];
  isEmergencyMode: boolean;
  currentUser: User;
  isManager: boolean;
  onTaskSelect: (task: Task) => void;
  // Road Block Props
  roadBlocks: RoadBlock[];
  setRoadBlocks: (blocks: RoadBlock[]) => void;
  // NEW: Tracking
  trackingUsers?: User[];
  trackingFrequency?: TrackingFrequency;
  setTrackingFrequency?: (freq: TrackingFrequency) => void;
  // NEW: Navigation Auto-trigger
  autoTriggerBlockDraw?: boolean;
  onAutoTriggerConsumed?: () => void;
  // NEW: Return to Task Context
  returnToTask?: Task | null;
  onReturnToTask?: () => void;
}

const MapView: React.FC<MapViewProps> = ({ 
   tasks, isEmergencyMode, currentUser, isManager, onTaskSelect, roadBlocks, setRoadBlocks, 
   trackingUsers = [], trackingFrequency, setTrackingFrequency,
   autoTriggerBlockDraw, onAutoTriggerConsumed,
   returnToTask, onReturnToTask
}) => {
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilters, setStatusFilters] = useState<TaskStatus[]>(Object.values(TaskStatus));
  const [priorityFilters, setPriorityFilters] = useState<Priority[]>(Object.values(Priority));
  
  // TRACKING STATE
  const [showTrackingPanel, setShowTrackingPanel] = useState(false);
  const [flyToLocation, setFlyToLocation] = useState<{lat: number, lng: number} | null>(null);

  // ROAD BLOCK STATE
  const [isDrawingBlock, setIsDrawingBlock] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showBlockList, setShowBlockList] = useState(false); 
  
  // CHANGED: Store array of points
  const [drawnPoints, setDrawnPoints] = useState<{x:number, y:number}[]>([]);
  const [tempDrawnPointsBuffer, setTempDrawnPointsBuffer] = useState<{x:number, y:number}[]>([]); // To track live drawing

  const [blockReason, setBlockReason] = useState('');
  const [blockType, setBlockType] = useState<RoadBlockType>(RoadBlockType.TOTAL);

  // Auto Trigger Effect
  useEffect(() => {
     if (autoTriggerBlockDraw) {
        setIsDrawingBlock(true);
        if (onAutoTriggerConsumed) onAutoTriggerConsumed();
     }
  }, [autoTriggerBlockDraw, onAutoTriggerConsumed]);


  const toggleStatus = (status: TaskStatus) => {
    setStatusFilters(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const togglePriority = (priority: Priority) => {
    setPriorityFilters(prev =>
      prev.includes(priority) ? prev.filter(p => p !== priority) : [...prev, priority]
    );
  };

  // STRICT MODE FILTER APPLIED HERE
  const filteredTasks = tasks.filter(t =>
    t.isEmergency === isEmergencyMode && // Ensure tasks match the current mode
    statusFilters.includes(t.status) &&
    priorityFilters.includes(t.priority)
  );

  // --- BLOCK HANDLERS ---
  const handleBlockDrawUpdate = useCallback((points: { x: number, y: number }[]) => {
     setTempDrawnPointsBuffer(points);
  }, []);

  const finishDrawing = () => {
     if (tempDrawnPointsBuffer.length < 2) {
        alert("Inserisci almeno 2 punti per definire il blocco.");
        return;
     }
     setDrawnPoints(tempDrawnPointsBuffer);
     setIsDrawingBlock(false);
     setShowBlockModal(true);
  };

  const cancelDrawing = () => {
     setIsDrawingBlock(false);
     setTempDrawnPointsBuffer([]);
  };

  const saveBlock = () => {
     if (drawnPoints.length < 2 || !blockReason.trim()) return;
     
     const newBlock: RoadBlock = {
        id: Math.random().toString(36).substr(2, 9),
        points: drawnPoints, // Multi-point path
        type: blockType,
        reason: blockReason,
        createdAt: new Date()
     };

     setRoadBlocks([...roadBlocks, newBlock]);
     
     // Reset
     setShowBlockModal(false);
     setDrawnPoints([]);
     setTempDrawnPointsBuffer([]);
     setBlockReason('');
     setBlockType(RoadBlockType.TOTAL);

     // IF RETURN CONTEXT EXISTS, GO BACK
     if (onReturnToTask) {
        onReturnToTask();
     }
  };
  
  const removeBlock = useCallback((id: string) => {
     const updatedBlocks = roadBlocks.filter(b => b.id !== id);
     setRoadBlocks(updatedBlocks);
     if (updatedBlocks.length === 0) setShowBlockList(false); 
  }, [roadBlocks, setRoadBlocks]);

  // --- TRACKING HELPERS ---
  const getOperatorStatus = (userId: string) => {
     // Check if user has active task
     const activeTask = tasks.find(t => t.assignedTo === userId && t.status === TaskStatus.IN_PROGRESS);
     if (activeTask) return { label: 'In Intervento', color: 'text-blue-600', bg: 'bg-blue-100', icon: Zap };
     
     // Mock movement detection (random for demo)
     const isMoving = Math.random() > 0.5;
     if (isMoving) return { label: 'In Movimento', color: 'text-green-600', bg: 'bg-green-100', icon: Navigation };
     
     return { label: 'In Sosta / Pattuglia', color: 'text-slate-500', bg: 'bg-slate-100', icon: Radio };
  };

  const handleLocateOperator = (user: User) => {
     if (user.lastLocation) {
        setFlyToLocation({ lat: user.lastLocation.x, lng: user.lastLocation.y });
     }
  };


  return (
    <div className="h-full flex flex-col relative">
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 z-10">
          <h2 className={`text-2xl font-bold ${isEmergencyMode ? 'text-white' : 'text-gray-800'}`}>Mappa Attività</h2>
          
          <div className="flex w-full md:w-auto items-center justify-between md:justify-end gap-2">
            
            {/* TRACKING TOGGLE - VISIBLE ONLY IN EMERGENCY MODE */}
            {isManager && isEmergencyMode && (
                <button
                    onClick={() => setShowTrackingPanel(!showTrackingPanel)}
                    className={`flex items-center gap-2 px-3 py-2 rounded shadow text-sm font-bold transition-all ${
                        showTrackingPanel ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                >
                    <Radio size={16} className={showTrackingPanel && trackingFrequency !== 'OFF' ? 'animate-pulse' : ''}/> Operatori Live
                    {trackingUsers.length > 0 && <span className="bg-green-500 text-white text-[9px] px-1.5 rounded-full">{trackingUsers.length}</span>}
                </button>
            )}

            {/* ROAD BLOCK BUTTON */}
            <button
               onClick={() => {
                  if (isDrawingBlock) cancelDrawing();
                  else setIsDrawingBlock(true);
               }}
               className={`flex items-center gap-2 px-3 py-2 rounded shadow text-sm font-bold uppercase tracking-wider transition-all ${
                 isDrawingBlock 
                 ? 'bg-red-600 text-white animate-pulse shadow-red-500/50' 
                 : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
               }`}
            >
               <Cone size={16} /> {isDrawingBlock ? 'Annulla' : 'Segnala Blocco'}
            </button>

            {/* BLOCK LIST BUTTON */}
            {roadBlocks.length > 0 && (
                <button
                    onClick={() => setShowBlockList(!showBlockList)}
                    className={`flex items-center gap-2 px-3 py-2 rounded shadow text-sm font-bold transition-all ${showBlockList ? 'bg-slate-800 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}
                >
                    <List size={16} /> Blocchi ({roadBlocks.length})
                </button>
            )}

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 rounded shadow text-sm font-medium transition-colors ${
                showFilters ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Filter size={16} /> Filtri
            </button>
          </div>
      </div>

      {/* RETURN TO TASK BUTTON (CONTEXT AWARE) */}
      {returnToTask && onReturnToTask && !isDrawingBlock && (
         <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[500] animate-in slide-in-from-top-4">
            <button 
               onClick={onReturnToTask}
               className="bg-white border-2 border-slate-800 text-slate-800 px-6 py-3 rounded-full shadow-2xl font-black uppercase text-xs flex items-center gap-2 hover:bg-slate-800 hover:text-white transition-all transform hover:scale-105"
            >
               <ArrowLeft size={16} strokeWidth={3} /> Torna all'Intervento
            </button>
         </div>
      )}

      {/* TRACKING PANEL (New) */}
      {showTrackingPanel && isEmergencyMode && (
         <div className="absolute top-16 left-0 bottom-4 w-72 bg-white/95 backdrop-blur shadow-2xl rounded-2xl border border-slate-200 z-40 flex flex-col overflow-hidden animate-in slide-in-from-left-4">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
               <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
                  <Radio size={16} className={trackingFrequency !== 'OFF' ? "text-indigo-600" : "text-slate-400"}/> Flotta Attiva
               </h3>
               <button onClick={() => setShowTrackingPanel(false)}><X size={16} className="text-slate-400 hover:text-slate-600"/></button>
            </div>
            
            {/* Control Panel GPS */}
            <div className="p-3 border-b border-slate-100 bg-slate-50">
               <label className="text-[10px] font-black uppercase text-slate-400 mb-2 flex items-center gap-2">
                  <Settings size={12}/> Frequenza Aggiornamento
               </label>
               {setTrackingFrequency && (
                  <div className="flex gap-2 mb-2">
                     <select 
                        value={trackingFrequency}
                        onChange={(e) => setTrackingFrequency(e.target.value as TrackingFrequency)}
                        className="flex-1 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-lg p-2 outline-none"
                     >
                        <option value="REALTIME">Continuo (Live)</option>
                        <option value="30S">Ogni 30 Secondi</option>
                        <option value="1M">Ogni Minuto</option>
                        <option value="5M">Ogni 5 Minuti</option>
                        <option value="PAUSED">In Pausa (Stop Refresh)</option>
                        <option value="OFF" className="text-red-600">DISATTIVATO (OFF)</option>
                     </select>
                     
                     <button 
                        onClick={() => {
                           if (trackingFrequency === 'OFF') {
                              setTrackingFrequency('30S'); // Turn ON to default
                           } else if (trackingFrequency === 'PAUSED') {
                              setTrackingFrequency('30S'); // Resume
                           } else {
                              setTrackingFrequency('PAUSED'); // Pause
                           }
                        }}
                        className={`p-2 rounded-lg border transition-colors ${
                           trackingFrequency === 'OFF' 
                           ? 'bg-red-50 text-red-500 border-red-200 hover:bg-red-100'
                           : trackingFrequency === 'PAUSED' 
                              ? 'bg-green-100 text-green-600 border-green-200 hover:bg-green-200' 
                              : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                        }`}
                        title={trackingFrequency === 'PAUSED' ? "Riprendi" : trackingFrequency === 'OFF' ? "Attiva" : "Pausa"}
                     >
                        {trackingFrequency === 'PAUSED' ? <PlayCircle size={16}/> : trackingFrequency === 'OFF' ? <Power size={16}/> : <PauseCircle size={16}/>}
                     </button>
                  </div>
               )}
               <p className="text-[9px] text-slate-400 leading-tight">
                  {trackingFrequency === 'OFF' 
                     ? "Tracciamento disabilitato. Nessun dato sulla mappa."
                     : "Imposta una frequenza minore per ridurre il carico visivo."}
               </p>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-2">
               {trackingUsers.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 text-xs italic">
                     {trackingFrequency === 'OFF' ? 'Sistema di tracciamento spento.' : 'Nessun operatore online.'}
                  </div>
               ) : (
                  trackingUsers.map(u => {
                     const status = getOperatorStatus(u.id);
                     const batteryLevel = Math.floor(Math.random() * (100 - 40) + 40); // Mock
                     const StatusIcon = status.icon;

                     return (
                        <div 
                           key={u.id} 
                           onClick={() => setFlyToLocation({ lat: u.lastLocation?.x || 0, lng: u.lastLocation?.y || 0 })} // Passing x/y as generic coords
                           className="bg-white border border-slate-100 rounded-xl p-3 hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group"
                        >
                           <div className="flex items-center gap-3 mb-2">
                              <div className="relative">
                                 <img src={u.avatar} className="w-10 h-10 rounded-lg object-cover bg-slate-200" alt={u.name}/>
                                 <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                              </div>
                              <div>
                                 <h4 className="font-bold text-slate-800 text-sm leading-tight">{u.name}</h4>
                                 <p className="text-[10px] text-slate-500 font-medium uppercase">{u.role}</p>
                              </div>
                           </div>
                           
                           {/* Status Badge */}
                           <div className={`flex items-center gap-2 px-2 py-1 rounded-lg text-[10px] font-bold uppercase mb-2 w-fit ${status.bg} ${status.color}`}>
                              <StatusIcon size={12}/> {status.label}
                           </div>

                           {/* Telemetry */}
                           <div className="flex items-center gap-4 text-[10px] text-slate-400 border-t border-slate-50 pt-2">
                              <div className="flex items-center gap-1" title="Livello Batteria">
                                 <Battery size={12} className={batteryLevel < 20 ? 'text-red-500' : 'text-green-500'}/> {batteryLevel}%
                              </div>
                              <div className="flex items-center gap-1" title="Segnale GPS">
                                 <Signal size={12} className="text-blue-500"/> Eccellente
                              </div>
                              <div className="flex-1 text-right text-indigo-600 font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                                 LOCALIZZA &rarr;
                              </div>
                           </div>
                        </div>
                     )
                  })
               )}
            </div>
         </div>
      )}

      {/* BLOCK CREATION MODAL */}
      {showBlockModal && (
         <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-sm animate-in zoom-in-95">
               <div className="flex items-center gap-3 mb-4 text-slate-800">
                  <div className="p-2 bg-red-100 text-red-600 rounded-lg"><Ban size={24}/></div>
                  <div>
                     <h3 className="font-bold text-lg">Definisci Blocco</h3>
                     <p className="text-xs text-slate-500">Specifica tipo e motivo della chiusura</p>
                  </div>
               </div>
               
               <div className="space-y-4">
                  <div>
                     <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Tipo Chiusura</label>
                     <div className="grid grid-cols-3 gap-2">
                        <button 
                           onClick={() => setBlockType(RoadBlockType.TOTAL)}
                           className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${blockType === RoadBlockType.TOTAL ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-200 text-slate-400'}`}
                        >
                           <Ban size={20}/>
                           <span className="text-[9px] font-black uppercase">Totale</span>
                        </button>
                        <button 
                           onClick={() => setBlockType(RoadBlockType.ACCIDENT)}
                           className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${blockType === RoadBlockType.ACCIDENT ? 'border-red-600 bg-red-100 text-red-800 ring-2 ring-red-300' : 'border-slate-200 text-slate-400'}`}
                        >
                           <CarFront size={20} className="stroke-2"/>
                           <span className="text-[9px] font-black uppercase">Incidente</span>
                        </button>
                        <button 
                           onClick={() => setBlockType(RoadBlockType.PEDESTRIAN_ALLOWED)}
                           className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${blockType === RoadBlockType.PEDESTRIAN_ALLOWED ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-slate-200 text-slate-400'}`}
                        >
                           <Footprints size={20}/>
                           <span className="text-[9px] font-black uppercase">Pedonale</span>
                        </button>
                     </div>
                  </div>
                  <div>
                     <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Motivazione</label>
                     <input 
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-sm outline-none focus:border-blue-500"
                        placeholder="Es. Scontro tra veicoli"
                        value={blockReason}
                        onChange={e => setBlockReason(e.target.value)}
                        autoFocus
                     />
                  </div>
                  <div className="flex gap-3 pt-2">
                     <button onClick={() => setShowBlockModal(false)} className="flex-1 py-3 text-slate-500 font-bold text-sm">Annulla</button>
                     <button onClick={saveBlock} disabled={!blockReason.trim()} className="flex-1 py-3 bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-black disabled:opacity-50">
                        {onReturnToTask ? 'Salva e Torna' : 'Salva Blocco'}
                     </button>
                  </div>
               </div>
            </div>
         </div>
      )}

      {/* BLOCK LIST PANEL */}
      {showBlockList && roadBlocks.length > 0 && (
        <div className="absolute top-24 md:top-14 right-0 md:right-auto md:left-2 z-30 bg-white rounded-xl shadow-2xl p-4 border border-gray-100 animate-in slide-in-from-top-2 w-80">
            <div className="flex justify-between items-center mb-3 border-b pb-2">
                <h3 className="font-bold text-gray-800 text-sm">Gestione Blocchi ({roadBlocks.length})</h3>
                <button onClick={() => setShowBlockList(false)} className="p-1 hover:bg-slate-100 rounded-full"><X size={16} className="text-slate-400"/></button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
                {roadBlocks.map(block => (
                    <div key={block.id} className="flex items-center justify-between p-2 bg-slate-50 rounded border border-slate-200 hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-3 overflow-hidden">
                            <div className={`p-1.5 rounded-lg shrink-0 ${
                                block.type === RoadBlockType.ACCIDENT ? 'bg-red-600 text-white' : 
                                block.type === RoadBlockType.TOTAL ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'
                            }`}>
                                {block.type === RoadBlockType.ACCIDENT ? <CarFront size={14}/> : 
                                 block.type === RoadBlockType.TOTAL ? <Ban size={14}/> : <Footprints size={14}/>}
                            </div>
                            <div className="min-w-0">
                                <span className="font-bold block text-slate-700 text-xs truncate">{block.reason}</span>
                                <span className="text-[10px] text-slate-400 block">{new Date(block.createdAt).toLocaleTimeString()}</span>
                            </div>
                        </div>
                        <button 
                            onClick={(e) => {
                               e.stopPropagation(); // Ensure click is caught
                               removeBlock(block.id);
                            }} 
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Rimuovi Blocco"
                        >
                            <Trash2 size={14}/>
                        </button>
                    </div>
                ))}
            </div>
        </div>
      )}

      {/* Filter Panel */}
      {showFilters && (
        <div className="absolute top-24 md:top-14 left-0 right-0 md:w-96 md:left-auto md:right-0 z-30 bg-white rounded-xl shadow-2xl p-5 border border-gray-100 animate-in slide-in-from-top-2">
          <div className="flex justify-between items-center mb-4 border-b pb-2">
            <h3 className="font-bold text-gray-800 text-sm">Filtra Visualizzazione</h3>
            <button onClick={() => setShowFilters(false)} className="p-1 hover:bg-gray-100 rounded-full"><X size={16} className="text-gray-500"/></button>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">Stato Lavori</p>
              <div className="flex flex-wrap gap-2">
                {Object.values(TaskStatus).map(status => {
                   const isActive = statusFilters.includes(status);
                   return (
                    <button
                      key={status}
                      onClick={() => toggleStatus(status)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5 ${
                        isActive
                        ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-sm'
                        : 'bg-white border-gray-200 text-gray-400 hover:bg-gray-50'
                      }`}
                    >
                     {isActive && <Check size={12} strokeWidth={3} />}
                     {status}
                    </button>
                   );
                })}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">Priorità</p>
               <div className="flex flex-wrap gap-2">
                {Object.values(Priority).map(p => {
                  const isActive = priorityFilters.includes(p);
                  let activeClass = 'bg-blue-50 border-blue-200 text-blue-700';
                  if (p === Priority.HIGH) activeClass = 'bg-red-50 border-red-200 text-red-700';
                  if (p === Priority.MEDIUM) activeClass = 'bg-yellow-50 border-yellow-200 text-yellow-700';
                  if (p === Priority.LOW) activeClass = 'bg-green-50 border-green-200 text-green-700';

                  return (
                    <button
                      key={p}
                      onClick={() => togglePriority(p)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all flex items-center gap-1.5 ${
                        isActive
                        ? `${activeClass} shadow-sm`
                        : 'bg-white border-gray-200 text-gray-400 hover:bg-gray-50'
                      }`}
                    >
                     {isActive && <Check size={12} strokeWidth={3} />}
                     {p === Priority.HIGH ? 'Alta' : p === Priority.MEDIUM ? 'Media' : 'Bassa'}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="pt-2 flex justify-end">
               <button 
                 onClick={() => { setStatusFilters(Object.values(TaskStatus)); setPriorityFilters(Object.values(Priority)); }}
                 className="text-xs text-blue-600 hover:underline"
               >
                 Ripristina tutti
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Map Container */}
      <div className={`flex-1 bg-white rounded-2xl shadow-lg overflow-hidden relative border border-gray-200 ${isDrawingBlock ? 'ring-4 ring-red-500 ring-opacity-50' : ''}`}>
        
        {isDrawingBlock && (
           <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[450] flex flex-col items-center gap-2 animate-in slide-in-from-top-4">
              <div className="bg-red-600 text-white px-6 py-2 rounded-full shadow-xl font-bold text-xs uppercase tracking-widest border-2 border-white pointer-events-none">
                 Modo Disegno Attivo
              </div>
              <div className="bg-white/90 backdrop-blur text-slate-800 px-4 py-1.5 rounded-lg shadow-sm font-medium text-[10px] text-center max-w-[200px] border border-slate-200">
                 {tempDrawnPointsBuffer.length === 0 ? "Clicca sulla mappa per iniziare." : "Continua a cliccare per aggiungere punti."}
              </div>
              
              {tempDrawnPointsBuffer.length > 1 && (
                 <button 
                    onClick={finishDrawing}
                    className="mt-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl shadow-2xl font-black uppercase text-xs flex items-center gap-2 transition-all transform hover:scale-105 active:scale-95 animate-bounce"
                 >
                    <CheckCircle size={18} strokeWidth={3}/> TERMINA TRACCIATO
                 </button>
              )}
           </div>
        )}

        <MapBoard 
          tasks={filteredTasks} 
          onTaskClick={onTaskSelect}
          isEmergencyMode={isEmergencyMode}
          filterUser={!isManager ? currentUser.id : undefined}
          // Props for Road Blocks
          roadBlocks={roadBlocks}
          interactionMode={isDrawingBlock ? 'draw_block' : 'default'}
          onBlockDraw={handleBlockDrawUpdate} // Updated callback
          onBlockRemove={removeBlock}
          // TRACKING
          trackingUsers={trackingUsers}
          flyToPoint={flyToLocation}
        />
      </div>
    </div>
  );
};

export default MapView;
