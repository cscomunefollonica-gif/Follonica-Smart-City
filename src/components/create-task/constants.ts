
import { Cone, Zap, TreeDeciduous, Building2, Droplet, Activity, CheckCircle, AlertTriangle, Flame, Truck, Waves, Hammer, CarFront, Snowflake, Leaf, HeartPulse, Stethoscope } from 'lucide-react';
import { TaskSector, Priority } from '../../types';

export const SECTOR_CONFIG: Record<TaskSector, { color: string; icon: any; bg: string; border: string }> = {
  [TaskSector.ROADS]: { color: '#ef4444', bg: 'bg-red-50', border: 'border-red-200', icon: Cone },
  [TaskSector.LIGHTING]: { color: '#eab308', bg: 'bg-yellow-50', border: 'border-yellow-200', icon: Zap },
  [TaskSector.GREEN]: { color: '#22c55e', bg: 'bg-green-50', border: 'border-green-200', icon: TreeDeciduous },
  [TaskSector.BUILDING]: { color: '#64748b', bg: 'bg-slate-50', border: 'border-slate-200', icon: Building2 },
  [TaskSector.WATER]: { color: '#06b6d4', bg: 'bg-cyan-50', border: 'border-cyan-200', icon: Droplet },
  [TaskSector.OTHER]: { color: '#8b5cf6', bg: 'bg-violet-50', border: 'border-violet-200', icon: Activity },
};

export const PRIORITY_CONFIG = {
  [Priority.LOW]: { label: 'Bassa', color: 'bg-emerald-500', border: 'border-emerald-700', text: 'text-white', icon: CheckCircle },
  [Priority.MEDIUM]: { label: 'Media', color: 'bg-yellow-400', border: 'border-yellow-600', text: 'text-black', icon: AlertTriangle },
  [Priority.HIGH]: { label: 'Alta', color: 'bg-red-600', border: 'border-red-800', text: 'text-white', icon: Flame },
};

export const RESOURCE_OPTIONS = [
  { key: 'pump', label: 'Idrovora', icon: Droplet, color: '#3b82f6' },
  { key: 'earthmover', label: 'Ruspa', icon: Truck, color: '#eab308' },
  { key: 'towerLight', label: 'Torre Faro', icon: Zap, color: '#f59e0b' },
  { key: 'boat', label: 'Gommone', icon: Waves, color: '#0ea5e9' },
  { key: 'chainsaw', label: 'Motosega', icon: Hammer, color: '#16a34a' },
  { key: 'offroad', label: '4x4', icon: CarFront, color: '#ea580c' },
];

export const FOLLONICA_BOUNDS = {
  minLat: 42.9180, 
  maxLat: 42.9550, 
  minLng: 10.7300, 
  maxLng: 10.7900  
};

export const projectFromLatLng = (lat: number, lng: number): { x: number, y: number } => {
  const latRange = FOLLONICA_BOUNDS.maxLat - FOLLONICA_BOUNDS.minLat;
  const lngRange = FOLLONICA_BOUNDS.maxLng - FOLLONICA_BOUNDS.minLng;
  const y = ((FOLLONICA_BOUNDS.maxLat - lat) / latRange) * 100;
  const x = ((lng - FOLLONICA_BOUNDS.minLng) / lngRange) * 100;
  return { x, y };
};

export const generateUUID = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export const getIconComponent = (iconName: string) => {
    const icons: any = {
        Flame, Droplet, Zap, Truck, Activity, Hammer, Cone, HeartPulse, 
        Stethoscope, CarFront, Snowflake, Leaf, Waves, Building2, TreeDeciduous
    };
    return icons[iconName] || AlertTriangle;
};
