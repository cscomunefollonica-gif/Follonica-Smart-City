
import React from 'react';
import { User, ShieldAlert, CheckCircle, Clock, AlertTriangle, HardHat } from 'lucide-react';
import { Task, User as UserType, TaskStatus, Role, TaskOrigin, VolunteerTeam, Personnel } from '../types';

interface TaskDetailInfoProps {
  task: Task;
  assignee?: UserType;
  currentUser: UserType;
  isManager: boolean;
  onStatusChange: (status: TaskStatus) => void;
  onCompleteClick: () => void;
  users?: UserType[];
  volunteerTeams?: VolunteerTeam[];
  municipalWorkers?: Personnel[];
  policeOfficers?: Personnel[];
}

const StatusBadge = ({ status }: { status: TaskStatus }) => {
  const colors = {
    [TaskStatus.PENDING]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    [TaskStatus.IN_PROGRESS]: 'bg-blue-100 text-blue-800 border-blue-200',
    [TaskStatus.COMPLETED]: 'bg-green-100 text-green-800 border-green-200',
    [TaskStatus.BLOCKED]: 'bg-gray-100 text-gray-800 border-gray-200',
    [TaskStatus.WAITING_FOR_FIRM]: 'bg-purple-100 text-purple-800 border-purple-200',
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${colors[status]}`}>
      {status.replace('_', ' ')}
    </span>
  );
};

const ActivityIcon = ({ status }: { status: TaskStatus }) => {
   if (status === TaskStatus.COMPLETED) return <CheckCircle size={12}/>;
   if (status === TaskStatus.IN_PROGRESS) return <Clock size={12}/>;
   return <AlertTriangle size={12}/>;
}

const TaskDetailInfo: React.FC<TaskDetailInfoProps> = ({
  task, assignee, currentUser, isManager, onStatusChange, onCompleteClick,
  users = [], volunteerTeams = [], municipalWorkers = [], policeOfficers = []
}) => {
  const isReport = task.origin === TaskOrigin.AUTONOMOUS && task.assignedTo === 'u1'; // Simple check
  const isPending = task.status === TaskStatus.PENDING;
  const isWorking = task.status === TaskStatus.IN_PROGRESS;

  const resolveAssignedName = (id: string) => {
    const asUser = users.find(u => u.id === id);
    if (asUser) return asUser.name;
    const asTeam = volunteerTeams.find(t => t.id === id);
    if (asTeam) return asTeam.name;
    const asWorker = municipalWorkers.find(w => w.id === id);
    if (asWorker) return asWorker.name;
    const asPolice = policeOfficers.find(p => p.id === id);
    if (asPolice) return asPolice.name;
    return id;
  };

  const assignedList = (task.assignedTeamIds || []).map(resolveAssignedName);
  const hasTacticalData = (task.tacticalDeployments || []).length > 0;
  const tacticalTeamNames = Array.from(new Set(
    (task.tacticalDeployments || [])
      .flatMap(dep => dep.teamAssignments || [])
      .map(item => item.teamName)
  ));
  const tacticalResourceNames = Array.from(new Set(
    (task.tacticalDeployments || [])
      .flatMap(dep => dep.assignedResources.personnelIds || [])
      .map(resolveAssignedName)
  ));
  const assigneeNames = hasTacticalData
    ? (tacticalTeamNames.length > 0
      ? tacticalTeamNames
      : tacticalResourceNames)
    : (assignedList.length > 0
      ? assignedList
      : (assignee ? [assignee.name] : []));
  const emergencyResources = task.emergencyData
    ? Object.entries(task.emergencyData.resources)
        .filter(([, enabled]) => enabled)
        .map(([key]) => key)
    : [];
  const externalForces = task.emergencyData?.externalForces;
  const externalForceRows = externalForces
    ? [
        { label: 'Medico 112', value: externalForces.medico112 || 0 },
        { label: 'Infermiere 112', value: externalForces.infermiere112 || 0 },
        { label: 'Automedica 112', value: externalForces.automedica112 || 0 },
        { label: 'Operatori sanitari aggiuntivi', value: externalForces.operatoriSanitari || 0 },
        { label: 'Personale CRI', value: externalForces.cri || 0 },
        { label: 'Carabinieri', value: externalForces.carabinieri || 0 },
        { label: 'Polizia di Stato', value: externalForces.poliziaStato || 0 },
      ]
    : [];
  const hasExternalForces = externalForces !== undefined;
  const tacticalAssignments = (task.tacticalDeployments || [])
    .flatMap(dep => dep.teamAssignments || [])
    .filter(item => item.task && item.task !== 'Da definire')
    .map(item => `${item.teamName}: ${item.task}`);
  const unconfirmedTacticalAssignmentsCount = (task.tacticalDeployments || [])
    .flatMap(dep => dep.teamAssignments || [])
    .filter(item => !item.task || item.task === 'Da definire')
    .length;

  return (
    <div className="bg-white rounded-xl shadow-sm border p-6 h-full flex flex-col">
       <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2 shrink-0">Dettagli Operativi</h2>
       
       <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-1">
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Descrizione</label>
            <p className="text-gray-700 mt-1 leading-relaxed bg-gray-50 p-4 rounded-lg border">
              {task.description}
            </p>
          </div>

          {/* Notification Status Box if sent */}
          {task.policeNotification && (
             <div className="bg-blue-50 border border-blue-100 p-3 rounded-xl">
                <h4 className="text-xs font-bold text-blue-800 uppercase mb-2 flex items-center gap-1">
                   <ShieldAlert size={14}/> Notifica Ufficiale PL
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs text-blue-900">
                   <div>
                      <span className="block text-blue-400 font-bold uppercase text-[10px]">Inviato il</span>
                      {new Date(task.policeNotification.sentAt).toLocaleString()}
                   </div>
                   <div>
                      <span className="block text-blue-400 font-bold uppercase text-[10px]">Data Dichiarata</span>
                      {new Date(task.policeNotification.declaredExecutionDate).toLocaleString()}
                   </div>
                   <div className="col-span-2">
                      <span className="block text-blue-400 font-bold uppercase text-[10px]">Destinatario</span>
                      {task.policeNotification.recipient}
                   </div>
                </div>
             </div>
          )}

          <div className="grid grid-cols-2 gap-4">
             <div className="p-3 border rounded-lg">
                <label className="text-xs font-bold text-gray-400 uppercase flex items-center gap-1">
                  <User size={12}/> Assegnato a
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                   {assigneeNames.length > 0 ? assigneeNames.map(name => (
                     <span key={name} className="text-[10px] px-2 py-0.5 rounded border bg-blue-50 text-blue-700 border-blue-200 font-bold">
                        {name}
                     </span>
                   )) : (
                      <span className="text-gray-400 italic text-sm">Non assegnato</span>
                   )}
                </div>
                {unconfirmedTacticalAssignmentsCount > 0 && (
                  <div className="mt-2 text-[10px] font-bold text-amber-700">
                    {unconfirmedTacticalAssignmentsCount} compiti in attesa di definizione
                  </div>
                )}
             </div>
             <div className="p-3 border rounded-lg">
                <label className="text-xs font-bold text-gray-400 uppercase flex items-center gap-1">
                  <ActivityIcon status={task.status}/> Stato Attuale
                </label>
                <div className="mt-2">
                  <StatusBadge status={task.status} />
                </div>
             </div>
          </div>

          <div className="p-3 border rounded-lg bg-slate-50">
             <label className="text-xs font-bold text-gray-400 uppercase">Riepilogo Operativo</label>
             <div className="mt-2 text-xs text-slate-700 space-y-1">
                <div><span className="font-bold">Priorita:</span> {task.priority}</div>
                <div><span className="font-bold">Settore:</span> {task.sector}</div>
                {task.type && <div><span className="font-bold">Tipologia:</span> {task.type}</div>}
                <div><span className="font-bold">Origine:</span> {task.origin}</div>
                <div><span className="font-bold">Posizione:</span> {task.location.label}</div>
                <div><span className="font-bold">Creato il:</span> {new Date(task.createdAt).toLocaleString()}</div>
                <div><span className="font-bold">Coordinate:</span> {task.location.x.toFixed(4)}, {task.location.y.toFixed(4)}</div>
             </div>
          </div>

          {assignedList.length > 0 && (
             <div className="p-3 border rounded-lg">
                <label className="text-xs font-bold text-gray-400 uppercase">Risorse Attivate</label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                   {assignedList.map(name => (
                      <span key={name} className="text-[10px] px-2 py-0.5 rounded border bg-blue-50 text-blue-700 border-blue-200 font-bold">
                         {name}
                      </span>
                   ))}
                </div>
             </div>
          )}

          {task.emergencyData && (
             <div className="p-3 border rounded-lg">
                <label className="text-xs font-bold text-gray-400 uppercase">Dati Emergenza</label>
                <div className="mt-2 text-xs text-slate-700 space-y-1">
                   <div><span className="font-bold">Codice:</span> {task.emergencyData.colorCode}</div>
                   <div><span className="font-bold">Persone coinvolte:</span> {task.emergencyData.peopleInvolved}</div>
                   <div><span className="font-bold">Persone in pericolo:</span> {task.emergencyData.peopleInDanger || 0}</div>
                   <div><span className="font-bold">Viabilita:</span> {task.emergencyData.roadStatus}</div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                   {emergencyResources.length > 0 ? emergencyResources.map(resource => (
                      <span key={resource} className="text-[10px] px-2 py-0.5 rounded border bg-orange-50 text-orange-700 border-orange-200 font-bold">
                         {resource}
                      </span>
                   )) : (
                      <span className="text-[10px] italic text-slate-400">Nessuna attrezzatura selezionata</span>
                   )}
                </div>
                {hasExternalForces && (
                  <div className="mt-3 pt-2 border-t border-slate-200">
                    <div className="text-[10px] font-bold text-slate-500 uppercase mb-1">Forze Esterne Intervenute</div>
                    <div className="grid grid-cols-3 gap-2">
                      {externalForceRows.map(row => (
                        <div key={row.label} className="text-center rounded border bg-slate-100 px-2 py-1">
                          <div className="text-[9px] text-slate-500 font-bold">{row.label}</div>
                          <div className="text-xs font-black text-slate-800">{row.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
             </div>
          )}

          {tacticalAssignments.length > 0 && (
             <div className="p-3 border rounded-lg">
                <label className="text-xs font-bold text-gray-400 uppercase">Compiti Quadro Tattico</label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                   {tacticalAssignments.map(item => (
                      <span key={item} className="text-[10px] px-2 py-0.5 rounded border bg-emerald-50 text-emerald-700 border-emerald-200 font-bold">
                         {item}
                      </span>
                   ))}
                </div>
             </div>
          )}

          {/* OPERATOR ACTION BUTTONS */}
          {!isManager && !isReport && (
             <div className="mt-4 pt-4 border-t border-slate-100">
                 {isPending && (
                    <button 
                       onClick={() => onStatusChange(TaskStatus.IN_PROGRESS)} 
                       className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-black uppercase text-sm shadow-md shadow-indigo-200 flex items-center justify-center gap-2 transition-all active:scale-95 animate-pulse border border-indigo-500"
                    >
                       <HardHat size={18} fill="currentColor" className="text-white/80" /> PRENDI IN CARICO
                    </button>
                 )}
                 {isWorking && (
                    <button 
                       onClick={onCompleteClick} 
                       className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-black uppercase text-sm shadow-md shadow-emerald-200 flex items-center justify-center gap-2 transition-all active:scale-95 border border-emerald-500"
                    >
                       <CheckCircle size={18} /> TERMINA LAVORO
                    </button>
                 )}
             </div>
          )}

       </div>
    </div>
  );
};

export default TaskDetailInfo;
