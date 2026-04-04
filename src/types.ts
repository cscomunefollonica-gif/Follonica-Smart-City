
export enum Role {
  MANAGER = 'MANAGER',
  OPERATOR = 'OPERATOR'
}

export enum TaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  BLOCKED = 'BLOCKED',
  WAITING_FOR_FIRM = 'WAITING_FOR_FIRM'
}

export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export enum TaskSector {
  ROADS = 'Strade',
  LIGHTING = 'Illuminazione',
  GREEN = 'Verde Pubblico',
  BUILDING = 'Edilizia',
  WATER = 'Idrico',
  OTHER = 'Altro'
}

export interface SectorDefinition {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface Qualification {
  id: string;
  name: string;
}

export enum TaskOrigin {
  CENTRAL = 'Centrale',
  AUTONOMOUS = 'Autonomo',
  CITIZEN = 'Cittadino'
}

export type InterventionCategory = 'STANDARD' | 'EMERGENCY';

export interface InterventionTypeDefinition {
  id: string;
  name: string;
  icon: string;
  color: string;
  category: InterventionCategory;
  sector?: string; 
}

export interface EmailSettings {
  recipients: string[];
  defaultTemplate: string;
}

export enum RoadBlockType {
  TOTAL = 'TOTAL',
  PEDESTRIAN_ALLOWED = 'PEDESTRIAN_ALLOWED',
  ACCIDENT = 'ACCIDENT'
}

export interface RoadBlock {
  id: string;
  points: { x: number; y: number }[];
  type: RoadBlockType;
  reason: string;
  createdAt: Date;
}

export enum EmergencyColor {
  WHITE = 'BIANCO',
  GREEN = 'VERDE',
  YELLOW = 'GIALLO',
  RED = 'ROSSO',
  BLACK = 'NERO'
}

export enum RoadStatus {
  CLEAR = 'Libera',
  BLOCKED = 'Bloccata',
  FOOT_ONLY = 'Solo a piedi',
  OFFROAD_ONLY = 'Solo 4x4 / Anfibi'
}

export enum TeamStatus {
  AVAILABLE = 'AVAILABLE',
  TRAVELING = 'TRAVELING',
  OPERATIONAL = 'OPERATIONAL',
  OFF_DUTY = 'OFF_DUTY'
}

export interface EmergencyDetails {
  colorCode: EmergencyColor;
  riskLife: boolean;
  peopleInvolved: number;
  peopleInDanger?: number;
  risks: {
    fire: boolean;
    flood: boolean;
    collapse: boolean;
    gas: boolean;
    electric: boolean;
  };
  resources: {
    pump: boolean;
    earthmover: boolean;
    towerLight: boolean;
    boat: boolean;
    chainsaw: boolean;
    offroad: boolean;
  };
  externalForces?: {
    cri: number;
    carabinieri: number;
    poliziaStato: number;
    medico112: number;
    infermiere112: number;
    automedica112: number;
    operatoriSanitari: number;
  };
  roadStatus: RoadStatus;
}

export interface Personnel {
  id: string;
  name: string;
  role: string;
  phone?: string;
  selected?: boolean;
}

export interface VolunteerTeam {
  id: string;
  name: string;
  type: 'VAB' | 'VVF' | 'CRI' | 'PROT_CIV' | 'OTHER';
  status: TeamStatus;
  currentTaskId?: string;
  members: Personnel[];
  availableVehicles: string[];
  color?: string;
}

export interface User {
  id: string;
  email?: string;
  name: string;
  role: Role;
  accessScope?: UserAccessScope;
  avatar: string;
  password?: string;
  expirationDate?: Date;
  lastLocation?: { x: number; y: number; timestamp: Date };
  isOnline?: boolean;
}

export type UserAccessScope = 'BOTH' | 'ORDINARY_ONLY' | 'EMERGENCY_ONLY';

export interface UserLog {
  id: string;
  userId: string;
  action: 'LOGIN' | 'LOGOUT' | 'CREATE_TASK' | 'COMPLETE_TASK' | 'EMERGENCY_ACCESS' | 'DELETE_TASK';
  details: string;
  timestamp: Date;
  ip?: string;
}

export interface TacticalDeployment {
  id: string;
  label: string; 
  location: { x: number; y: number }; 
  assignedResources: {
    personnelIds: string[]; 
  };
  teamAssignments?: {
    teamId: string;
    teamName: string;
    task: string;
  }[];
  status: 'ACTIVE' | 'STANDBY' | 'CLEARED';
}

export type TrackingFrequency = 'REALTIME' | '30S' | '1M' | '5M' | 'PAUSED' | 'OFF';

export interface PoliceNotification {
  sentAt: Date;
  declaredExecutionDate: Date;
  recipient: string;
  operatorId: string;
}

export interface OperatorAbsence {
  id: string;
  startDate: Date;
  endDate: Date;
  type: 'ILLNESS' | 'VACATION' | 'OTHER';
  reason?: string;
}

export interface FixedMaintenanceTeam {
  id: string;
  name: string;
  color: string;
  members: {
    operator1Id: string | null;
    operator1Name: string;
    operator1Phone: string;
    operator1Qual?: string;
    operator2Id: string | null;
    operator2Name: string;
    operator2Phone: string;
    operator2Qual?: string;
  };
  // Assenze per singolo operatore (non per l'intera squadra)
  operator1Absences?: OperatorAbsence[];
  operator2Absences?: OperatorAbsence[];
}

export enum ShiftType {
  MAINTENANCE = 'MAINTENANCE',
  POLICE = 'POLICE'
}

export interface ShiftOverride {
  slot: 1 | 2;
  substituteName: string;
  substitutePhone: string;
}

export interface Shift {
  id: string;
  dateString: string;
  type: ShiftType;
  assignedTeamId?: string;
  overrides?: ShiftOverride[];
  assignedPoliceIds?: string[];
  assignedPoliceNames?: string[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  location: { x: number; y: number; label: string }; 
  status: TaskStatus;
  priority: Priority;
  sector: string; 
  type?: string;
  photos?: string[];
  origin: TaskOrigin; 
  assignedTo?: string;
  assignedTeamId?: string;
  assignedTeamIds?: string[];
  createdAt: Date;
  createdBy?: string;
  completedAt?: Date;
  responsibleUserId?: string;
  isEmergency: boolean; 
  isSecured?: boolean; 
  notes?: string[];
  emergencyData?: EmergencyDetails;
  tacticalDeployments?: TacticalDeployment[]; 
  initialActivationImported?: boolean;
  policeNotification?: PoliceNotification;
  isArchived?: boolean;
  aiReport?: string;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
  isSystem?: boolean;
  taskId?: string;
  channel?: 'STANDARD' | 'EMERGENCY'; 
}
