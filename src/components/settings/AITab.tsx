import React from 'react';
import { Bot, Key, Terminal, RefreshCw } from 'lucide-react';

const AITab: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100 flex items-start gap-4">
         <div className="p-3 bg-white rounded-xl shadow-sm text-blue-600">
            <Bot size={24} />
         </div>
         <div>
            <h3 className="text-lg font-bold text-blue-900">Configurazione Intelligenza Artificiale</h3>
            <p className="text-sm text-blue-700 mt-1">
               Il sistema utilizza <strong>Google Gemini 2.5 Flash</strong> per l'analisi automatica delle segnalazioni e la generazione dei report di emergenza.
            </p>
         </div>
      </div>

      <div className="space-y-6">
         {/* API Key Status */}
         <div className="border border-slate-200 rounded-xl p-5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block flex items-center gap-2">
               <Key size={14}/> Stato API Key
            </label>
            <div className="flex items-center gap-3">
               <div className="flex-1 bg-slate-100 p-3 rounded-lg font-mono text-sm text-slate-500 flex items-center justify-between">
                  <span>•••••••••••••••••••••••••••••</span>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-bold">ATTIVA</span>
               </div>
               <button className="bg-blue-600 text-white px-4 py-3 rounded-lg font-bold text-sm hover:bg-blue-700 flex items-center gap-2">
                  <RefreshCw size={16} /> Aggiorna Chiave
               </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-2">
               Aggiorna qui la chiave API di Google Gemini per garantire il funzionamento delle analisi automatiche e dei report.
            </p>
         </div>

         {/* System Prompt Config */}
         <div className="border border-slate-200 rounded-xl p-5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block flex items-center gap-2">
               <Terminal size={14}/> Istruzioni di Sistema (System Prompt)
            </label>
            <textarea 
               className="w-full h-32 bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm font-mono text-slate-700 focus:ring-2 focus:ring-blue-500/20 outline-none resize-none"
               defaultValue="Sei un assistente per la gestione delle manutenzioni urbane. Analizza le richieste con precisione tecnica e suggerisci priorità basate sulla sicurezza pubblica..."
            />
            <p className="text-[10px] text-slate-400 mt-2">
               Queste istruzioni definiscono il comportamento dell'IA nell'analisi dei ticket.
            </p>
         </div>
      </div>

    </div>
  );
};

export default AITab;