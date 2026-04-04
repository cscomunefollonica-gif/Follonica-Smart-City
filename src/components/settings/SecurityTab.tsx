
import React, { useState } from 'react';
import { User, UserLog } from '../../types';
import { Users, ShieldAlert, Key, FileText, AlertTriangle, X, RefreshCw, Eye, EyeOff, CheckCircle, Settings } from 'lucide-react';
import SecurityUsers from './SecurityUsers';
import SecurityAudit from './SecurityAudit';
import { AVAILABLE_GEMINI_MODELS, setGeminiModel } from '../../services/geminiService';

interface SecurityTabProps {
  users: User[];
  setUsers?: (users: User[]) => void;
  logs?: UserLog[];
  securityPassword?: string;
  setSecurityPassword?: (pass: string) => void;
}

const SecurityTab: React.FC<SecurityTabProps> = ({ users, setUsers, logs = [], securityPassword = 'admin', setSecurityPassword }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  
  // View State
  const [subTab, setSubTab] = useState<'users' | 'audit' | 'api'>('users');
  
  // API & Gemini State
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('follonica_api_key') || '');
  const [geminiModel, setGeminiModelLocal] = useState(() => localStorage.getItem('follonica_gemini_model') || 'gemini-2-0-flash');
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiTestLoading, setApiTestLoading] = useState(false);
  const [apiTestMessage, setApiTestMessage] = useState('');
  const [apiTestSuccess, setApiTestSuccess] = useState(false);
  
  // Reset Modal State
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === securityPassword) {
      setIsAuthenticated(true);
      setError(false);
    } else {
      setError(true);
    }
  };

  const handleHardReset = () => {
     if (resetPassword === securityPassword) {
        // Clear only operational data, keep config and users
        localStorage.removeItem('follonica_tasks');
        localStorage.removeItem('follonica_messages');
        localStorage.removeItem('follonica_roadblocks');
        localStorage.removeItem('follonica_shifts');
        
        window.location.reload();
     } else {
        setResetError("Password Master Admin non valida.");
     }
  };

  // API Key Handler
  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setApiKey(val);
    localStorage.setItem('follonica_api_key', val);
  };

  // Gemini Model Handler
  const handleGeminiModelChange = (modelId: string) => {
    const success = setGeminiModel(modelId);
    if (success) {
      setGeminiModelLocal(modelId);
      setApiTestMessage('✅ Modello aggiornato con successo!');
      setApiTestSuccess(true);
      setTimeout(() => setApiTestMessage(''), 3000);
    }
  };

  // Test API Connection
  const handleTestApi = async () => {
    setApiTestLoading(true);
    setApiTestMessage('');
    setApiTestSuccess(false);

    try {
      if (!apiKey.trim()) {
        setApiTestMessage('❌ API Key non inserita');
        setApiTestLoading(false);
        return;
      }

      // Test basic API connectivity with models list endpoint
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
        headers: { 'x-goog-api-key': apiKey }
      });

      if (response.ok) {
        const data = await response.json();
        const modelCount = data.models?.length || 0;
        setApiTestMessage(`✅ API Key valida! ${modelCount} modelli disponibili.`);
        setApiTestSuccess(true);
      } else if (response.status === 401 || response.status === 403) {
        setApiTestMessage('❌ API Key non valida o senza permessi');
      } else if (response.status === 429) {
        setApiTestMessage('⚠️ Limite di richieste raggiunto. Riprova tra un minuto.');
      } else {
        setApiTestMessage('❌ Errore: ' + response.status + ' ' + response.statusText);
      }
    } catch (error) {
      setApiTestMessage('❌ Errore di connessione: ' + (error instanceof Error ? error.message : 'Sconosciuto'));
    } finally {
      setApiTestLoading(false);
    }
  };

  // --- AUTH SCREEN ---
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 bg-slate-900/50 backdrop-blur-sm min-h-[600px]">
         <div className="bg-black p-10 rounded-[2rem] shadow-2xl max-w-md w-full border-2 border-red-900 text-center relative overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -mt-20 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="w-24 h-24 bg-red-950 text-red-500 border-2 border-red-800 rounded-full flex items-center justify-center mx-auto mb-6 relative z-10 shadow-[0_0_30px_rgba(220,38,38,0.3)]">
               <ShieldAlert size={40} strokeWidth={2.5} className="animate-pulse" />
            </div>
            <h3 className="text-2xl font-black text-white mb-3 tracking-tight">Area Protetta</h3>
            <p className="text-gray-400 font-medium leading-relaxed mb-8 px-2">
               Accesso limitato alla gestione credenziali e log di sistema.
            </p>
            <form onSubmit={handleLogin} className="relative z-10">
               <div className="relative mb-6">
                  <input
                     type="password"
                     className={`w-full py-4 px-6 rounded-2xl border-2 ${
                        error 
                        ? 'border-red-500 bg-red-950 text-white placeholder:text-red-300' 
                        : 'border-gray-700 bg-gray-900 text-white placeholder:text-gray-500 focus:border-red-500 focus:ring-4 focus:ring-red-900/30'
                     } outline-none transition-all text-center text-lg font-bold tracking-widest shadow-inner`}
                     placeholder="PASSWORD"
                     value={password}
                     onChange={(e) => setPassword(e.target.value)}
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                     <Key size={20} />
                  </div>
               </div>
               <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl font-bold text-white bg-red-600 hover:bg-red-500 transition-all shadow-lg shadow-red-900/40 hover:scale-[1.02] active:scale-95"
               >
                  Sblocca Console
               </button>
            </form>
         </div>
      </div>
    );
  }

  // --- SUB TABS NAVIGATION ---
  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden relative">
      
      {/* RESET MODAL */}
      {showResetModal && (
         <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border-4 border-red-600">
               <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-black text-red-600 flex items-center gap-2 uppercase tracking-wide">
                     <AlertTriangle size={24} /> Reset Operativo
                  </h3>
                  <button onClick={() => { setShowResetModal(false); setResetPassword(''); setResetError(''); }}><X className="text-slate-400 hover:text-slate-600"/></button>
               </div>
               <p className="text-slate-600 text-sm font-bold mb-4">
                  ATTENZIONE: Questa operazione cancellerà tutti i dati operativi (ticket, messaggi, blocchi, turni) ma MANTERRÀ utenti e configurazioni.
               </p>
               <input 
                  type="password" 
                  className="w-full p-3 border-2 border-red-200 rounded-xl outline-none focus:border-red-600 bg-red-50 text-center font-bold"
                  placeholder="Master Admin Password"
                  value={resetPassword}
                  onChange={e => setResetPassword(e.target.value)}
                  autoFocus
               />
               {resetError && <p className="text-red-600 text-xs font-bold mt-2 text-center">{resetError}</p>}
               <button 
                  onClick={handleHardReset}
                  className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-xl mt-4 uppercase tracking-widest shadow-lg active:scale-95 transition-transform"
               >
                  Conferma Reset
               </button>
            </div>
         </div>
      )}

      {/* SECURITY HEADER */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center shrink-0">
         <div className="flex gap-2 flex-wrap">
            <button 
               onClick={() => setSubTab('users')}
               className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-all ${subTab === 'users' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'text-slate-500 hover:bg-slate-50'}`}
            >
               <Users size={18}/> Gestione Utenti
            </button>
            <button 
               onClick={() => setSubTab('audit')}
               className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-all ${subTab === 'audit' ? 'bg-purple-50 text-purple-600 border border-purple-100' : 'text-slate-500 hover:bg-slate-50'}`}
            >
               <FileText size={18}/> Audit Log & Report
            </button>
            <button 
               onClick={() => setSubTab('api')}
               className={`px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-all ${subTab === 'api' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'text-slate-500 hover:bg-slate-50'}`}
            >
               <Settings size={18}/> API & Gemini
            </button>
         </div>
         <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-bold text-green-600 bg-green-50 px-3 py-1.5 rounded-full border border-green-200">
               <ShieldAlert size={14}/> Console Attiva
            </div>
            {/* RESET BUTTON IN HEADER */}
            <button 
               onClick={() => setShowResetModal(true)}
               className="flex items-center gap-2 text-xs font-black text-white bg-red-600 px-3 py-1.5 rounded-lg border border-red-700 hover:bg-red-700 uppercase tracking-wider shadow-sm transition-all"
            >
               <RefreshCw size={12}/> Reset Dati
            </button>
         </div>
      </div>

      {/* --- CONTENT AREA --- */}
      <div className="flex-1 overflow-y-auto p-6 relative">
         
         {subTab === 'users' && (
            <SecurityUsers 
               users={users} 
               setUsers={setUsers} 
               securityPassword={securityPassword} 
               setSecurityPassword={setSecurityPassword}
            />
         )}

         {subTab === 'audit' && (
            <SecurityAudit 
               logs={logs} 
               users={users} 
            />
         )}

         {subTab === 'api' && (
           <div className="space-y-6 max-w-2xl">
             {/* API Key Section */}
             <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
               <div className="flex items-center gap-3 mb-4">
                 <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                   <Key size={24} />
                 </div>
                 <div>
                   <h3 className="font-black text-slate-800 text-lg">Google Gemini API Key</h3>
                   <p className="text-xs text-slate-500">Configurazione sicura della chiave API per IA</p>
                 </div>
               </div>

               <div className="relative mb-4">
                 <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-2">Incolla la tua API Key qui:</label>
                 <div className="relative">
                   <input 
                     type={showApiKey ? "text" : "password"} 
                     value={apiKey} 
                     onChange={handleApiKeyChange}
                     placeholder="sk-..." 
                     className="w-full p-4 pr-12 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-all font-mono text-slate-900"
                   />
                   <button 
                     onClick={() => setShowApiKey(!showApiKey)} 
                     className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-2"
                   >
                     {showApiKey ? <EyeOff size={20}/> : <Eye size={20}/>}
                   </button>
                 </div>
                 <p className="text-[11px] text-slate-500 mt-2">
                   📌 Ottieni la tua key da: <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline">Google AI Studio</a>
                 </p>
               </div>

               {/* Test Button */}
               <button 
                 onClick={handleTestApi}
                 disabled={apiTestLoading}
                 className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-400 text-white font-bold rounded-lg transition-all active:scale-95 flex items-center justify-center gap-2"
               >
                 {apiTestLoading ? (
                   <>
                     <RefreshCw size={16} className="animate-spin" />
                     Test in corso...
                   </>
                 ) : (
                   <>
                     <ShieldAlert size={16} />
                     Testa Connessione API
                   </>
                 )}
               </button>

               {/* Test Message */}
               {apiTestMessage && (
                 <div className={`mt-3 p-3 rounded-lg text-sm font-bold flex items-center gap-2 ${
                   apiTestSuccess 
                     ? 'bg-green-50 text-green-700 border border-green-200' 
                     : 'bg-red-50 text-red-700 border border-red-200'
                 }`}>
                   {apiTestSuccess ? <CheckCircle size={16}/> : <AlertTriangle size={16}/>}
                   {apiTestMessage}
                 </div>
               )}
             </div>

             {/* Gemini Model Selection */}
             <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
               <div className="flex items-center gap-3 mb-4">
                 <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                   <Settings size={24} />
                 </div>
                 <div>
                   <h3 className="font-black text-slate-800 text-lg">Selezione Modello Gemini</h3>
                   <p className="text-xs text-slate-500">Scegli la versione di IA preferita (aggiornata dinamicamente)</p>
                 </div>
               </div>

               <div className="space-y-2">
                 {AVAILABLE_GEMINI_MODELS.map((model) => (
                   <div key={model.id} className="relative">
                     <input
                       type="radio"
                       id={model.id}
                       name="gemini-model"
                       value={model.id}
                       checked={geminiModel === model.id}
                       onChange={(e) => handleGeminiModelChange(e.target.value)}
                       className="hidden"
                     />
                     <label 
                       htmlFor={model.id}
                       className={`block p-4 rounded-xl border-2 cursor-pointer transition-all ${
                         geminiModel === model.id
                           ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-200'
                           : 'bg-slate-50 border-slate-200 hover:border-emerald-200'
                       }`}
                     >
                       <div className="flex items-center gap-3">
                         <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                           geminiModel === model.id
                             ? 'bg-emerald-600 border-emerald-600'
                             : 'border-slate-300'
                         }`}>
                           {geminiModel === model.id && (
                             <div className="w-2 h-2 bg-white rounded-full"></div>
                           )}
                         </div>
                         <div className="flex-1">
                           <p className="font-bold text-slate-800">{model.label}</p>
                           <p className="text-xs text-slate-500">{model.id}</p>
                         </div>
                         {model.stable ? (
                           <span className="px-2 py-1 bg-green-100 text-green-700 text-[10px] font-black rounded uppercase">Stabile</span>
                         ) : (
                           <span className="px-2 py-1 bg-orange-100 text-orange-700 text-[10px] font-black rounded uppercase">Preview</span>
                         )}
                       </div>
                     </label>
                   </div>
                 ))}
               </div>

               <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                 <p className="text-xs text-blue-700 font-bold flex items-center gap-2">
                   <AlertTriangle size={14}/>
                   Modello selezionato: <span className="font-mono text-blue-900">{geminiModel}</span>
                 </p>
                 <p className="text-[11px] text-blue-600 mt-2">
                   💡 Il codice si adatta automaticamente ai nuovi modelli. Aggiorna questa pagina per applicare le modifiche.
                 </p>
               </div>
             </div>
           </div>
         )}

      </div>
    </div>
  );
};

export default SecurityTab;
