
import React, { useState } from 'react';
import { Briefcase, Siren } from 'lucide-react';
import { User, VolunteerTeam, Personnel, InterventionTypeDefinition, EmailSettings, Role, SectorDefinition, Qualification } from '../../types';
import { isManagerRole } from '../../utils/role';

// Imported Sub-Components
import SystemSection from './SystemSection';
import EmailSection from './EmailSection';
import StandardRegistry from './StandardRegistry';
import EmergencyRegistry from './EmergencyRegistry';

interface GeneralTabProps {
  users?: User[];
  isEmergencyMode: boolean;
  toggleEmergencyMode: () => void;
  canToggleEmergency?: boolean;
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
}

const GeneralTab: React.FC<GeneralTabProps> = ({ 
   users = [],
   isEmergencyMode, toggleEmergencyMode,
   canToggleEmergency = true,
   municipalWorkers, setMunicipalWorkers,
   volunteerTeams, setVolunteerTeams,
   policeOfficers, setPoliceOfficers,
   currentTheme, onThemeChange,
   interventionTypes = [], setInterventionTypes,
   emailSettings, setEmailSettings,
   currentUserRole,
   sectors, setSectors,
   qualifications, setQualifications,
   emergencyTeamTasks = [], setEmergencyTeamTasks
}) => {
  
  const [viewMode, setViewMode] = useState<'standard' | 'emergency'>('standard');
  const isManager = isManagerRole(currentUserRole);

  const handleClearUserCache = () => {
    const confirmed = window.confirm(
      "Svuotare cache utenti su questo dispositivo?\n\n" +
      "Verranno cancellati utenti e sessione locale.\n" +
      "L'app si ricaricherà e risincronizzerà i dati da Supabase."
    );
    if (!confirmed) return;
    localStorage.removeItem('follonica_users');
    localStorage.removeItem('follonica_session_user');
    window.location.reload();
  };

  return (
    <div className="h-full flex flex-col relative overflow-hidden">
      <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">

         <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
               <h3 className="font-bold text-slate-800">Cache Utenti Dispositivo</h3>
               <p className="text-xs text-slate-500">Se gli operatori non compaiono, forza una risincronizzazione pulita.</p>
            </div>
            <button
               onClick={handleClearUserCache}
               className="px-4 py-2 rounded-lg text-sm font-bold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition-colors self-start md:self-auto"
            >
               Svuota Cache Utenti
            </button>
         </div>

         {/* 1. SYSTEM SETTINGS */}
         <SystemSection 
            isEmergencyMode={isEmergencyMode}
            toggleEmergencyMode={toggleEmergencyMode}
            canToggleEmergency={canToggleEmergency}
            currentTheme={currentTheme}
            onThemeChange={onThemeChange}
         />

         <div className="border-t border-slate-200"></div>

         {/* 2. EMAIL SETTINGS */}
         {emailSettings && setEmailSettings && (
            <EmailSection emailSettings={emailSettings} setEmailSettings={setEmailSettings} />
         )}

         {/* 3. REGISTRY MANAGER (MANAGER ONLY) */}
         {isManager && (
         <>
         <div className="border-t border-slate-200"></div>
         <div>
             {/* Header Toggle (Desktop) */}
             <div className="hidden md:flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <h3 className="text-xl font-black text-slate-800">Anagrafiche & Tipologie</h3>
                <div className="bg-slate-100 p-1 rounded-xl flex items-center self-start">
                   <button 
                      onClick={() => setViewMode('standard')}
                      className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${viewMode === 'standard' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                   >
                      <Briefcase size={14}/> Ordinaria
                   </button>
                   <button 
                      onClick={() => setViewMode('emergency')}
                      className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${viewMode === 'emergency' ? 'bg-red-600 text-white shadow-lg shadow-red-200' : 'text-slate-400 hover:text-slate-600'}`}
                   >
                      <Siren size={14}/> Protezione Civile
                   </button>
                </div>
             </div>

             {/* Mobile: show both sections */}
             <div className="md:hidden space-y-10">
                <div>
                   <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                      <Briefcase size={16}/> Ordinaria
                   </h3>
                   {setInterventionTypes && (
                      <StandardRegistry 
                         users={users}
                         interventionTypes={interventionTypes} 
                         setInterventionTypes={setInterventionTypes} 
                         sectors={sectors}
                         setSectors={setSectors}
                         qualifications={qualifications}
                         setQualifications={setQualifications}
                         municipalWorkers={municipalWorkers}
                         setMunicipalWorkers={setMunicipalWorkers}
                      />
                   )}
                </div>
                <div>
                   <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                      <Siren size={16}/> Protezione Civile
                   </h3>
                   <EmergencyRegistry 
                      volunteerTeams={volunteerTeams} setVolunteerTeams={setVolunteerTeams}
                      municipalWorkers={municipalWorkers} setMunicipalWorkers={setMunicipalWorkers}
                      policeOfficers={policeOfficers} setPoliceOfficers={setPoliceOfficers}
                      interventionTypes={interventionTypes}
                      setInterventionTypes={setInterventionTypes}
                      qualifications={qualifications}
                      emergencyTeamTasks={emergencyTeamTasks}
                      setEmergencyTeamTasks={setEmergencyTeamTasks}
                   />
                </div>
             </div>
             
             {/* Desktop: toggle views */}
             <div className="hidden md:block">
                {viewMode === 'standard' && setInterventionTypes && (
                   <StandardRegistry 
                      users={users}
                      interventionTypes={interventionTypes} 
                      setInterventionTypes={setInterventionTypes} 
                      sectors={sectors}
                      setSectors={setSectors}
                      qualifications={qualifications}
                      setQualifications={setQualifications}
                      municipalWorkers={municipalWorkers}
                      setMunicipalWorkers={setMunicipalWorkers}
                   />
                )}

                {viewMode === 'emergency' && (
                   <EmergencyRegistry 
                      volunteerTeams={volunteerTeams} setVolunteerTeams={setVolunteerTeams}
                      municipalWorkers={municipalWorkers} setMunicipalWorkers={setMunicipalWorkers}
                      policeOfficers={policeOfficers} setPoliceOfficers={setPoliceOfficers}
                      interventionTypes={interventionTypes}
                      setInterventionTypes={setInterventionTypes}
                      qualifications={qualifications}
                      emergencyTeamTasks={emergencyTeamTasks}
                      setEmergencyTeamTasks={setEmergencyTeamTasks}
                   />
                )}
             </div>
         </div>
         </>
         )}

         {!isManager && (
         <>
         <div className="border-t border-slate-200"></div>
         <div>
            <h3 className="text-xl font-black text-slate-800 mb-4">Operatori</h3>
            <StandardRegistry 
               showOnlyWorkers={true}
               users={users}
               interventionTypes={interventionTypes}
               setInterventionTypes={setInterventionTypes}
               sectors={sectors}
               setSectors={setSectors}
               qualifications={qualifications}
               setQualifications={setQualifications}
               municipalWorkers={municipalWorkers}
               setMunicipalWorkers={setMunicipalWorkers}
            />
         </div>
         </>
         )}

      </div>
    </div>
  );
};

export default GeneralTab;
