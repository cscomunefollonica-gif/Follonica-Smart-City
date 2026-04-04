
import React, { useState } from 'react';
import { Target, X, Save, CheckCircle } from 'lucide-react';
import MapBoard from './MapBoard';
import { Task, Personnel, VolunteerTeam, RoadBlock } from '../types';

interface TaskDetailTacticalModalProps {
  task: Task;
  onClose: () => void;
  onConfirm: (coords: {x:number, y:number}, label: string, resources: string[]) => void;
  isEmergencyMode: boolean;
  roadBlocks?: RoadBlock[];
  volunteerTeams?: VolunteerTeam[];
  municipalWorkers?: Personnel[];
  policeOfficers?: Personnel[];
}

const TaskDetailTacticalModal: React.FC<TaskDetailTacticalModalProps> = ({
  task, onClose, onConfirm, isEmergencyMode, roadBlocks = [],
  volunteerTeams = [], municipalWorkers = [], policeOfficers = []
}) => {
  const [newDepCoords, setNewDepCoords] = useState<{x:number, y:number} | null>(null);
  const [newDepLabel, setNewDepLabel] = useState('');
  const [selectedResources, setSelectedResources] = useState<string[]>([]);

  const toggleResource = (id: string) => {
     setSelectedResources(prev => 
        prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]
     );
  };

  return (
     <div className="fixed inset-0 z-[3000] bg-slate-900/90 backdrop-blur-md flex items-center justify-center p-2 md:p-4">
        <div className="bg-white rounded-3xl w-[95vw] md:w-[85vw] h-[92vh] md:h-[95vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 border-4 border-slate-700">
           
           <div className="p-4 border-b flex justify-between items-center bg-slate-100 shrink-0">
              <div>
                 <h3 className="font-black text-xl text-slate-800 flex items-center gap-2 uppercase tracking-wide">
                    <Target className="text-red-600" /> Nuovo Schieramento
                 </h3>
                 <p className="text-xs text-slate-500 font-bold uppercase">Aggiungi punto operativo e assegna risorse</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500"><X size={24}/></button>
           </div>
           
           <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
              {/* LEFT: MAP */}
              <div className="relative bg-slate-200 flex-1 border-b md:border-b-0 md:border-r border-slate-300 order-2 md:order-1 h-1/2 md:h-full">
                 <div className={`absolute top-4 left-4 right-4 md:right-auto z-[400] px-4 py-3 rounded-lg text-sm font-bold shadow-lg border-2 text-center md:text-left ${newDepCoords ? 'bg-green-100 border-green-500 text-green-700' : 'bg-white border-red-500 text-red-600 animate-pulse'}`}>
                    {newDepCoords ? '✅ Punto Selezionato' : '📍 Tocca la mappa per posizionare'}
                 </div>
                 
                 <MapBoard 
                    tasks={[task]} 
                    onTaskClick={() => {}} 
                    isEmergencyMode={isEmergencyMode}
                    enableClickToPick={true}
                    selectedLocation={newDepCoords}
                    onLocationSelect={(coords) => setNewDepCoords({x: coords.x, y: coords.y})}
                    roadBlocks={roadBlocks}
                 />
              </div>

              {/* RIGHT: FORM */}
              <div className="w-full md:w-[450px] bg-white flex flex-col h-1/2 md:h-full overflow-hidden order-1 md:order-2 shrink-0">
                 <div className="p-4 md:p-6 space-y-4 md:space-y-6 flex-1 overflow-y-auto custom-scrollbar">
                    <div>
                       <label className="block text-xs font-black text-slate-400 uppercase mb-2">1. Identificativo Posizione</label>
                       <input 
                          autoFocus
                          className="w-full p-4 border-2 border-slate-200 rounded-xl font-bold text-lg outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50 transition-all bg-slate-50 focus:bg-white"
                          placeholder="Es. BLOCCO NORD / PRESIDIO"
                          value={newDepLabel}
                          onChange={e => setNewDepLabel(e.target.value)}
                       />
                    </div>

                    <div>
                       <label className="block text-xs font-black text-slate-400 uppercase mb-3">2. Assegna Operatori</label>
                       <div className="space-y-4 pb-4">
                          {/* POLICE */}
                          {policeOfficers.length > 0 && (
                             <div className="border border-indigo-100 rounded-xl overflow-hidden">
                                <div className="text-[10px] font-black bg-indigo-50 text-indigo-700 px-3 py-2 uppercase border-b border-indigo-100 flex justify-between items-center">
                                   <span>Polizia Locale</span>
                                   <span className="bg-indigo-200 text-indigo-800 px-1.5 rounded-md">{policeOfficers.length}</span>
                                </div>
                                <div className="divide-y divide-indigo-50">
                                   {policeOfficers.map(p => (
                                      <div key={p.id} onClick={() => toggleResource(p.id)} className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${selectedResources.includes(p.id) ? 'bg-indigo-100 text-indigo-900' : 'hover:bg-slate-50'}`}>
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${selectedResources.includes(p.id) ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300 bg-white'}`}>
                                            {selectedResources.includes(p.id) && <CheckCircle size={14} className="text-white"/>}
                                         </div>
                                         <div>
                                            <div className="text-xs font-bold">{p.name}</div>
                                            <div className="text-[10px] opacity-70">{p.role}</div>
                                         </div>
                                      </div>
                                   ))}
                                </div>
                             </div>
                          )}

                          {/* VOLUNTEERS */}
                          {volunteerTeams.map(team => (
                             <div key={team.id} className="border border-orange-100 rounded-xl overflow-hidden">
                                <div className="text-[10px] font-black bg-orange-50 text-orange-700 px-3 py-2 uppercase border-b border-orange-100 flex justify-between items-center">
                                   <span>{team.name}</span>
                                   <span className="bg-orange-200 text-orange-800 px-1.5 rounded-md">{team.members.length}</span>
                                </div>
                                <div className="divide-y divide-orange-50">
                                   {team.members.map(m => (
                                      <div key={m.id} onClick={() => toggleResource(m.id)} className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${selectedResources.includes(m.id) ? 'bg-orange-100 text-orange-900' : 'hover:bg-slate-50'}`}>
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${selectedResources.includes(m.id) ? 'bg-orange-600 border-orange-600' : 'border-slate-300 bg-white'}`}>
                                            {selectedResources.includes(m.id) && <CheckCircle size={14} className="text-white"/>}
                                         </div>
                                         <div>
                                            <div className="text-xs font-bold">{m.name}</div>
                                            <div className="text-[10px] opacity-70">{m.role}</div>
                                         </div>
                                      </div>
                                   ))}
                                </div>
                             </div>
                          ))}

                          {/* MUNICIPAL WORKERS */}
                          {municipalWorkers.length > 0 && (
                             <div className="border border-blue-100 rounded-xl overflow-hidden">
                                <div className="text-[10px] font-black bg-blue-50 text-blue-700 px-3 py-2 uppercase border-b border-blue-100 flex justify-between items-center">
                                   <span>Operai Comunali</span>
                                   <span className="bg-blue-200 text-blue-800 px-1.5 rounded-md">{municipalWorkers.length}</span>
                                </div>
                                <div className="divide-y divide-blue-50">
                                   {municipalWorkers.map(w => (
                                      <div key={w.id} onClick={() => toggleResource(w.id)} className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${selectedResources.includes(w.id) ? 'bg-blue-100 text-blue-900' : 'hover:bg-slate-50'}`}>
                                         <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${selectedResources.includes(w.id) ? 'bg-blue-100 text-blue-900' : 'hover:bg-slate-50'}`}>
                                            {selectedResources.includes(w.id) && <CheckCircle size={14} className="text-white"/>}
                                         </div>
                                         <div>
                                            <div className="text-xs font-bold">{w.name}</div>
                                            <div className="text-[10px] opacity-70">{w.role}</div>
                                         </div>
                                      </div>
                                   ))}
                                </div>
                             </div>
                          )}
                       </div>
                    </div>
                 </div>
                 {/* FIXED FOOTER BUTTON */}
                 <div className="p-4 md:p-6 border-t border-slate-200 bg-slate-50 shrink-0 shadow-[0_-5px_15px_rgba(0,0,0,0.05)] z-10">
                    <button 
                       onClick={() => newDepCoords && newDepLabel.trim() && onConfirm(newDepCoords, newDepLabel, selectedResources)}
                       disabled={!newDepCoords || !newDepLabel.trim()}
                       className="w-full py-4 bg-blue-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg flex items-center justify-center gap-2 hover:bg-blue-700 active:scale-95 transition-all text-sm uppercase tracking-wider"
                    >
                       <Save size={18} /> Conferma Schieramento
                    </button>
                 </div>
              </div>
           </div>
        </div>
     </div>
  );
};

export default TaskDetailTacticalModal;
