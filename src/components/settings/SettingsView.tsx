
import React, { useState, useEffect } from 'react';
import { Shield, Sliders, Map, Info, Calendar, Download } from 'lucide-react';
import { User, VolunteerTeam, Personnel, UserLog, InterventionTypeDefinition, EmailSettings, Role, SectorDefinition, Qualification, FixedMaintenanceTeam } from '../../types';
import { isManagerRole } from '../../utils/role';
import SecurityTab from './SecurityTab';
import GeneralTab from './GeneralTab'; 
import RoadsTab from './RoadsTab';
import InfoTab from './InfoTab';
import AvailabilityScheduleTab from './AvailabilityScheduleTab';
import BackupTab from './BackupTab';

interface SettingsViewProps {
  users: User[];
  setUsers?: (users: User[]) => void;
  logs?: UserLog[];
  isEmergencyMode: boolean;
  toggleEmergencyMode: () => void;
  municipalWorkers: Personnel[];
  setMunicipalWorkers: (workers: Personnel[]) => void;
  volunteerTeams: VolunteerTeam[];
  setVolunteerTeams: (teams: VolunteerTeam[]) => void;
  policeOfficers: Personnel[];
  setPoliceOfficers: (police: Personnel[]) => void;
  currentTheme: 'light' | 'dark' | 'system';
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void;
  interventionTypes?: InterventionTypeDefinition[];
  setInterventionTypes?: (types: InterventionTypeDefinition[]) => void;
  emailSettings?: EmailSettings;
  setEmailSettings?: (settings: EmailSettings) => void;
  currentUserRole?: Role;
  sectors?: SectorDefinition[];
  setSectors?: (sectors: SectorDefinition[]) => void;
  // NEW
  qualifications?: Qualification[];
  setQualifications?: (quals: Qualification[]) => void;
  emergencyTeamTasks?: string[];
  setEmergencyTeamTasks?: (tasks: string[]) => void;
  securityPassword?: string;
  setSecurityPassword?: (pass: string) => void;
  fixedTeams?: FixedMaintenanceTeam[];
  setFixedTeams?: (teams: FixedMaintenanceTeam[]) => void;
  canToggleEmergency?: boolean;
}

const SettingsView: React.FC<SettingsViewProps> = ({ 
   users, setUsers, logs, isEmergencyMode, toggleEmergencyMode, 
   municipalWorkers, setMunicipalWorkers,
   volunteerTeams, setVolunteerTeams,
   policeOfficers, setPoliceOfficers,
   currentTheme, onThemeChange,
   interventionTypes, setInterventionTypes,
   emailSettings, setEmailSettings,
   currentUserRole,
   sectors, setSectors,
   qualifications, setQualifications,
   emergencyTeamTasks, setEmergencyTeamTasks,
   securityPassword, setSecurityPassword,
  fixedTeams = [], setFixedTeams,
  canToggleEmergency = true
}) => {
  const isManager = isManagerRole(currentUserRole);
  const [activeTab, setActiveTab] = useState<'security' | 'personalization' | 'roads' | 'availability' | 'backup' | 'info'>(
     isManager ? 'security' : 'personalization'
  );

  const tabs = [
    ...(isManager ? [{ id: 'security', label: 'Sicurezza & Audit', icon: Shield }] : []),
    { id: 'personalization', label: 'Personalizzazione', icon: Sliders },
    ...(isManager ? [{ id: 'availability', label: 'Reperibilità', icon: Calendar }] : []),
    ...(isManager ? [{ id: 'roads', label: 'Stradario', icon: Map }] : []),
    ...(isManager ? [{ id: 'backup', label: 'Backup', icon: Download }] : []),
    { id: 'info', label: 'Info', icon: Info },
  ];
  const tabIds = tabs.map(tab => tab.id);

  useEffect(() => {
    if (!tabIds.includes(activeTab)) {
      setActiveTab(tabIds[0] as any);
    }
  }, [activeTab, tabIds.join('|')]);

  

  return (
    <div className="h-full flex flex-col gap-6 animate-in fade-in duration-300">
      
      

      <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-100 flex flex-col md:flex-row gap-3 md:gap-2 items-stretch md:items-center justify-between shrink-0">
         <div className="flex items-center gap-4 px-4 pb-2 md:pb-0 border-b md:border-b-0 md:border-r border-slate-100 mr-0 md:mr-2">
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Impostazioni</h2>
         </div>
         
         <div className="flex flex-1 gap-2 flex-wrap md:flex-nowrap md:overflow-x-auto no-scrollbar w-full">
            {tabs.map(tab => (
               <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
                     activeTab === tab.id 
                     ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                     : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
               >
                  <tab.icon size={16} />
                  {tab.label}
               </button>
            ))}
         </div>
      </div>

      <div className="flex-1 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden relative">
         <div className="absolute inset-0 overflow-y-auto p-0">
            {activeTab === 'security' && isManager && (
               <SecurityTab 
                  users={users} 
                  setUsers={setUsers} 
                  logs={logs} 
                  securityPassword={securityPassword}
                  setSecurityPassword={setSecurityPassword}
               />
            )}
            {activeTab === 'personalization' && (
               <GeneralTab 
                  users={users}
                  isEmergencyMode={isEmergencyMode} 
                  toggleEmergencyMode={toggleEmergencyMode} 
                  canToggleEmergency={canToggleEmergency}
                  municipalWorkers={municipalWorkers}
                  setMunicipalWorkers={setMunicipalWorkers}
                  volunteerTeams={volunteerTeams}
                  setVolunteerTeams={setVolunteerTeams}
                  policeOfficers={policeOfficers}
                  setPoliceOfficers={setPoliceOfficers}
                  currentTheme={currentTheme}
                  onThemeChange={onThemeChange}
                  interventionTypes={interventionTypes}
                  setInterventionTypes={setInterventionTypes}
                  emailSettings={emailSettings}
                  setEmailSettings={setEmailSettings}
                  currentUserRole={currentUserRole}
                  sectors={sectors}
                  setSectors={setSectors}
                  qualifications={qualifications}
                  setQualifications={setQualifications}
                  emergencyTeamTasks={emergencyTeamTasks}
                  setEmergencyTeamTasks={setEmergencyTeamTasks}
               />
            )}
            {activeTab === 'availability' && isManager && setFixedTeams && (
               <AvailabilityScheduleTab 
                  fixedTeams={fixedTeams}
                  setFixedTeams={setFixedTeams}
               />
            )}
            {activeTab === 'roads' && isManager && <RoadsTab />}
            {activeTab === 'backup' && isManager && <BackupTab />}
            {activeTab === 'info' && <div className="p-8"><InfoTab /></div>}
         </div>
      </div>

    </div>
  );
};

export default SettingsView;
