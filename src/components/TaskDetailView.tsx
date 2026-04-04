
import React, { useEffect, useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { Task, User as UserType, TaskStatus, VolunteerTeam, Personnel, TacticalDeployment, EmailSettings, RoadBlock, Message, Role } from '../types';
import MapBoard from './MapBoard';
import PoliceNotificationModal from './modals/PoliceNotificationModal';
import CompleteTaskModal from './modals/CompleteTaskModal';

// Imported Sub-Components
import TaskDetailHeader from './TaskDetailHeader';
import TaskDetailChat from './TaskDetailChat';
import TaskDetailInfo from './TaskDetailInfo';
import TaskDetailTactical from './TaskDetailTactical';
import TaskDetailTacticalModal from './TaskDetailTacticalModal';
import { useApp } from '../context/AppContext';
import { buildUnifiedOperatorRoster } from '../utils/operatorRoster';

interface TaskDetailViewProps {
  task: Task;
  onUpdateTask: (task: Task) => void;
  onBack: () => void;
  users: UserType[];
  currentUser: UserType;
  isEmergencyMode: boolean;
  // Resource pools
  volunteerTeams?: VolunteerTeam[];
  municipalWorkers?: Personnel[];
  policeOfficers?: Personnel[];
  // Email Props
  emailSettings?: EmailSettings;
  // Navigation Actions
  onGoToMapForBlock?: () => void;
  // Data for Map
  roadBlocks?: RoadBlock[];
  // Chat Props
  messages?: Message[];
  onSendMessage?: (text: string, taskId?: string) => void;
  teamTaskOptions?: string[];
}

const TaskDetailView: React.FC<TaskDetailViewProps> = ({ 
   task, onUpdateTask, onBack, users, currentUser, isEmergencyMode,
   volunteerTeams = [], municipalWorkers = [], policeOfficers = [], emailSettings,
   onGoToMapForBlock, roadBlocks = [], messages = [], onSendMessage, teamTaskOptions = []
}) => {
  const { config, data } = useApp();
  const assignee = users.find(u => u.id === task.assignedTo);
  const isManager = currentUser.role === Role.MANAGER;
  const emergencyOperators = useMemo(() => {
    return buildUnifiedOperatorRoster(users, municipalWorkers, {
      userSubtitle: 'Operatore comunale',
      workerSubtitleFallback: 'Operatore comunale'
    });
  }, [users, municipalWorkers]);
  
  // Tactical Deployment State
  const [isAddingDeployment, setIsAddingDeployment] = useState(false);

  // Modals State
  const [showPoliceModal, setShowPoliceModal] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);

  const deployments = task.tacticalDeployments || [];
  const initialActivationTeams = useMemo(() => (task.assignedTeamIds || [])
    .map(id => {
      const asUser = users.find(user => user.id === id);
      if (asUser) return { id, name: asUser.name };

      const asPolice = policeOfficers.find(police => police.id === id);
      if (asPolice) return { id, name: asPolice.name };

      const asWorker = municipalWorkers.find(worker => worker.id === id);
      if (asWorker) return { id, name: asWorker.name };

      const asTeam = volunteerTeams.find(team => team.id === id);
      if (asTeam) return { id, name: asTeam.name };

      return null;
    })
    .filter((item): item is { id: string; name: string } => item !== null), [task.assignedTeamIds, volunteerTeams, municipalWorkers, policeOfficers, users]);

  const getIdsFromDeployments = (list: TacticalDeployment[]) => {
    const ids = list.flatMap(dep => [
      ...(dep.teamAssignments
        ?.map(assignment => assignment.teamId) || []),
      ...(dep.assignedResources.personnelIds || [])
    ]);
    return Array.from(new Set(ids.filter(Boolean)));
  };

  const pickAssignedTo = (ids: string[], currentAssignedTo?: string) => {
    if (currentAssignedTo && ids.includes(currentAssignedTo)) return currentAssignedTo;
    return ids.find(id => users.some(user => user.id === id));
  };

  const sameIdSet = (a: string[] = [], b: string[] = []) => {
    if (a.length !== b.length) return false;
    const sortedA = [...a].sort();
    const sortedB = [...b].sort();
    return sortedA.every((id, idx) => id === sortedB[idx]);
  };

  // --- HANDLERS ---

  const handleManualSave = async () => {
    // Forziamo il salvataggio globale tramite il service
    await data.saveTask(task);
    
    config.addLog(
       currentUser.id,
       'CREATE_TASK', 
       `Salvate modifiche manuali a intervento: ${task.title}`
    );
    return Promise.resolve();
  };

  const handleConfirmDeployment = (coords: {x:number, y:number}, label: string, resourceIds: string[]) => {
     const newDeployment: TacticalDeployment = {
        id: Math.random().toString(36).substr(2, 9),
        label: label,
        location: coords,
        assignedResources: {
           personnelIds: resourceIds
        },
        status: 'ACTIVE'
     };

     const nextDeployments = [...deployments, newDeployment];
     const nextAssignedIds = getIdsFromDeployments(nextDeployments);
     const updatedTask = {
        ...task,
        tacticalDeployments: nextDeployments,
        assignedTeamIds: nextAssignedIds,
        assignedTo: pickAssignedTo(nextAssignedIds, task.assignedTo)
     };

     onUpdateTask(updatedTask);
     setIsAddingDeployment(false);
  };

  const removeDeployment = (depId: string) => {
     const nextDeployments = deployments.filter(d => d.id !== depId);
     const nextAssignedIds = getIdsFromDeployments(nextDeployments);
     const updatedTask = {
        ...task,
        tacticalDeployments: nextDeployments,
        assignedTeamIds: nextAssignedIds,
        assignedTo: pickAssignedTo(nextAssignedIds, task.assignedTo)
     };
     onUpdateTask(updatedTask);
  };

  const updateDeployment = (updatedDeployment: TacticalDeployment) => {
     const nextDeployments = deployments.map(d => d.id === updatedDeployment.id ? updatedDeployment : d);
     const nextAssignedIds = getIdsFromDeployments(nextDeployments);
     const updatedTask = {
        ...task,
        tacticalDeployments: nextDeployments,
        assignedTeamIds: nextAssignedIds,
        assignedTo: pickAssignedTo(nextAssignedIds, task.assignedTo)
     };
     onUpdateTask(updatedTask);
  };

  useEffect(() => {
     if (!isEmergencyMode) return;
     if (task.initialActivationImported) return;
     if (deployments.length > 0) return;
     if (initialActivationTeams.length === 0) return;

     const newDeployment: TacticalDeployment = {
        id: Math.random().toString(36).substr(2, 9),
        label: 'ATTIVAZIONE INIZIALE',
        location: { x: task.location.x, y: task.location.y },
        assignedResources: { personnelIds: [] },
        teamAssignments: initialActivationTeams.map(team => ({
           teamId: team.id,
           teamName: team.name,
           task: 'Da definire'
        })),
        status: 'ACTIVE'
     };

     onUpdateTask({
        ...task,
        tacticalDeployments: [newDeployment],
        assignedTeamIds: getIdsFromDeployments([newDeployment]),
        assignedTo: pickAssignedTo(getIdsFromDeployments([newDeployment]), task.assignedTo),
        initialActivationImported: true
     });
  }, [isEmergencyMode, task, deployments.length, initialActivationTeams, onUpdateTask]);

  useEffect(() => {
     if (!isEmergencyMode) return;
     if (deployments.length === 0) return;
     const tacticalIds = getIdsFromDeployments(deployments);
     const currentIds = task.assignedTeamIds || [];
     if (sameIdSet(tacticalIds, currentIds)) return;

     onUpdateTask({
        ...task,
        assignedTeamIds: tacticalIds,
        assignedTo: pickAssignedTo(tacticalIds, task.assignedTo)
     });
  }, [isEmergencyMode, deployments, task, onUpdateTask]);

  const handlePoliceConfirm = (executionDate: Date, recipient: string) => {
     const updatedTask: Task = {
        ...task,
        policeNotification: {
           sentAt: new Date(),
           declaredExecutionDate: executionDate,
           recipient: recipient,
           operatorId: currentUser.id
        }
     };
     onUpdateTask(updatedTask);
     setShowPoliceModal(false);
  };

  const handleConfirmCompletion = (notes: string, photos: string[]) => {
     const updatedTask: Task = {
        ...task,
        status: TaskStatus.COMPLETED,
        notes: task.notes ? [...task.notes, notes] : [notes],
        photos: photos,
        completedAt: new Date(),
        responsibleUserId: currentUser.id
     };
     onUpdateTask(updatedTask);
     setIsCompleteModalOpen(false);
  };

  return (
    <div className="h-full flex flex-col bg-gray-50 animate-in slide-in-from-bottom-4 duration-300 overflow-y-auto custom-scrollbar relative">
      
      <PoliceNotificationModal 
         isOpen={showPoliceModal}
         onClose={() => setShowPoliceModal(false)}
         task={task}
         currentUser={currentUser}
         onConfirm={handlePoliceConfirm}
         emailSettings={emailSettings}
      />

      <CompleteTaskModal 
         isOpen={isCompleteModalOpen}
         onClose={() => setIsCompleteModalOpen(false)}
         task={task}
         onConfirm={handleConfirmCompletion}
      />

      {isAddingDeployment && (
         <TaskDetailTacticalModal 
            task={task}
            onClose={() => setIsAddingDeployment(false)}
            onConfirm={handleConfirmDeployment}
            isEmergencyMode={isEmergencyMode}
            roadBlocks={roadBlocks}
            volunteerTeams={volunteerTeams}
            municipalWorkers={municipalWorkers}
            policeOfficers={policeOfficers}
         />
      )}

      <TaskDetailHeader 
         task={task} 
         onBack={onBack} 
         onOpenPoliceModal={() => setShowPoliceModal(true)} 
      />

      <div className="p-4 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">
          <div className="lg:col-span-4 order-3 lg:order-1 h-[500px] lg:h-[560px]">
            <TaskDetailChat 
               task={task}
               messages={messages}
               currentUser={currentUser}
               users={users}
               onSendMessage={onSendMessage}
            />
          </div>

          <div className="lg:col-span-4 order-1 lg:order-2 h-[500px] lg:h-[560px]">
             <TaskDetailInfo 
                task={task}
                assignee={assignee}
                currentUser={currentUser}
                isManager={isManager}
                onStatusChange={(status) => onUpdateTask({ ...task, status })}
                onCompleteClick={() => setIsCompleteModalOpen(true)}
                users={users}
                volunteerTeams={volunteerTeams}
                municipalWorkers={municipalWorkers}
                policeOfficers={policeOfficers}
             />
          </div>

          <div className="lg:col-span-4 order-2 lg:order-3 h-[500px] lg:h-[560px]">
             {isEmergencyMode ? (
                <TaskDetailTactical 
                   deployments={deployments}
                   onRemoveDeployment={removeDeployment}
                   onUpdateDeployment={updateDeployment}
                   onAddDeployment={() => setIsAddingDeployment(true)}
                   onGoToMapForBlock={onGoToMapForBlock}
                   onManualSave={handleManualSave} 
                   volunteerTeams={volunteerTeams}
                   municipalWorkers={municipalWorkers}
                   policeOfficers={policeOfficers}
                   operators={emergencyOperators}
                   teamTaskOptions={teamTaskOptions}
                />
             ) : (
                <div className="bg-white rounded-xl shadow-sm border p-6 text-sm text-slate-500 h-full overflow-y-auto">
                   Schieramento tattico disponibile solo in modalità emergenza.
                </div>
             )}
          </div>

          <div className="lg:col-span-12 order-4">
             <div className="bg-white rounded-xl shadow-sm border overflow-hidden relative w-full h-80 min-h-[350px] lg:h-[520px]">
                <div className="absolute top-2 left-2 z-10 bg-white/90 px-2 py-1 rounded text-xs font-bold shadow flex items-center gap-1 border border-slate-200 text-slate-700">
                  <MapPin size={12} className="text-red-500"/> Luogo Intervento + Satelliti
                </div>
                <div className="absolute top-2 right-2 z-10 bg-white/90 px-2 py-1 rounded text-xs font-mono shadow border border-slate-200 text-slate-600">
                  Lat: {task.location.y.toFixed(4)} | Long: {task.location.x.toFixed(4)}
                </div>
                <MapBoard 
                   tasks={[task]} 
                   onTaskClick={() => {}} 
                   isEmergencyMode={isEmergencyMode}
                   roadBlocks={roadBlocks} 
                />
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskDetailView;
