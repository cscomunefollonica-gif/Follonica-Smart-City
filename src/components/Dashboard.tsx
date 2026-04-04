
import React, { useState } from 'react';
import { Plus, Zap, CheckCircle, Bell, AlertTriangle, Download, Search, X } from 'lucide-react';
import { Task, User, TaskStatus, Role, VolunteerTeam, Personnel, RoadBlock, EmailSettings, InterventionTypeDefinition, SectorDefinition, TaskOrigin } from '../types';
import WarRoomView from './WarRoomView';
import PoliceNotificationModal from './modals/PoliceNotificationModal';
import CompleteTaskModal from './modals/CompleteTaskModal';
import DashboardStats from './DashboardStats';
import DashboardFilters from './DashboardFilters';
import TaskCard from './TaskCard';
import { useTaskFilters } from '../hooks/useTaskFilters';

interface DashboardProps {
  currentUser: User;
  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  onUpdateTask?: (task: Task) => void;
  onDeleteTask?: (taskId: string) => void;
  users: User[];
  isEmergencyMode: boolean;
  volunteerTeams?: VolunteerTeam[]; 
  municipalWorkers?: Personnel[];
  policeOfficers?: Personnel[];
  aiReport: string;
  generateReport: () => void;
  loadingAi: boolean;
  onTaskSelect: (task: Task) => void;
  onTestSound?: () => void;
  roadBlocks: RoadBlock[];
  setRoadBlocks: (blocks: RoadBlock[]) => void;
  showCreateModal: boolean;
  setShowCreateModal: (show: boolean) => void;
  onToggleEmergency?: () => void;
  emailSettings?: EmailSettings;
  interventionTypes?: InterventionTypeDefinition[]; 
  openCreateModal?: (mode: 'STANDARD' | 'QUICK' | 'REPORT') => void;
  sectors?: SectorDefinition[];
}

const Dashboard: React.FC<DashboardProps> = ({ 
  currentUser, tasks, setTasks, onUpdateTask, onDeleteTask, users, isEmergencyMode, volunteerTeams = [], municipalWorkers = [], policeOfficers = [], aiReport, generateReport, loadingAi, onTaskSelect,
  roadBlocks, setRoadBlocks, showCreateModal, setShowCreateModal, onToggleEmergency,
  emailSettings, interventionTypes = [], openCreateModal, sectors = []
}) => {
  
  // Use Custom Hook for Logic
  const {
    searchTerm, setSearchTerm,
    filterStatus, setFilterStatus,
    filterSector, setFilterSector,
    filterType, setFilterType,
    filterPriority, setFilterPriority,
    filterOperator, setFilterOperator,
    filterOrigin, setFilterOrigin,
    showClosed, setShowClosed,
    stats,
    recentActivity,
    visibleTasks,
    clearFilters,
    isFilterActive
  } = useTaskFilters(tasks, currentUser, isEmergencyMode);

  // Archive Modal
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archiveTaskId, setArchiveTaskId] = useState<string | null>(null);
  const [archiveMotivation, setArchiveMotivation] = useState('');

  // Complete Task Modal
  const [taskToComplete, setTaskToComplete] = useState<Task | null>(null);

  // Police Notification
  const [showPoliceModal, setShowPoliceModal] = useState(false);
  const [policeTask, setPoliceTask] = useState<Task | null>(null);
  
  // Notification Center
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  
  const isManager = currentUser.role === Role.MANAGER;

  // --- ACTIONS ---
  const handleOpenPolice = (e: React.MouseEvent, task: Task) => {
     e.stopPropagation();
     setPoliceTask(task);
     setShowPoliceModal(true);
  };

  const handlePoliceConfirm = (executionDate: Date, recipient: string) => {
     if (!policeTask) return;
     const updatedTask: Task = {
        ...policeTask,
        policeNotification: {
           sentAt: new Date(),
           declaredExecutionDate: executionDate,
           recipient: recipient,
           operatorId: currentUser.id
        }
     };
     setShowPoliceModal(false);
     setPoliceTask(null);
     if (onUpdateTask) onUpdateTask(updatedTask);
     else setTasks(tasks.map(t => t.id === policeTask.id ? updatedTask : t));
  };

  const advanceTaskPhase = (e: React.MouseEvent, task: Task) => {
     e.stopPropagation();
     if (!isManager && task.status === TaskStatus.IN_PROGRESS) {
        setTaskToComplete(task);
        return;
     }
     let newStatus = task.status;
     if (task.status === TaskStatus.PENDING) newStatus = TaskStatus.IN_PROGRESS;
     else if (task.status === TaskStatus.IN_PROGRESS) newStatus = TaskStatus.COMPLETED;

     if (newStatus !== task.status) {
        const updatedTask = {
           ...task,
           status: newStatus,
           completedAt: newStatus === TaskStatus.COMPLETED ? new Date() : task.completedAt,
           responsibleUserId: newStatus === TaskStatus.COMPLETED ? currentUser.id : task.responsibleUserId
        };
        if (onUpdateTask) onUpdateTask(updatedTask);
        else setTasks(tasks.map(t => t.id === task.id ? updatedTask : t));
     }
  };

  const confirmTaskCompletion = (notes: string, photos: string[]) => {
     if (!taskToComplete) return;
     const updatedTask: Task = {
        ...taskToComplete,
        status: TaskStatus.COMPLETED,
        notes: taskToComplete.notes ? [...taskToComplete.notes, notes] : [notes],
        photos: photos,
        completedAt: new Date(),
        responsibleUserId: currentUser.id
     };
     setTaskToComplete(null);
     if (onUpdateTask) onUpdateTask(updatedTask);
     else setTasks(tasks.map(t => t.id === taskToComplete.id ? updatedTask : t));
  };

  const handleOpenArchive = (e: React.MouseEvent, task: Task) => {
     e.stopPropagation();
     if (task.status === TaskStatus.COMPLETED) {
        if (window.confirm("L'intervento è concluso. Confermi l'archiviazione?")) {
           const updatedTask = { 
              ...task, 
              isArchived: true,
              completedAt: task.completedAt || new Date(),
              responsibleUserId: task.responsibleUserId || currentUser.id
           };
           if (onUpdateTask) onUpdateTask(updatedTask);
           else setTasks(tasks.map(t => t.id === task.id ? updatedTask : t));
        }
     } else {
        setArchiveTaskId(task.id);
        setArchiveMotivation('');
        setShowArchiveModal(true);
     }
  };

  const confirmForceArchive = () => {
     if (!archiveTaskId) return;
     const task = tasks.find(t => t.id === archiveTaskId);
     if (task) {
        const updatedTask = {
           ...task,
           status: TaskStatus.COMPLETED,
           isArchived: true, 
           notes: task.notes ? [...task.notes, `Chiusura d'ufficio: ${archiveMotivation}`] : [`Chiusura d'ufficio: ${archiveMotivation}`],
           completedAt: new Date(),
           responsibleUserId: currentUser.id
        };
        setShowArchiveModal(false);
        if (onUpdateTask) onUpdateTask(updatedTask);
        else setTasks(tasks.map(t => t.id === archiveTaskId ? updatedTask : t));
        setArchiveTaskId(null);
     }
  };

  // --- WAR ROOM ---
  if (isEmergencyMode) {
     return (
        <WarRoomView 
           tasks={tasks} 
           onTaskSelect={onTaskSelect}
           volunteerTeams={volunteerTeams}
           municipalWorkers={municipalWorkers}
           policeOfficers={policeOfficers}
           users={users}
           currentUser={currentUser}
           aiReport={aiReport}
           generateReport={generateReport}
           loadingAi={loadingAi}
           onNewTaskClick={() => setShowCreateModal(true)}
           roadBlocks={roadBlocks}
           setRoadBlocks={setRoadBlocks}
           onToggleEmergency={onToggleEmergency}
           onDeleteTask={onDeleteTask}
           onUpdateTask={onUpdateTask}
        />
     );
  }

  // --- STANDARD DASHBOARD ---
  return (
    <div className="relative w-full h-full">
       
       {policeTask && (
          <PoliceNotificationModal 
             isOpen={showPoliceModal}
             onClose={() => { setShowPoliceModal(false); setPoliceTask(null); }}
             task={policeTask}
             currentUser={currentUser}
             onConfirm={handlePoliceConfirm}
             emailSettings={emailSettings}
          />
       )}

       {taskToComplete && (
          <CompleteTaskModal 
             isOpen={!!taskToComplete}
             onClose={() => setTaskToComplete(null)}
             task={taskToComplete}
             onConfirm={confirmTaskCompletion}
          />
       )}

       {showArchiveModal && (
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
             <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md animate-in zoom-in-95">
                <div className="flex items-center gap-3 mb-4 text-orange-600">
                   <AlertTriangle size={24} />
                   <h3 className="text-lg font-bold">Chiusura Forzata</h3>
                </div>
                <p className="text-sm text-slate-600 mb-4">
                   Stai per archiviare un intervento ancora in corso. Specifica il motivo della chiusura d'ufficio.
                </p>
                <textarea 
                   className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none mb-4"
                   placeholder="Motivazione..."
                   value={archiveMotivation}
                   onChange={e => setArchiveMotivation(e.target.value)}
                   rows={3}
                />
                <div className="flex justify-end gap-3">
                   <button onClick={() => setShowArchiveModal(false)} className="text-slate-500 font-bold text-sm px-4 py-2 hover:bg-slate-100 rounded-lg">Annulla</button>
                   <button onClick={confirmForceArchive} disabled={!archiveMotivation.trim()} className="bg-orange-600 text-white font-bold text-sm px-6 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50">Archivia</button>
                </div>
             </div>
          </div>
       )}

       <div className="relative z-10 space-y-6 max-w-7xl mx-auto animate-fade-in md:pb-24 pb-40">
      
      {!isManager && (
      <div className="md:hidden space-y-6">
         <div className="pt-4 flex justify-between items-start">
            <div>
               <h1 className="text-2xl font-black text-slate-800 tracking-tight">Ciao, {currentUser.name.split(' ')[0]} 👋</h1>
               <p className="text-sm text-slate-500 font-medium">Gestisci le tue attività.</p>
            </div>
         </div>
         <div className="grid grid-cols-2 gap-4">
            <button onClick={() => openCreateModal && openCreateModal('QUICK')} className="bg-orange-500 text-white p-4 rounded-2xl shadow-lg shadow-orange-500/20 active:scale-95 transition-transform flex flex-col items-center justify-center gap-2 min-h-[100px]">
               <Zap size={28} fill="currentColor" className="text-white/90" />
               <span className="text-sm font-bold leading-tight text-center">Intervento<br/>Rapido</span>
            </button>
            <button onClick={() => openCreateModal && openCreateModal('REPORT')} className="bg-blue-600 text-white p-4 rounded-2xl shadow-lg shadow-blue-500/20 active:scale-95 transition-transform flex flex-col items-center justify-center gap-2 min-h-[100px]">
               <Plus size={32} strokeWidth={3} className="text-white/90" />
               <span className="text-sm font-bold leading-tight text-center">Nuova<br/>Segnalazione</span>
            </button>
         </div>
      </div>
      )}

      {isManager && (
      <div className="md:hidden space-y-4">
         <div className="pt-4 flex justify-between items-start gap-3">
            <div>
               <h1 className="text-2xl font-black text-slate-800 tracking-tight">Dashboard Operativa</h1>
               <p className="text-sm text-slate-500 font-medium">Gestione interventi in tempo reale.</p>
            </div>
            <button onClick={() => openCreateModal && openCreateModal('STANDARD')} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold text-sm shadow-lg shadow-blue-500/20 active:scale-95">Nuovo</button>
         </div>
         <div className="grid grid-cols-2 gap-3">
            <button onClick={() => openCreateModal && openCreateModal('STANDARD')} className="bg-blue-50 text-blue-700 border border-blue-200 p-3 rounded-2xl font-bold text-sm active:scale-95">
               Nuovo Intervento
            </button>
            <button onClick={() => setShowMobileFilters(prev => !prev)} className="bg-white border border-slate-200 p-3 rounded-2xl font-bold text-sm text-slate-700 active:scale-95">
               {showMobileFilters ? 'Nascondi Filtri' : 'Filtri'}
            </button>
         </div>

         <DashboardStats stats={stats} />

         {showMobileFilters && (
            <DashboardFilters 
               filterStatus={filterStatus} setFilterStatus={setFilterStatus}
               filterSector={filterSector} setFilterSector={setFilterSector}
               filterType={filterType} setFilterType={setFilterType}
               filterPriority={filterPriority} setFilterPriority={setFilterPriority}
               filterOperator={filterOperator} setFilterOperator={setFilterOperator}
               filterOrigin={filterOrigin} setFilterOrigin={setFilterOrigin}
               searchTerm={searchTerm} setSearchTerm={setSearchTerm}
               showClosed={showClosed} setShowClosed={setShowClosed}
               users={users} interventionTypes={interventionTypes}
               sectors={sectors}
            />
         )}
      </div>
      )}

      <div className="hidden md:block">
         {/* HEADER TITLE & ACTION BUTTONS */}
         <div className="flex justify-between items-end mb-6">
            <div>
               <h1 className="text-2xl font-black text-slate-900 tracking-tight">Dashboard Operativa</h1>
               <p className="text-sm text-slate-500 font-medium">Gestione interventi in tempo reale - Comune di Follonica</p>
            </div>
            
            <div className="flex gap-2 relative">
               {/* NOTIFICATION CENTER */}
               <div className="relative">
                  <button 
                     onClick={() => setShowNotifications(!showNotifications)}
                     className={`p-2.5 rounded-xl border transition-all relative ${showNotifications ? 'bg-blue-100 border-blue-300 text-blue-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                     title="Attività Recenti"
                  >
                     <Bell size={20} />
                     {recentActivity.length > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-sm animate-in zoom-in">
                           {recentActivity.length}
                        </span>
                     )}
                  </button>
                  
                  {/* DROPDOWN */}
                  {showNotifications && (
                     <div className="absolute right-0 top-14 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 z-[100] overflow-hidden animate-in slide-in-from-top-2 origin-top-right">
                        <div className="p-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Interventi Autonomi (Oggi)</span>
                           <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-600"><X size={14}/></button>
                        </div>
                        <div className="max-h-80 overflow-y-auto custom-scrollbar">
                           {recentActivity.length === 0 ? (
                              <div className="p-6 text-center text-slate-400 text-xs italic">
                                 <CheckCircle size={24} className="mx-auto mb-2 opacity-20"/>
                                 Nessun intervento rapido oggi.
                              </div>
                           ) : (
                              recentActivity.map(task => (
                                 <div 
                                    key={task.id} 
                                    onClick={() => { onTaskSelect(task); setShowNotifications(false); }} 
                                    className="p-3 border-b border-slate-50 hover:bg-blue-50/50 cursor-pointer transition-colors group relative"
                                 >
                                    <div className="flex justify-between items-start mb-1">
                                       <span className="font-bold text-slate-800 text-sm line-clamp-1">{task.title}</span>
                                       <span className="text-[10px] text-slate-400 whitespace-nowrap ml-2">{new Date(task.createdAt).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 line-clamp-2 leading-snug mb-2">{task.description}</p>
                                    <div className="flex items-center gap-2">
                                       <span className="text-[9px] font-bold uppercase bg-cyan-100 text-cyan-700 px-1.5 py-0.5 rounded border border-cyan-200">
                                          Rapido
                                       </span>
                                       <span className="text-[9px] text-slate-400">
                                          da <span className="font-bold text-slate-600">{users.find(u => u.id === task.createdBy)?.name.split(' ')[0] || 'Operatore'}</span>
                                       </span>
                                    </div>
                                    <div className="absolute right-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                       <div className="bg-white p-1 rounded-full shadow-sm border border-slate-100">
                                          <Search size={12} className="text-blue-600"/>
                                       </div>
                                    </div>
                                 </div>
                              ))
                           )}
                        </div>
                     </div>
                  )}
               </div>

               <button className="px-4 py-2 border border-slate-200 rounded-xl text-slate-700 text-sm font-bold bg-white hover:bg-slate-50 flex items-center gap-2 transition-colors">
                  <Download size={18} /> <span className="hidden lg:inline">Esporta Vista</span>
               </button>
               <button onClick={() => openCreateModal && openCreateModal('STANDARD')} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all hover:scale-105 active:scale-95">
                  <Plus size={18} /> Nuovo Intervento
               </button>
            </div>
         </div>

         <DashboardStats stats={stats} />

         <DashboardFilters 
            filterStatus={filterStatus} setFilterStatus={setFilterStatus}
            filterSector={filterSector} setFilterSector={setFilterSector}
            filterType={filterType} setFilterType={setFilterType}
            filterPriority={filterPriority} setFilterPriority={setFilterPriority}
            filterOperator={filterOperator} setFilterOperator={setFilterOperator}
            filterOrigin={filterOrigin} setFilterOrigin={setFilterOrigin}
            searchTerm={searchTerm} setSearchTerm={setSearchTerm}
            showClosed={showClosed} setShowClosed={setShowClosed}
            users={users} interventionTypes={interventionTypes}
            sectors={sectors}
         />
      </div>

      {isFilterActive && (
         <div className="flex items-center justify-between mb-4 bg-blue-50/50 p-3 rounded-xl border border-blue-100 animate-in slide-in-from-top-2 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-slate-700">
               <div className="p-1 bg-blue-100 text-blue-600 rounded-full"><Search size={14} strokeWidth={3}/></div>
               <span className="font-medium">Risultati filtrati: <span className="font-black text-blue-700 text-lg ml-1">{visibleTasks.length}</span></span>
            </div>
            <button onClick={clearFilters} className="text-xs font-bold text-white bg-blue-500 hover:bg-blue-600 px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-sm transition-all">
               <X size={12} strokeWidth={3}/> Azzera Filtri
            </button>
         </div>
      )}

      {visibleTasks.length > 0 ? (
         <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
           {visibleTasks.map(task => (
              <TaskCard 
                 key={task.id} 
                 task={task} 
                 isManager={isManager} 
                 onSelect={onTaskSelect}
                 onAdvancePhase={advanceTaskPhase}
                 onOpenPolice={handleOpenPolice}
                 onOpenArchive={handleOpenArchive}
              />
           ))}
         </div>
      ) : (
         <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="bg-slate-100 p-4 rounded-full mb-4">
               <Search size={32} className="text-slate-400"/>
            </div>
            <h3 className="text-lg font-bold text-slate-700">Nessun risultato</h3>
            <p className="text-sm text-slate-500 mb-6 max-w-xs mx-auto">Non ci sono interventi che corrispondono ai filtri di ricerca selezionati.</p>
            <button 
               onClick={clearFilters} 
               className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200"
            >
               Rimuovi Filtri
            </button>
         </div>
      )}
    </div>
    </div>
  );
};

export default Dashboard;
