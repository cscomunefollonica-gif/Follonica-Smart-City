
import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Role, Task, TaskStatus } from './types';

// Context
import { useApp } from './context/AppContext';

// Components
import LoginScreen from './components/LoginScreen';
import { isConfigured } from './supabaseClient';
import Sidebar from './Sidebar';
import CreateTaskModal from './components/CreateTaskModal';
import PoliceNotificationModal from './components/modals/PoliceNotificationModal';
import { MobileNav } from './components/layout/MobileNav';
import MainRouter from './components/MainRouter';
import { canToggleBetweenModes, filterUsersByMode } from './utils/accessScope';

export default function App() {
  // Consume Context
  const { 
    currentUser, login, logout, 
    activeTab, setActiveTab, 
    isEmergencyMode, toggleEmergencyMode,
    isRestoringSession, data, config 
  } = useApp();

  // Local UI State (Modals only)
  const [showCreateModal, setShowCreateModal] = useState(false); 
  const [createTaskMode, setCreateTaskMode] = useState<'STANDARD' | 'QUICK' | 'REPORT'>('STANDARD'); 
  
  // Modals specific state
  const [showPoliceModal, setShowPoliceModal] = useState(false);
  const [policeTask, setPoliceTask] = useState<Task | null>(null);
  
  // Navigation State
  const [triggerBlockDraw, setTriggerBlockDraw] = useState(false);
  const [taskForReturn, setTaskForReturn] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isSidebarHidden, setIsSidebarHidden] = useState(false);

  // --- HANDLERS ---
  
  const handleCreateTaskSave = async (t: Task, notify: boolean) => {
     // Persist via service - non fallisce se il task è in localStorage
     try {
       await data.saveTask(t);
       console.log('[CREATE_TASK] ✅ Task successfully saved:', t.id);
     } catch (error) {
        console.error('⚠️ Error saving task to remote DB, but task persisted locally:', error);
        // NON lanciare errore - il task è in localStorage
     }
     setShowCreateModal(false);
     
     const isManager = currentUser?.role === Role.MANAGER;
     const isAssignedToMe = t.assignedTo === currentUser?.id;
     
     // Auto-select the task if it's relevant to current view
     if (t.status !== TaskStatus.COMPLETED && (isManager || isAssignedToMe)) {
        setSelectedTask(t);
     }
     
     // Police Notification trigger
     if (notify) {
        setPoliceTask(t);
        setShowPoliceModal(true);
     }
     
     // CRITICAL: Log the action in Audit Log (Log Eventi)
     if (currentUser) {
        config.addLog(
          currentUser.id, 
          'CREATE_TASK', 
          `Creato intervento ${t.isEmergency ? 'EMERGENZA' : 'ORDINARIO'}: ${t.title}`
        );
     }
  };

  const handlePoliceConfirm = async (executionDate: Date, recipient: string) => {
     if (!policeTask || !currentUser) return;
     const updatedTask: Task = {
        ...policeTask,
        policeNotification: {
           sentAt: new Date(),
           declaredExecutionDate: executionDate,
           recipient: recipient,
           operatorId: currentUser.id
        }
     };
     try {
       await data.saveTask(updatedTask);
     } catch (error) {
        console.error('Errore aggiornamento task (notifica polizia):', error);
        alert("Aggiornamento intervento non riuscito. Riprova.");
        return;
     }
     setShowPoliceModal(false);
     setPoliceTask(null);
  };

  useEffect(() => {
     if (activeTab === 'availability') {
        setIsSidebarHidden(true);
        return;
     }
     setIsSidebarHidden(false);
  }, [activeTab]);

  // --- RENDER ---
  if (isRestoringSession) {
     return (
        <div className="h-screen w-full flex items-center justify-center bg-slate-900 text-white">
           <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
              <p className="text-sm font-bold animate-pulse">Recupero sessione...</p>
           </div>
        </div>
     );
  }

  if (!currentUser) {
    return <LoginScreen onLogin={login} users={data.users} />;
  }

  const canToggleEmergency = canToggleBetweenModes(currentUser.accessScope);
  const usersForCurrentMode = filterUsersByMode(data.users, isEmergencyMode);
  const containerPadding = isEmergencyMode ? 'p-0 pb-0' : 'overflow-y-auto p-4 pb-24 md:p-8 md:pb-8';

  return (
    <div className={`flex h-screen ${isEmergencyMode ? 'bg-gray-900' : 'bg-transparent'}`}>

      
      
      {!showCreateModal && !isSidebarHidden && (
        <Sidebar 
          currentUser={currentUser}
          activeTab={activeTab}
          setActiveTab={(tab) => { setActiveTab(tab); setSelectedTask(null); }}
          isEmergencyMode={isEmergencyMode}
          onLogout={logout}
          onToggleEmergency={toggleEmergencyMode}
          canToggleEmergency={canToggleEmergency}
        />
      )}

      <main className="flex-1 flex flex-col overflow-hidden relative transition-colors duration-500 print:overflow-visible print:h-auto print:block">
        <div className={`flex-1 h-full ${containerPadding} md:overflow-y-auto print:h-auto print:overflow-visible`}>
          
          <MainRouter 
             selectedTask={selectedTask}
             setSelectedTask={setSelectedTask}
             
             // Navigation Props for Map/Blocks
             taskForReturn={taskForReturn}
             setTaskForReturn={setTaskForReturn}
             triggerBlockDraw={triggerBlockDraw}
             setTriggerBlockDraw={setTriggerBlockDraw}

             // Modal Control
             showCreateModal={showCreateModal}
             setShowCreateModal={setShowCreateModal}
             openCreateModal={(mode) => { setCreateTaskMode(mode); setShowCreateModal(true); }}

             // Availability layout control
             isSidebarHidden={isSidebarHidden}
             setIsSidebarHidden={setIsSidebarHidden}
             canToggleEmergency={canToggleEmergency}
          />

        </div>
      </main>

      {!isEmergencyMode && !showCreateModal && (
         <MobileNav
           activeTab={activeTab}
           setActiveTab={setActiveTab}
           isEmergencyMode={isEmergencyMode}
           onToggleEmergency={toggleEmergencyMode}
           canToggleEmergency={canToggleEmergency}
           isHidden={false}
         />
      )}
      
      {/* RENDER MODAL: Now both modes use handleCreateTaskSave correctly */}
      {showCreateModal && (
          <div className={`fixed inset-0 ${isEmergencyMode ? 'z-[2000]' : 'z-[100]'}`}>
             <CreateTaskModal
                onClose={() => setShowCreateModal(false)}
                onSave={handleCreateTaskSave}
                isEmergencyMode={isEmergencyMode}
                users={usersForCurrentMode}
                currentUser={currentUser}
                isManager={currentUser.role === Role.MANAGER}
                volunteerTeams={config.volunteerTeams}
                municipalWorkers={config.municipalWorkers}
                policeOfficers={config.policeOfficers}
                interventionTypes={config.interventionTypes}
                createMode={isEmergencyMode ? 'STANDARD' : createTaskMode}
                sectors={config.sectors}
             />
          </div>
      )}

      {policeTask && (
         <PoliceNotificationModal 
            isOpen={showPoliceModal}
            onClose={() => { setShowPoliceModal(false); setPoliceTask(null); }}
            task={policeTask}
            currentUser={currentUser}
            onConfirm={handlePoliceConfirm}
            emailSettings={config.emailSettings}
         />
      )}
    </div>
  );
}
