
import React, { useEffect } from 'react';
import { Task, Message, TaskStatus } from '../types';
import { useApp } from '../context/AppContext';
import { filterUsersByMode } from '../utils/accessScope';

// Views
import Dashboard from './Dashboard';
import MapView from './MapView';
import ChatInterface from './ChatInterface';
import EmergencyChatInterface from './EmergencyChatInterface';
import AvailabilityView from './AvailabilityView';
import SettingsView from './settings/SettingsView';
import Archive from './Archive';
import ProfileView from '../ProfileView';
import TaskDetailView from './TaskDetailView';

interface MainRouterProps {
  // Minimal props that are managed by App.tsx locally (modals/navigation state)
  selectedTask: Task | null;
  setSelectedTask: (task: Task | null) => void;
  
  taskForReturn: Task | null;
  setTaskForReturn: (task: Task | null) => void;
  
  triggerBlockDraw: boolean;
  setTriggerBlockDraw: (val: boolean) => void;

  showCreateModal: boolean;
  setShowCreateModal: (val: boolean) => void;
  openCreateModal: (mode: any) => void;

  // Layout control
  isSidebarHidden?: boolean;
  setIsSidebarHidden?: (val: boolean) => void;
  canToggleEmergency?: boolean;
}

const MainRouter: React.FC<MainRouterProps> = ({
  selectedTask, setSelectedTask,
  taskForReturn, setTaskForReturn,
  triggerBlockDraw, setTriggerBlockDraw,
  showCreateModal, setShowCreateModal, openCreateModal
  , isSidebarHidden, setIsSidebarHidden, canToggleEmergency = true
}) => {
  
  // Consume Global State directly
  const { 
     currentUser, 
     activeTab, setActiveTab,
     isEmergencyMode, toggleEmergencyMode,
     trackingFrequency, setTrackingFrequency,
     aiReport, loadingAi, generateReport,
     data, config, theme,
     logout, playSound
  } = useApp();

  if (!currentUser) return null;
  const visibleUsers = filterUsersByMode(data.users, isEmergencyMode);

  // Pulisce i dati di emergenza quando esce dalla modalità emergenza
  useEffect(() => {
     if (!isEmergencyMode) {
        config.clearEmergencyData();
     }
  }, [isEmergencyMode]);

  // Handlers Wrappers
  const handleUpdateTask = (task: Task) => {
     data.saveTask(task).catch((error) => {
        console.error('Errore aggiornamento task:', error);
     });
     if (task.isEmergency) {
        // Manteniamo sempre un backup locale del task emergenza
        // per evitare perdite dati in caso di sync/persistenza remota intermittente.
        config.saveEmergencyIntervention(task);
     }
     
     // Registra nel log quando un intervento di emergenza viene completato
     if (task.isEmergency && task.status === TaskStatus.COMPLETED && currentUser) {
        const details = `Intervento completato: ${task.title} | Priorità: ${task.priority} | Settore: ${task.sector} | Posizione: ${task.location.label} | Creato: ${task.createdAt.toLocaleString()} | Note: ${task.notes?.join(', ') || 'nessuna'}`;
        config.addLog(
           currentUser.id,
           'COMPLETE_TASK',
           details
        );
     }
     
     if (selectedTask && selectedTask.id === task.id) {
        setSelectedTask(task);
     }
  };

  const handleSendMessage = (text: string, taskId?: string) => {
     const channel = taskId ? undefined : (isEmergencyMode ? 'EMERGENCY' : 'STANDARD');
     const messageId =
        globalThis.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

     data.sendMessage(text, currentUser.id, taskId, channel, messageId).catch((error) => {
        console.error('Errore invio messaggio:', error);
     });
     
     // Salva i messaggi di emergenza anche in locale
     if (isEmergencyMode && !taskId) {
        const emergencyMsg: Message = {
           id: messageId,
           senderId: currentUser.id,
           text,
           timestamp: new Date(),
           channel: 'EMERGENCY'
        };
        config.saveEmergencyMessage(emergencyMsg);
     }
  };

  const handleDeleteTask = (taskId: string) => {
     data.deleteTask(taskId).catch((error) => {
        console.error('Errore eliminazione task:', error);
     });
     if (config.emergencyInterventions.find(t => t.id === taskId)) {
        config.deleteEmergencyIntervention(taskId);
     }
  };

  // Detail View Override
  if (selectedTask) {
     return (
        <TaskDetailView 
           task={selectedTask}
           onUpdateTask={handleUpdateTask} 
           onBack={() => { setSelectedTask(null); setTaskForReturn(null); }}
           users={visibleUsers}
           currentUser={currentUser}
           isEmergencyMode={isEmergencyMode}
           volunteerTeams={config.volunteerTeams}
           municipalWorkers={config.municipalWorkers}
           policeOfficers={config.policeOfficers}
           emailSettings={config.emailSettings}
           onGoToMapForBlock={() => {
              setTaskForReturn(selectedTask);
              setSelectedTask(null); 
              setActiveTab('map'); 
              setTriggerBlockDraw(true); 
           }}
           roadBlocks={data.roadBlocks}
           messages={data.messages}
           onSendMessage={handleSendMessage}
           teamTaskOptions={config.emergencyTeamTasks}
        />
     );
  }

  // Main Tabs
  switch (activeTab) {
     case 'dashboard':
        // Merge local emergency interventions with remote tasks when in emergency mode
        const tasksForDashboard = isEmergencyMode 
           ? [
              ...data.tasks,
              ...config.emergencyInterventions.filter(local => 
                 !data.tasks.find(remote => remote.id === local.id)
              )
           ]
           : data.tasks;
           
        return (
           <Dashboard 
              currentUser={currentUser}
              tasks={tasksForDashboard}
              setTasks={(t) => {
                 // Bulk update not directly supported by hook without loop, 
                 // but Dashboard usually updates single tasks or filters.
                 // We rely on data.tasks being the source of truth.
              }}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              users={visibleUsers}
              isEmergencyMode={isEmergencyMode}
              volunteerTeams={config.volunteerTeams} 
              municipalWorkers={config.municipalWorkers}
              policeOfficers={config.policeOfficers}
              aiReport={aiReport}
              generateReport={generateReport}
              loadingAi={loadingAi}
              onTaskSelect={setSelectedTask}
              onTestSound={playSound}
              roadBlocks={data.roadBlocks} 
              setRoadBlocks={data.updateRoadBlocks} 
              showCreateModal={showCreateModal} 
              setShowCreateModal={setShowCreateModal} 
              openCreateModal={openCreateModal}
              onToggleEmergency={canToggleEmergency ? toggleEmergencyMode : undefined}
              emailSettings={config.emailSettings}
              interventionTypes={config.interventionTypes}
              sectors={config.sectors}
           />
        );
     
     case 'map':
        return (
           <MapView 
              tasks={data.tasks}
              isEmergencyMode={isEmergencyMode}
              currentUser={currentUser}
              isManager={currentUser.role === 'MANAGER'}
              onTaskSelect={setSelectedTask}
              roadBlocks={data.roadBlocks}
              setRoadBlocks={data.updateRoadBlocks}
              trackingUsers={trackingFrequency === 'OFF' ? [] : visibleUsers.filter(u => u.isOnline && u.lastLocation)}
              trackingFrequency={trackingFrequency}
              setTrackingFrequency={setTrackingFrequency}
              autoTriggerBlockDraw={triggerBlockDraw}
              onAutoTriggerConsumed={() => setTriggerBlockDraw(false)}
              returnToTask={taskForReturn}
              onReturnToTask={() => { 
                 setTriggerBlockDraw(false); 
                 if (taskForReturn) { setSelectedTask(taskForReturn); setTaskForReturn(null); } 
              }}
           />
        );

     case 'chat':
        // Usa emergencyMessages quando in emergenza, altrimenti usa messaggi ordinari
        const chatMessages = isEmergencyMode 
           ? data.emergencyMessages
           : data.messages.filter(m => 
              !m.taskId && 
              (m.channel === 'STANDARD' || (!m.channel && !isEmergencyMode))
           );

        // Renderizza interfaccia diversa per emergenza
        if (isEmergencyMode) {
           return (
              <EmergencyChatInterface
                 currentUser={currentUser}
                 users={visibleUsers}
                 messages={chatMessages}
                 onSendMessage={(txt) => data.sendEmergencyMessage(txt, currentUser.id)}
              />
           );
        }
        
        return (
           <ChatInterface 
              currentUser={currentUser}
              users={visibleUsers}
              messages={chatMessages}
              onSendMessage={(txt) => handleSendMessage(txt)} 
              isEmergencyMode={isEmergencyMode}
           />
        );

     case 'availability':
        return (
           <AvailabilityView 
              users={visibleUsers}
              municipalWorkers={config.municipalWorkers}
              policeOfficers={config.policeOfficers}
              shifts={config.shifts}
              setShifts={config.setShifts} 
              currentUser={currentUser}
              fixedTeams={config.fixedTeams}
              setFixedTeams={config.setFixedTeams} 
              emailSettings={config.emailSettings}
              isSidebarHidden={isSidebarHidden}
              setIsSidebarHidden={setIsSidebarHidden}
           />
        );

     case 'settings':
        return (
           <SettingsView 
              users={data.users}
              setUsers={data.setUsers} 
              logs={config.logs}
              isEmergencyMode={isEmergencyMode}
              toggleEmergencyMode={toggleEmergencyMode}
              municipalWorkers={config.municipalWorkers}
              setMunicipalWorkers={config.setMunicipalWorkers}
              volunteerTeams={config.volunteerTeams}
              setVolunteerTeams={config.setVolunteerTeams}
              policeOfficers={config.policeOfficers}
              setPoliceOfficers={config.setPoliceOfficers}
              currentTheme={theme.theme}
              onThemeChange={theme.setTheme}
              interventionTypes={config.interventionTypes}
              setInterventionTypes={config.setInterventionTypes}
              emailSettings={config.emailSettings}
              setEmailSettings={config.setEmailSettings}
              canToggleEmergency={canToggleEmergency}
              currentUserRole={currentUser.role}
              sectors={config.sectors}
              setSectors={config.setSectors}
              qualifications={config.qualifications}
              setQualifications={config.setQualifications}
              emergencyTeamTasks={config.emergencyTeamTasks}
              setEmergencyTeamTasks={config.setEmergencyTeamTasks}
              securityPassword={config.securityPassword}
              setSecurityPassword={config.setSecurityPassword}
              fixedTeams={config.fixedTeams}
              setFixedTeams={config.setFixedTeams}
           />
        );

     case 'archive':
        return (
           <Archive 
              tasks={data.tasks} 
              setTasks={(t) => t.forEach(task => data.saveTask(task))} 
              onDeleteTask={data.deleteTask}
              users={data.users}
              volunteerTeams={config.volunteerTeams}
              municipalWorkers={config.municipalWorkers}
              policeOfficers={config.policeOfficers}
              messages={data.messages}
              isEmergencyMode={isEmergencyMode} 
           />
        );

     case 'profile':
        return (
           <ProfileView 
              currentUser={currentUser}
              users={data.users}
              onLogout={logout}
              onUpdateUser={(u) => { 
                 data.setUsers(data.users.map(us => us.id === u.id ? u : us)); 
                 // We don't have setCurrentUser here directly but Context updates via data.users usually
                 // However, we should also update local storage if password changed
              }}
              onNavigate={setActiveTab} 
              tasks={data.tasks}
              municipalWorkers={config.municipalWorkers}
              setMunicipalWorkers={config.setMunicipalWorkers}
              qualifications={config.qualifications}
           />
        );

     default:
        return null;
  }
};

export default MainRouter;
