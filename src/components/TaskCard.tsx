
import React from 'react';
import { CheckCircle, Bell, Flame, HeartPulse, Stethoscope, CarFront, Trees, Snowflake, Droplet, Cone, Zap, Leaf, Home, Hammer, AlertTriangle, ShieldCheck, Play, HardHat, Mail, Archive as ArchiveIcon } from 'lucide-react';
import { Task, TaskStatus, Priority, TaskOrigin, TaskSector } from '../types';

interface TaskCardProps {
  task: Task;
  isManager: boolean;
  onSelect: (task: Task) => void;
  onAdvancePhase: (e: React.MouseEvent, task: Task) => void;
  onOpenPolice: (e: React.MouseEvent, task: Task) => void;
  onOpenArchive: (e: React.MouseEvent, task: Task) => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ 
  task, isManager, onSelect, onAdvancePhase, onOpenPolice, onOpenArchive 
}) => {
  
  // --- VISUAL HELPERS (Local) ---
  const getTaskVisuals = (t: Task) => {
    // QUICK Check
    const isQuick = t.status === TaskStatus.COMPLETED && t.origin === TaskOrigin.AUTONOMOUS;
    if (isQuick) return { bg: 'bg-cyan-100 text-cyan-600 border-cyan-200', Icon: CheckCircle };

    // REPORT Check (Hardcoded ID check replaced by logic in context if possible, but kept simple here)
    const isReport = t.origin === TaskOrigin.AUTONOMOUS && t.assignedTo === 'u1'; 
    if (isReport) return { bg: 'bg-fuchsia-100 text-fuchsia-600 border-fuchsia-200', Icon: Bell };

    const text = (t.title + " " + t.description).toLowerCase();
    if (text.includes('incendio') || text.includes('fiamme')) return { bg: 'bg-orange-100 text-orange-600 border-orange-200', Icon: Flame };
    if (text.includes('malore') || text.includes('soccorso')) return { bg: 'bg-red-100 text-red-600 border-red-200', Icon: HeartPulse };
    if (text.includes('medico')) return { bg: 'bg-pink-100 text-pink-600 border-pink-200', Icon: Stethoscope };
    if (text.includes('incidente')) return { bg: 'bg-slate-100 text-slate-700 border-slate-200', Icon: CarFront };
    if (text.includes('albero') || text.includes('ramo')) return { bg: 'bg-emerald-100 text-emerald-700 border-emerald-200', Icon: Trees };
    if (text.includes('neve')) return { bg: 'bg-cyan-100 text-cyan-600 border-cyan-200', Icon: Snowflake };
    if (text.includes('tubo') || text.includes('acqua')) return { bg: 'bg-blue-100 text-blue-600 border-blue-200', Icon: Droplet };
    
    switch (t.sector) {
      case TaskSector.ROADS: return { bg: 'bg-orange-50 text-orange-600 border-orange-100', Icon: Cone };
      case TaskSector.LIGHTING: return { bg: 'bg-yellow-50 text-yellow-600 border-yellow-100', Icon: Zap };
      case TaskSector.GREEN: return { bg: 'bg-emerald-50 text-emerald-600 border-emerald-100', Icon: Leaf };
      case TaskSector.BUILDING: return { bg: 'bg-indigo-50 text-indigo-600 border-indigo-100', Icon: Home };
      case TaskSector.WATER: return { bg: 'bg-cyan-50 text-cyan-600 border-cyan-100', Icon: Droplet };
      default: return { bg: 'bg-slate-50 text-slate-600 border-slate-100', Icon: Hammer };
    }
  };

  const getStatusColor = (status: TaskStatus, t: Task) => {
    if (status === TaskStatus.COMPLETED && t.origin === TaskOrigin.AUTONOMOUS) return 'bg-cyan-500';
    if (t.origin === TaskOrigin.AUTONOMOUS && t.assignedTo === 'u1') return 'bg-fuchsia-500';
    if (status === TaskStatus.COMPLETED) return 'bg-emerald-500'; 
    if (status === TaskStatus.IN_PROGRESS) return 'bg-blue-600'; 
    return 'bg-yellow-400'; 
  };

  const getPriorityBadge = (p: Priority) => {
     switch(p) {
        case Priority.CRITICAL: return 'bg-purple-100 text-purple-700 border-purple-200';
        case Priority.HIGH: return 'bg-red-100 text-red-700 border-red-200';
        case Priority.MEDIUM: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
        default: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
     }
  };

  const visual = getTaskVisuals(task); 
  const isPending = task.status === TaskStatus.PENDING;
  const isWorking = task.status === TaskStatus.IN_PROGRESS;
  const isDone = task.status === TaskStatus.COMPLETED;

  const isQuick = task.status === TaskStatus.COMPLETED && task.origin === TaskOrigin.AUTONOMOUS;
  const isReport = task.origin === TaskOrigin.AUTONOMOUS && task.assignedTo === 'u1';

  return (
    <div 
      onClick={() => onSelect(task)}
      className={`group relative bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden flex min-h-[220px] ${isDone ? 'opacity-90' : ''}`}
    >
      <div className={`w-3 shrink-0 ${getStatusColor(task.status, task)}`} />

      <div className="flex-1 p-5 flex flex-col relative z-10">
         <div className="flex justify-between items-start mb-2">
            <div className="space-y-1.5 pt-1">
                <div className={`flex items-center gap-1 px-2 py-0.5 rounded border w-fit ${getPriorityBadge(task.priority)}`}>
                   <AlertTriangle size={10} />
                   <span className="text-[10px] font-black uppercase">{task.priority === Priority.LOW ? 'Bassa' : task.priority === Priority.MEDIUM ? 'Media' : task.priority === Priority.HIGH ? 'Alta' : 'Critica'}</span>
                </div>
                {task.isSecured && <div className="flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200 w-fit"><ShieldCheck size={10} /><span className="text-[10px] font-black uppercase">Sicurezza OK</span></div>}
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-2"><span>{task.sector}</span></div>
            </div>
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm border ${visual.bg}`}><visual.Icon size={28} strokeWidth={2} /></div>
         </div>

         <h3 className="text-lg font-bold text-slate-800 leading-snug mb-1 group-hover:text-blue-600 transition-colors">{task.title}</h3>
         <p className="text-sm text-slate-500 line-clamp-2 mb-4 font-medium">{task.description}</p>

         {/* Stepper */}
         {!isQuick && !isReport && (
         <div className="flex items-center gap-2 w-full mt-4 bg-slate-50 p-2 rounded-lg border border-slate-100">
            <div className={`flex items-center gap-2 ${isPending ? 'opacity-100' : 'opacity-50'}`}>
               <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${isPending ? 'bg-yellow-400 text-black shadow-lg shadow-yellow-200' : 'bg-slate-200'}`}>1</div>
               <span className={`text-[10px] font-bold uppercase ${isPending ? 'text-yellow-700' : 'text-slate-400'}`}>Start</span>
            </div>
            <div className="h-0.5 flex-1 bg-slate-200"><div className={`h-full bg-blue-500 transition-all ${isWorking || isDone ? 'w-full' : 'w-0'}`}></div></div>
            <div className={`flex items-center gap-2 ${isWorking ? 'opacity-100' : 'opacity-50'}`}>
               <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${isWorking ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-200'}`}>2</div>
               <span className={`text-[10px] font-bold uppercase ${isWorking ? 'text-blue-700' : 'text-slate-400'}`}>Work</span>
            </div>
            <div className="h-0.5 flex-1 bg-slate-200"><div className={`h-full bg-emerald-500 transition-all ${isDone ? 'w-full' : 'w-0'}`}></div></div>
            <div className={`flex items-center gap-2 ${isDone ? 'opacity-100' : 'opacity-50'}`}>
               <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${isDone ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200' : 'bg-slate-200'}`}>3</div>
               <span className={`text-[10px] font-bold uppercase ${isDone ? 'text-emerald-700' : 'text-slate-400'}`}>End</span>
            </div>
         </div>
         )}

         {/* Badges */}
         {isQuick && (
            <div className="mt-4 bg-cyan-50 p-2 rounded-lg border border-cyan-100 flex items-center gap-2 text-cyan-800 text-xs font-bold">
               <CheckCircle size={14}/> INTERVENTO RAPIDO
            </div>
         )}
         {isReport && (
            <div className="mt-4 bg-fuchsia-50 p-2 rounded-lg border border-fuchsia-100 flex items-center gap-2 text-fuchsia-800 text-xs font-bold">
               <Bell size={14}/> SEGNALAZIONE CENTRALE
            </div>
         )}

         {/* Action Buttons (Operator) */}
         {!isManager && !isQuick && !isReport && (
            <div className="mt-4">
                {isPending && (
                   <button 
                      onClick={(e) => onAdvancePhase(e, task)} 
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-black uppercase text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all active:scale-95 animate-pulse border border-indigo-500"
                   >
                      <HardHat size={18} fill="currentColor" className="text-white/80" /> PRENDI IN CARICO
                   </button>
                )}
                {isWorking && (
                   <button 
                      onClick={(e) => onAdvancePhase(e, task)} 
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-black uppercase text-sm shadow-md shadow-emerald-200 flex items-center justify-center gap-2 transition-all active:scale-95 border border-emerald-500"
                   >
                      <CheckCircle size={18} /> TERMINA LAVORO
                   </button>
                )}
            </div>
         )}

         <div className="flex-1"></div>

         <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
             <div>
                {/* MANAGER CONTROLS */}
                {isManager && isPending && !isReport && <button onClick={(e) => onAdvancePhase(e, task)} className="flex items-center gap-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors shadow-sm"><Play size={12}/> Avvia</button>}
                {isManager && isWorking && <button onClick={(e) => onAdvancePhase(e, task)} className="flex items-center gap-1 bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors shadow-sm"><CheckCircle size={12}/> Concludi</button>}
                
                {/* STATUS LABELS */}
                {isDone && <span className="flex items-center gap-1 text-green-600 font-bold text-[10px] uppercase"><CheckCircle size={12}/> Completato</span>}
                {isReport && isPending && <span className="flex items-center gap-1 text-fuchsia-600 font-bold text-[10px] uppercase"><Bell size={12}/> In Attesa</span>}
             </div>

             <div className="flex items-center gap-2">
                {!isDone && (
                   <button onClick={(e) => onOpenPolice(e, task)} className={`p-2 rounded-lg font-bold uppercase text-[10px] shadow-sm transition-transform hover:scale-105 border ${task.policeNotification ? 'bg-green-50 text-green-600 border-green-200' : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200'}`} title={task.policeNotification ? "Mail Polizia Inviata" : "Invia Mail Polizia"}>
                      <Mail size={14} />
                   </button>
                )}
                {isManager && (
                   <button 
                      onClick={(e) => onOpenArchive(e, task)}
                      className={`border font-bold uppercase text-[10px] p-2 rounded-lg shadow-sm hover:scale-105 transition-transform ${isDone ? 'bg-green-100 text-green-700 border-green-200 hover:bg-green-200' : 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100'}`}
                      title={isDone ? "Archivia definitivamente" : "Forza chiusura"}
                   >
                      <ArchiveIcon size={14} />
                   </button>
                )}
             </div>
         </div>
      </div>
      <visual.Icon className="absolute -bottom-6 -right-6 w-32 h-32 text-slate-900 opacity-[0.03] transform rotate-[-15deg] pointer-events-none" />
    </div>
  );
};

export default TaskCard;
