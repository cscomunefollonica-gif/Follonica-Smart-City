
import React from 'react';
import { Task, User, VolunteerTeam, Personnel, InterventionTypeDefinition, SectorDefinition } from '../types';
import StandardTaskForm from './create-task/StandardTaskForm';
import EmergencyTaskForm from './create-task/EmergencyTaskForm';

interface CreateTaskModalProps {
  onClose: () => void;
  onSave: (task: Task, notifyPolice: boolean) => Promise<void>;
  isEmergencyMode: boolean;
  users: User[];
  currentUser?: User; 
  isManager: boolean;
  volunteerTeams?: VolunteerTeam[];
  municipalWorkers?: Personnel[];
  policeOfficers?: Personnel[];
  interventionTypes?: InterventionTypeDefinition[];
  createMode?: 'STANDARD' | 'QUICK' | 'REPORT'; 
  // NEW
  sectors?: SectorDefinition[];
}

const CreateTaskModal: React.FC<CreateTaskModalProps> = ({ 
  onClose, onSave, isEmergencyMode, users, currentUser, isManager,
  volunteerTeams = [], municipalWorkers = [], policeOfficers = [], interventionTypes = [], createMode = 'STANDARD',
  sectors = []
}) => {
  
  if (isEmergencyMode) {
     return (
        <EmergencyTaskForm 
           onClose={onClose}
           onSave={onSave}
           users={users}
           currentUser={currentUser}
           isManager={isManager}
           volunteerTeams={volunteerTeams}
           municipalWorkers={municipalWorkers}
           policeOfficers={policeOfficers}
           interventionTypes={interventionTypes}
        />
     );
  }

  return (
     <StandardTaskForm 
        onClose={onClose}
        onSave={onSave}
        users={users}
        currentUser={currentUser}
        isManager={isManager}
        interventionTypes={interventionTypes}
        createMode={createMode}
        sectors={sectors}
     />
  );
};

export default CreateTaskModal;
