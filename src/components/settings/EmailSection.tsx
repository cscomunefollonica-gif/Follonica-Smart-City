
import React, { useState } from 'react';
import { Mail, Edit, Plus, Trash2 } from 'lucide-react';
import { EmailSettings } from '../../types';

interface EmailSectionProps {
  emailSettings: EmailSettings;
  setEmailSettings: (settings: EmailSettings) => void;
}

const EmailSection: React.FC<EmailSectionProps> = ({ emailSettings, setEmailSettings }) => {
  const [newRecipient, setNewRecipient] = useState('');

  const addRecipient = () => {
     if (!newRecipient.trim() || !newRecipient.includes('@')) { 
        alert("Inserire un indirizzo email valido"); 
        return; 
     }
     setEmailSettings({
        ...emailSettings,
        recipients: [...emailSettings.recipients, newRecipient]
     });
     setNewRecipient('');
  };

  const removeRecipient = (email: string) => {
     setEmailSettings({
        ...emailSettings,
        recipients: emailSettings.recipients.filter(r => r !== email)
     });
  };

  const updateEmailTemplate = (text: string) => {
     setEmailSettings({
        ...emailSettings,
        defaultTemplate: text
     });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8">
       <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex items-center gap-3">
          <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg">
             <Mail size={20} />
          </div>
          <h3 className="text-lg font-black text-slate-800">Configurazione Notifiche Email</h3>
       </div>
       
       <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Recipients */}
          <div>
             <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-3">Lista Destinatari (Polizia/Uffici)</label>
             <div className="flex gap-2 mb-4">
                <input 
                   placeholder="nuovo.indirizzo@comune.follonica.gr.it"
                   value={newRecipient}
                   onChange={(e) => setNewRecipient(e.target.value)}
                   className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all"
                />
                <button onClick={addRecipient} className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg transition-colors shadow-sm">
                   <Plus size={20} />
                </button>
             </div>
             
             <div className="bg-slate-50 rounded-xl border border-slate-200 p-2 min-h-[100px] max-h-[200px] overflow-y-auto space-y-2">
                {emailSettings.recipients.length === 0 && (
                   <div className="text-center text-slate-400 text-xs py-4 italic">Nessun destinatario salvato.</div>
                )}
                {emailSettings.recipients.map((email, idx) => (
                   <div key={idx} className="flex justify-between items-center p-2 bg-white rounded-lg border border-slate-100 shadow-sm">
                      <span className="text-sm font-medium text-slate-700 truncate">{email}</span>
                      <button onClick={() => removeRecipient(email)} className="text-slate-400 hover:text-red-500 transition-colors p-1">
                         <Trash2 size={16}/>
                      </button>
                   </div>
                ))}
             </div>
          </div>

          {/* Right: Template */}
          <div>
             <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-3 flex items-center gap-2">
                Testo Standard Notifica <Edit size={12}/>
             </label>
             <div className="relative">
                <textarea 
                   className="w-full h-40 bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 outline-none resize-none leading-relaxed"
                   value={emailSettings.defaultTemplate}
                   onChange={(e) => updateEmailTemplate(e.target.value)}
                   placeholder="Scrivi qui il testo standard che apparirà nel corpo della mail..."
                />
                <p className="text-[10px] text-slate-400 mt-2 text-right">
                   Questo testo verrà inserito automaticamente nel corpo della mail di notifica alla Polizia Locale.
                </p>
             </div>
          </div>
       </div>
    </div>
  );
};

export default EmailSection;
