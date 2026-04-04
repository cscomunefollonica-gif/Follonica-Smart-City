
import React from 'react';
import { X } from 'lucide-react';
import { Personnel } from '../../types';

interface WorkerPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  workers: Personnel[];
  onSelect: (workerId: string) => void;
}

export const WorkerPickerModal: React.FC<WorkerPickerModalProps> = ({ isOpen, onClose, workers, onSelect }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-64 max-h-[300px] overflow-hidden flex flex-col animate-in zoom-in-95">
        <div className="p-3 bg-slate-50 border-b flex justify-between items-center">
          <span className="text-xs font-bold text-slate-600 uppercase">Seleziona Operatore</span>
          <button onClick={onClose}><X size={16}/></button>
        </div>
        <div className="flex-1 overflow-y-auto p-1">
          {workers.map(w => (
            <button 
              key={w.id} 
              onClick={() => onSelect(w.id)}
              className="w-full text-left p-2 hover:bg-blue-50 rounded text-xs font-bold text-slate-700 border-b border-slate-50"
            >
              {w.name} <span className="block text-[9px] text-slate-400 font-normal">{w.role}</span>
            </button>
          ))}
          {workers.length === 0 && (
            <div className="p-4 text-center text-xs text-slate-400">Nessun operatore disponibile in anagrafica.</div>
          )}
        </div>
      </div>
    </div>
  );
};
