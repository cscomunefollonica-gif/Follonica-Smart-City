
import React, { useState } from 'react';
import { RefreshCw, X, ArrowRight, UserPlus, AlertTriangle, Mail } from 'lucide-react';
import { FixedMaintenanceTeam, Personnel, EmailSettings } from '../../types';

interface ShiftSwapModalProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date | null;
  originalTeam: FixedMaintenanceTeam | null;
  fixedTeams: FixedMaintenanceTeam[];
  municipalWorkers: Personnel[];
  emailSettings?: EmailSettings;
  onConfirm: (data: { mode: 'TEAM' | 'OPERATOR', subTeamId?: string, slot?: 1 | 2, subName?: string, subPhone?: string }) => void;
}

export const ShiftSwapModal: React.FC<ShiftSwapModalProps> = ({
  isOpen, onClose, date, originalTeam, fixedTeams, municipalWorkers, emailSettings, onConfirm
}) => {
  const [swapMode, setSwapMode] = useState<'TEAM' | 'OPERATOR'>('TEAM');
  const [selectedSubstituteTeamId, setSelectedSubstituteTeamId] = useState<string>('');
  const [targetSlot, setTargetSlot] = useState<1 | 2>(1);
  const [substituteName, setSubstituteName] = useState('');
  const [substitutePhone, setSubstitutePhone] = useState('');


  if (!isOpen || !date || !originalTeam) return null;

  const fillWorkerDetails = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const workerId = e.target.value;
    if (!workerId) return;
    const worker = municipalWorkers.find(w => w.id === workerId);
    if (worker) {
      setSubstituteName(worker.name);
      setSubstitutePhone(worker.phone || ''); 
    }
  };

  const handleConfirm = () => {
    onConfirm({
      mode: swapMode,
      subTeamId: selectedSubstituteTeamId,
      slot: targetSlot,
      subName: substituteName,
      subPhone: substitutePhone
    });
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-slate-100 bg-indigo-900 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-700 rounded-lg"><RefreshCw size={20} className="animate-spin-slow"/></div>
            <div>
              <h3 className="font-black uppercase tracking-wide">Cambio Turno Reperibilità</h3>
              <p className="text-xs text-indigo-200">Data: {date.toLocaleDateString()}</p>
            </div>
          </div>
          <button onClick={onClose}><X size={20}/></button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar">
          <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
            <button onClick={() => setSwapMode('TEAM')} className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all ${swapMode === 'TEAM' ? 'bg-white shadow text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>Cambio Squadra Intera</button>
            <button onClick={() => setSwapMode('OPERATOR')} className={`flex-1 py-2 text-xs font-bold uppercase rounded-lg transition-all ${swapMode === 'OPERATOR' ? 'bg-white shadow text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>Sostituzione Singola</button>
          </div>

          {swapMode === 'TEAM' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Attuale</span>
                  <span className="font-bold text-slate-800" style={{color: originalTeam.color}}>{originalTeam.name}</span>
                </div>
                <ArrowRight className="text-slate-300"/>
                <div className="text-center w-40">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Sostituta</span>
                  <select className="w-full text-xs font-bold p-2 bg-white border border-slate-300 rounded outline-none" value={selectedSubstituteTeamId} onChange={e => setSelectedSubstituteTeamId(e.target.value)}>
                    <option value="">Seleziona...</option>
                    {fixedTeams.filter(t => t.id !== originalTeam.id).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {swapMode === 'OPERATOR' && (
            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase mb-2 block">Chi viene sostituito?</label>
                <div className="grid grid-cols-2 gap-3">
                  <div onClick={() => setTargetSlot(1)} className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${targetSlot === 1 ? 'border-red-500 bg-red-50' : 'border-slate-200 hover:border-slate-300'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${targetSlot === 1 ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-500'}`}>1</div>
                    <div><div className="text-xs font-bold text-slate-700">{originalTeam.members.operator1Name}</div><div className="text-[10px] text-slate-400">Tel: {originalTeam.members.operator1Phone}</div></div>
                  </div>
                  <div onClick={() => setTargetSlot(2)} className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex items-center gap-3 ${targetSlot === 2 ? 'border-red-500 bg-red-50' : 'border-slate-200 hover:border-slate-300'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${targetSlot === 2 ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-500'}`}>2</div>
                    <div><div className="text-xs font-bold text-slate-700">{originalTeam.members.operator2Name}</div><div className="text-[10px] text-slate-400">Tel: {originalTeam.members.operator2Phone}</div></div>
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="text-xs font-bold text-indigo-600 uppercase mb-3 block flex items-center gap-2"><UserPlus size={14}/> Chi subentra?</label>
                <select onChange={fillWorkerDetails} className="w-full mb-3 p-2 text-xs border rounded bg-white text-slate-500">
                  <option value="">-- Seleziona da lista operai (Opzionale) --</option>
                  {municipalWorkers.map(w => <option key={w.id} value={w.id}>{w.name} ({w.role})</option>)}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-[10px] font-bold text-slate-400 mb-1 block">Nome Cognome</label><input value={substituteName} onChange={e => setSubstituteName(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg text-sm font-bold" placeholder="Es. Mario Rossi"/></div>
                  <div><label className="text-[10px] font-bold text-slate-400 mb-1 block">Nuovo Telefono</label><input value={substitutePhone} onChange={e => setSubstitutePhone(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg text-sm font-bold" placeholder="Es. 333 999999"/></div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-lg mt-6">
            <h4 className="text-xs font-bold text-orange-800 flex items-center gap-2 mb-1"><AlertTriangle size={14}/> NOTIFICA OBBLIGATORIA</h4>
            <p className="text-[11px] text-orange-700 leading-relaxed mb-2">Cliccando "Conferma", il sistema genererà automaticamente l'email per <strong>Polizia Locale e Carabinieri</strong> con i dettagli aggiornati.</p>
            <div className="text-[9px] text-slate-500 border-t border-orange-200 pt-1"><strong>Destinatari:</strong> {emailSettings?.recipients.length ? emailSettings.recipients.join(', ') : "ufficio.tecnico@..., polizia.locale@..., comando.carabinieri@..."}</div>
          </div>

          <div className="pt-4">
            <button onClick={handleConfirm} disabled={swapMode === 'TEAM' ? !selectedSubstituteTeamId : (!substituteName || !substitutePhone)} className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"><Mail size={18}/> Conferma & Invia Notifica</button>
          </div>
        </div>
      </div>
    </div>
  );
};
