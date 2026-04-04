
import React from 'react';
import { Users, Shield, X, Trash2, CheckCircle } from 'lucide-react';
import { Personnel, Shift } from '../../types';

interface PoliceAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  dateStr: string | null;
  policeOfficers: Personnel[];
  existingShift?: Shift;
  onAssign: (dateStr: string, policeIds: string[]) => void;
}

export const PoliceAssignmentModal: React.FC<PoliceAssignmentModalProps> = ({ 
  isOpen, onClose, dateStr, policeOfficers, existingShift, onAssign 
}) => {
  if (!isOpen || !dateStr) return null;

  const currentIds = existingShift?.assignedPoliceIds || [];
  const hasAssignments = currentIds.length > 0;

  const handleToggle = (officerId: string) => {
    const newIds = currentIds.includes(officerId) 
      ? currentIds.filter(id => id !== officerId)
      : [...currentIds, officerId];
    onAssign(dateStr, newIds);
  };

  const handleRemoveAll = () => {
    if (window.confirm('Vuoi rimuovere tutti gli agenti da questo turno?')) {
      onAssign(dateStr, []);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 border-b bg-indigo-50 flex justify-between items-center shrink-0">
          <div>
             <h3 className="font-bold text-indigo-900">Gestione Pattuglia</h3>
             <p className="text-xs text-indigo-600 font-mono mt-0.5">{new Date(dateStr).toLocaleDateString()}</p>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-indigo-100 rounded-full text-indigo-700"><X size={20}/></button>
        </div>

        {/* Toolbar */}
        <div className="p-3 bg-white border-b border-slate-100 flex justify-between items-center shrink-0">
           <span className="text-xs font-bold text-slate-500 uppercase">
              {currentIds.length} Agenti Assegnati
           </span>
           {hasAssignments && (
              <button 
                 onClick={handleRemoveAll}
                 className="text-[10px] font-bold text-red-600 bg-red-50 hover:bg-red-100 px-2 py-1 rounded border border-red-200 flex items-center gap-1 transition-colors"
              >
                 <Trash2 size={12}/> Rimuovi Turno
              </button>
           )}
        </div>

        {/* List */}
        <div className="p-2 overflow-y-auto custom-scrollbar flex-1">
          {policeOfficers.map(p => {
            const isSelected = currentIds.includes(p.id);
            return (
              <div 
                key={p.id} 
                className={`w-full flex items-center justify-between p-2 rounded-xl mb-1 border-2 transition-all cursor-pointer group ${isSelected ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-transparent hover:border-slate-100'}`}
                onClick={() => handleToggle(p.id)}
              >
                <div className="flex items-center gap-3">
                   <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isSelected ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                      {isSelected ? <CheckCircle size={18}/> : <Shield size={18}/>}
                   </div>
                   <div>
                      <span className={`font-bold text-sm block ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>{p.name}</span>
                      <span className="text-[10px] text-slate-400 block">{p.role}</span>
                   </div>
                </div>

                {/* Specific Delete Button for Selected Item */}
                {isSelected && (
                   <button 
                      onClick={(e) => {
                         e.stopPropagation(); // Prevent toggling row
                         handleToggle(p.id);
                      }}
                      className="p-2 bg-white text-red-500 border border-red-100 rounded-lg hover:bg-red-50 hover:border-red-200 transition-all shadow-sm"
                      title="Rimuovi agente dal turno"
                   >
                      <Trash2 size={16}/>
                   </button>
                )}
              </div>
            );
          })}
          
          {policeOfficers.length === 0 && (
             <div className="text-center p-8 text-slate-400 italic text-xs">
                Nessun agente in anagrafica. <br/>Aggiungili dalle Impostazioni.
             </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50 text-center shrink-0">
           <button onClick={onClose} className="text-xs font-bold text-slate-500 hover:text-indigo-600">Chiudi</button>
        </div>
      </div>
    </div>
  );
};
