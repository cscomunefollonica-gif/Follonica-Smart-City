
import { VolunteerTeam, TeamStatus, Personnel, FixedMaintenanceTeam, EmailSettings, InterventionTypeDefinition, UserLog, Task, SectorDefinition, Qualification } from '../types';

export const INITIAL_TEAMS: VolunteerTeam[] = [
  { id: '810e8400-e29b-41d4-a716-446655440000', name: 'VAB Follonica', type: 'VAB', status: TeamStatus.AVAILABLE, availableVehicles: ['Defender 90', 'Botte 4000L', 'Pick-up Modulo AIB'], members: [], color: '#ea580c' },
  { id: '820e8400-e29b-41d4-a716-446655440000', name: 'VVF Distaccamento', type: 'VVF', status: TeamStatus.AVAILABLE, availableVehicles: ['APS', 'Autoscala', 'Campagnola'], members: [], color: '#dc2626' },
  { id: '830e8400-e29b-41d4-a716-446655440000', name: 'Croce Rossa', type: 'CRI', status: TeamStatus.AVAILABLE, availableVehicles: ['Ambulanza Bravo', 'Doblò'], members: [], color: '#ffffff' }
];

export const INITIAL_WORKERS: Personnel[] = [
   // Nessun operatore precaricato: l'anagrafica viene gestita dalla Centrale.
];

export const INITIAL_POLICE: Personnel[] = [];

export const INITIAL_SECTORS: SectorDefinition[] = [
  { id: '410e8400-e29b-41d4-a716-446655440000', name: 'Arredo Urbano', color: '#db2777', icon: 'Hammer' },
  { id: '420e8400-e29b-41d4-a716-446655440000', name: 'Verde Pubblico', color: '#16a34a', icon: 'TreeDeciduous' },
  { id: '430e8400-e29b-41d4-a716-446655440000', name: 'Illuminazione', color: '#eab308', icon: 'Zap' },
  { id: '440e8400-e29b-41d4-a716-446655440000', name: 'Idrico', color: '#0891b2', icon: 'Droplet' },
  { id: '450e8400-e29b-41d4-a716-446655440000', name: 'Strade', color: '#dc2626', icon: 'Cone' },
  { id: '460e8400-e29b-41d4-a716-446655440000', name: 'Edilizia Scolastica', color: '#475569', icon: 'Building2' },
];

export const INITIAL_QUALIFICATIONS: Qualification[] = [
  { id: '520e8400-e29b-41d4-a716-446655440000', name: 'Falegname' },
  { id: '530e8400-e29b-41d4-a716-446655440000', name: 'Fabbro' },
  { id: '560e8400-e29b-41d4-a716-446655440000', name: 'Caposquadra' },
  { id: '570e8400-e29b-41d4-a716-446655440000', name: 'Amministrativo' },
];

export const INITIAL_FIXED_TEAMS: FixedMaintenanceTeam[] = [
   { id: '710e8400-e29b-41d4-a716-446655440000', name: 'SQUADRA 1', color: '#dc2626', members: { operator1Id: null, operator1Name: '', operator1Phone: '', operator2Id: null, operator2Name: '', operator2Phone: '' } }, 
   { id: '720e8400-e29b-41d4-a716-446655440000', name: 'SQUADRA 2', color: '#2563eb', members: { operator1Id: null, operator1Name: '', operator1Phone: '', operator2Id: null, operator2Name: '', operator2Phone: '' } }, 
   { id: '730e8400-e29b-41d4-a716-446655440000', name: 'SQUADRA 3', color: '#16a34a', members: { operator1Id: null, operator1Name: '', operator1Phone: '', operator2Id: null, operator2Name: '', operator2Phone: '' } }, 
   { id: '740e8400-e29b-41d4-a716-446655440000', name: 'SQUADRA 4', color: '#9333ea', members: { operator1Id: null, operator1Name: '', operator1Phone: '', operator2Id: null, operator2Name: '', operator2Phone: '' } }, 
   { id: '750e8400-e29b-41d4-a716-446655440000', name: 'SQUADRA 5', color: '#ea580c', members: { operator1Id: null, operator1Name: '', operator1Phone: '', operator2Id: null, operator2Name: '', operator2Phone: '' } }, 
   { id: '760e8400-e29b-41d4-a716-446655440000', name: 'SQUADRA 6', color: '#0891b2', members: { operator1Id: null, operator1Name: '', operator1Phone: '', operator2Id: null, operator2Name: '', operator2Phone: '' } }, 
];

export const INITIAL_EMAIL_SETTINGS: EmailSettings = {
   recipients: ['polizia.locale@comune.follonica.gr.it'],
   defaultTemplate: `Si comunica che l'intervento in oggetto è stato completato secondo le normative vigenti...`
};

export const INITIAL_INTERVENTION_TYPES: InterventionTypeDefinition[] = [
  { id: '610e8400-e29b-41d4-a716-446655440000', name: 'Riparazione Arredo', icon: 'Hammer', color: '#f59e0b', category: 'STANDARD', sector: 'Arredo Urbano' },
  { id: '611e8400-e29b-41d4-a716-446655440000', name: 'Sostituzione Lampada', icon: 'Zap', color: '#eab308', category: 'STANDARD', sector: 'Illuminazione' },
  { id: '612e8400-e29b-41d4-a716-446655440000', name: 'Potatura Verde', icon: 'Leaf', color: '#10b981', category: 'STANDARD', sector: 'Verde Pubblico' },
  { id: '613e8400-e29b-41d4-a716-446655440000', name: 'Pulizia Strada', icon: 'Waves', color: '#06b6d4', category: 'STANDARD', sector: 'Strade' },
  { id: '614e8400-e29b-41d4-a716-446655440000', name: 'Segnaletica', icon: 'Cone', color: '#dc2626', category: 'STANDARD', sector: 'Strade' },
  { id: '615e8400-e29b-41d4-a716-446655440000', name: 'Buca Stradale', icon: 'Truck', color: '#475569', category: 'STANDARD', sector: 'Strade' },
  { id: '620e8400-e29b-41d4-a716-446655440000', name: 'Incendio Sterpaglie', icon: 'Flame', color: '#ea580c', category: 'EMERGENCY', sector: 'Verde Pubblico' },
  { id: '621e8400-e29b-41d4-a716-446655440000', name: 'Incendio Boschivo', icon: 'TreeDeciduous', color: '#dc2626', category: 'EMERGENCY', sector: 'Verde Pubblico' },
  { id: '622e8400-e29b-41d4-a716-446655440000', name: 'Malore in Strada', icon: 'HeartPulse', color: '#db2777', category: 'EMERGENCY', sector: 'Altro' },
  { id: '623e8400-e29b-41d4-a716-446655440000', name: 'Incidente Stradale', icon: 'CarFront', color: '#475569', category: 'EMERGENCY', sector: 'Strade' },
  { id: '624e8400-e29b-41d4-a716-446655440000', name: 'Allagamento', icon: 'Droplet', color: '#2563eb', category: 'EMERGENCY', sector: 'Idrico' },
  { id: '625e8400-e29b-41d4-a716-446655440000', name: 'Crollo / Cedimento', icon: 'Building2', color: '#7c3aed', category: 'EMERGENCY', sector: 'Edilizia Scolastica' },
];

export const INITIAL_LOGS: UserLog[] = [];

export const INITIAL_TASKS: Task[] = [];
