
import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, Mail, ShieldAlert, CheckCircle, AlertTriangle, FileText, Image, Paperclip, ChevronDown } from 'lucide-react';
import { Task, User, EmailSettings } from '../../types';

interface PoliceNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task;
  currentUser: User;
  onConfirm: (executionDate: Date, recipient: string) => void;
  emailSettings?: EmailSettings;
}

const PoliceNotificationModal: React.FC<PoliceNotificationModalProps> = ({ 
  isOpen, onClose, task, currentUser, onConfirm, emailSettings
}) => {
  const [executionDate, setExecutionDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [executionTime, setExecutionTime] = useState<string>(new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}));
  
  // Recipient Logic: Default to first in list or empty
  const defaultRecipient = emailSettings?.recipients[0] || 'polizia.locale@comune.follonica.gr.it';
  const [recipient, setRecipient] = useState(defaultRecipient);
  
  const [ordinanceNumber, setOrdinanceNumber] = useState(''); // New State for Ordinance
  
  useEffect(() => {
     if (isOpen && emailSettings && emailSettings.recipients.length > 0) {
        setRecipient(emailSettings.recipients[0]);
     }
  }, [isOpen, emailSettings]);

  if (!isOpen) return null;

  // Create Date object from inputs
  const getOperationalDate = () => {
     const d = new Date(executionDate);
     const [hours, minutes] = executionTime.split(':');
     d.setHours(parseInt(hours), parseInt(minutes));
     return d;
  };

  const operationalDate = getOperationalDate();
  
  // Calculate delay context (just for UI info)
  const now = new Date();
  const timeDiff = now.getTime() - operationalDate.getTime();
  const isRetroactive = timeDiff > 60 * 1000; // More than 1 minute ago

  const handleSend = () => {
    // 1. Construct Email Body
    const subject = `NOTIFICA ESECUZIONE LAVORI - Intervento #${task.id} - ${task.location.label}`;
    
    // Construct Ordinance Line if present
    const ordLine = ordinanceNumber ? `RIFERIMENTO ORDINANZA N.: ${ordinanceNumber}` : 'RIFERIMENTO ORDINANZA: Non specificato / Urgenza';

    // Use Template from Settings OR Fallback
    const standardClause = emailSettings?.defaultTemplate 
      ? `\n\n--- NOTE STANDARD ---\n${emailSettings.defaultTemplate}\n---------------------\n`
      : '';

    const body = `
ALLA C.A. ${recipient.toUpperCase()}
Ufficio Viabilità e Traffico

OGGETTO: Comunicazione formale esecuzione intervento di segnaletica/manutenzione.

${ordLine}

Il sottoscritto operatore ${currentUser.name}, 
in riferimento all'intervento n. ${task.id} (${task.title}),

DICHIARA SOTTO LA PROPRIA RESPONSABILITÀ

Che le operazioni di posa segnaletica/messa in sicurezza sono state completate in data:
DATA: ${operationalDate.toLocaleDateString('it-IT')}
ORA: ${operationalDate.toLocaleTimeString('it-IT', {hour: '2-digit', minute:'2-digit'})}

Luogo: ${task.location.label}
Note Intervento: ${task.description}
${standardClause}
*** SI ALLEGA DOCUMENTAZIONE FOTOGRAFICA DELL'INTERVENTO ***
(Nota per operatore: Allegare le foto prima dell'invio)

Cordiali Saluti,
Ufficio Manutenzioni
    `;

    // 2. Open Mail Client
    const mailtoLink = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink, '_blank');

    // 3. Confirm in App
    onConfirm(operationalDate, recipient);
  };

  return (
    <div className="fixed inset-0 z-[3000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* HEADER */}
        <div className="bg-slate-900 p-5 flex justify-between items-start">
           <div className="flex gap-4">
              <div className="p-3 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-900/50">
                 <Mail size={28} />
              </div>
              <div>
                 <h2 className="text-xl font-black text-white uppercase tracking-tight">Notifica E-mail</h2>
                 <p className="text-xs text-blue-200 font-medium mt-1">Comunicazione ufficiale agli uffici</p>
              </div>
           </div>
           <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
              <X size={24} />
           </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-6">
           
           {/* NOTICE BOX */}
           <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-xs text-blue-800 flex gap-3">
              <AlertTriangle className="shrink-0 text-blue-600" size={20} />
              <div>
                 <p className="font-bold mb-1">Importante: Rimozioni Coatte</p>
                 <p className="leading-relaxed opacity-80">
                    L'orario dichiarato fa fede per il conteggio delle 48 ore necessarie alla validità delle rimozioni forzate in caso di divieti temporanei.
                 </p>
              </div>
           </div>

           {/* ORDINANCE NUMBER */}
           <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">Numero Ordinanza (Opzionale)</label>
              <div className="relative">
                 <input 
                    type="text" 
                    value={ordinanceNumber}
                    onChange={(e) => setOrdinanceNumber(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:ring-2 focus:ring-blue-500/20 outline-none uppercase placeholder:normal-case"
                    placeholder="Es. 124/2024"
                 />
                 <FileText className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
              </div>
           </div>

           {/* DATE/TIME INPUTS */}
           <div className="space-y-4">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Data e Ora Esecuzione (Dichiarata)</label>
              
              <div className="grid grid-cols-2 gap-4">
                 <div className="relative">
                    <input 
                       type="date" 
                       value={executionDate}
                       onChange={(e) => setExecutionDate(e.target.value)}
                       className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                 </div>
                 <div className="relative">
                    <input 
                       type="time" 
                       value={executionTime}
                       onChange={(e) => setExecutionTime(e.target.value)}
                       className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                 </div>
              </div>

              {isRetroactive && (
                 <div className="text-[10px] text-orange-600 font-bold flex items-center gap-1 justify-end">
                    <Clock size={12}/> Stai dichiarando un orario nel passato.
                 </div>
              )}
           </div>

           {/* PHOTO CHECKLIST REMINDER */}
           <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">Foto da Allegare ({task.photos ? task.photos.length : 0})</label>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                 {task.photos && task.photos.length > 0 ? (
                    <div className="flex gap-2 overflow-x-auto pb-2">
                       {task.photos.map((photo, idx) => (
                          <div key={idx} className="relative w-16 h-16 shrink-0 rounded-lg overflow-hidden border border-slate-300">
                             <img src={photo} alt="evidence" className="w-full h-full object-cover" />
                             <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                <Paperclip size={12} className="text-white drop-shadow-md"/>
                             </div>
                          </div>
                       ))}
                    </div>
                 ) : (
                    <div className="text-center py-4 text-xs text-slate-400 italic flex flex-col items-center gap-1">
                       <Image size={24} className="opacity-30"/>
                       Nessuna foto presente nel task.
                    </div>
                 )}
                 <div className="mt-2 text-[10px] text-blue-600 font-medium flex items-center gap-1 border-t border-slate-200 pt-2">
                    <AlertTriangle size={10} /> Ricordati di allegare queste foto manualmente nel client di posta.
                 </div>
              </div>
           </div>

           {/* RECIPIENT DROPDOWN */}
           <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">Destinatario</label>
              <div className="relative">
                 <select 
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="w-full pl-10 pr-8 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-500/20 outline-none appearance-none"
                 >
                    {emailSettings?.recipients.map((email) => (
                       <option key={email} value={email}>{email}</option>
                    ))}
                    {!emailSettings?.recipients.length && (
                       <option value="polizia.locale@comune.follonica.gr.it">polizia.locale@comune.follonica.gr.it (Default)</option>
                    )}
                 </select>
                 <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                 <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16}/>
              </div>
              <p className="text-[10px] text-slate-400 mt-1 italic">
                 Puoi gestire la lista destinatari in Impostazioni &gt; Personalizzazione.
              </p>
           </div>

        </div>

        {/* FOOTER */}
        <div className="p-5 border-t border-slate-100 bg-slate-50 flex gap-3">
           <button onClick={onClose} className="flex-1 py-3 text-slate-500 font-bold text-sm hover:bg-slate-100 rounded-xl transition-colors">
              Annulla
           </button>
           <button onClick={handleSend} className="flex-[2] bg-slate-800 text-white py-3 rounded-xl font-bold text-sm hover:bg-slate-700 shadow-lg flex items-center justify-center gap-2">
              <Mail size={16} /> Apri Mail & Invia
           </button>
        </div>
      </div>
    </div>
  );
};

export default PoliceNotificationModal;
