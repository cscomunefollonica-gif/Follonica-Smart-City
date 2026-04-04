
import React, { useState } from 'react';
import { Info, Code, Server, Shield, Activity, CheckCircle, XCircle, Cpu, Play, Terminal } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

const InfoTab: React.FC = () => {
  const [testStatus, setTestStatus] = useState<'idle' | 'running' | 'success' | 'error'>('idle');
  const [logs, setLogs] = useState<{msg: string, type: 'info'|'success'|'error'}[]>([]);

  const addLog = (msg: string, type: 'info'|'success'|'error' = 'info') => {
     setLogs(prev => [...prev, { msg, type }]);
  };

  const handleClearUserCache = () => {
    const confirmed = window.confirm(
      "Svuotare cache utenti su questo dispositivo?\n\n" +
      "Verranno cancellati:\n" +
      "- utenti locali\n" +
      "- sessione locale\n\n" +
      "Poi l'app si ricaricherà e risincronizzerà da Supabase."
    );
    if (!confirmed) return;

    localStorage.removeItem('follonica_users');
    localStorage.removeItem('follonica_session_user');
    window.location.reload();
  };

  const runDiagnostics = async () => {
     setTestStatus('running');
     setLogs([]);
     
     try {
        // 1. SYSTEM CHECK
        addLog("Inizializzazione diagnostica...", 'info');
        await new Promise(r => setTimeout(r, 500)); // UX delay

        // 2. STORAGE CHECK
        addLog("Controllo integrità Database Locale...", 'info');
        if (!window.localStorage) throw new Error("LocalStorage non disponibile o disabilitato.");
        
        try {
           const tasks = localStorage.getItem('follonica_tasks');
           if (tasks) JSON.parse(tasks);
           const users = localStorage.getItem('follonica_users'); 
           if (users) JSON.parse(users);
           addLog("Database Locale: OK (Integrità verificata)", 'success');
        } catch (e) {
           throw new Error("Corruzione dati rilevata nel LocalStorage.");
        }
        await new Promise(r => setTimeout(r, 500));

        // 3. SENSORS CHECK
        addLog("Verifica sottosistema Geolocalizzazione...", 'info');
        if (!navigator.geolocation) {
           throw new Error("Modulo GPS non rilevato nel browser.");
        }
        addLog("Sensori GPS: Disponibili", 'success');
        await new Promise(r => setTimeout(r, 500));

        // 4. AI CONNECTION CHECK
        addLog("Verifica configurazione API Gemini...", 'info');
        try {
           // Get API Key: localStorage (user-set) or environment variable
           const userApiKey = localStorage.getItem('follonica_api_key');
           const envApiKey = import.meta.env.VITE_API_KEY;
           const apiKey = (userApiKey && userApiKey.trim() !== '') ? userApiKey : envApiKey;
           
           if (!apiKey || apiKey.trim() === '') {
              throw new Error("Nessuna API Key configurata. Vai nel Profilo > Chiave API AI e inseriscila.");
           }
           
           // Test basic API connectivity without calling a model
           const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
              headers: { 'x-goog-api-key': apiKey }
           });
           
           if (response.status === 401 || response.status === 403) {
              throw new Error("Errore Autenticazione AI: API Key non valida o senza permessi.");
           }
           
           if (response.ok) {
              addLog("Connessione AI: Stabilita (Server Online)", 'success');
           } else {
              throw new Error(`HTTP ${response.status}: ${response.statusText}`);
           }
        } catch (e: any) {
           // Differentiate errors
           if (e.message?.includes('configurata')) throw new Error(e.message);
           if (e.message?.includes('Autenticazione')) throw new Error(e.message);
           if (e.message?.includes('fetch')) throw new Error("Errore Network: Impossibile raggiungere i server Google.");
           throw new Error(`Errore AI Generico: ${e.message}`);
        }

        // FINISH
        addLog("DIAGNOSTICA COMPLETATA: SISTEMA OPERATIVO AL 100%", 'success');
        setTestStatus('success');

     } catch (err: any) {
        addLog(`ERRORE CRITICO: ${err.message}`, 'error');
        setTestStatus('error');
     }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-10">
      
      {/* HEADER */}
      <div className="flex items-center gap-6 pb-6 border-b border-slate-100">
         <div className="w-20 h-20 bg-slate-900 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-xl">
            CW
         </div>
         <div>
            <h2 className="text-2xl font-bold text-slate-800">ComuneWork</h2>
            <p className="text-slate-500 font-medium">Piattaforma Gestionale Manutenzioni & Civile</p>
            <div className="flex items-center gap-3 mt-2">
               <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-mono">v2.4.0 (Stable)</span>
               <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">Secure Build</span>
            </div>
         </div>
      </div>

      {/* TECH SPECS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
         <div className="p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors group">
            <h4 className="font-bold text-slate-700 mb-1 flex items-center gap-2 group-hover:text-blue-600 transition-colors"><Code size={16}/> Stack Tecnologico</h4>
            <p className="text-xs text-slate-500">React 19, TailwindCSS, Lucide Icons, Google Gemini AI SDK.</p>
         </div>
         <div className="p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors group">
            <h4 className="font-bold text-slate-700 mb-1 flex items-center gap-2 group-hover:text-blue-600 transition-colors"><Server size={16}/> Backend</h4>
            <p className="text-xs text-slate-500">Serverless Architecture, Local-First Sync, Realtime Simulation.</p>
         </div>
         <div className="p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors group">
            <h4 className="font-bold text-slate-700 mb-1 flex items-center gap-2 group-hover:text-blue-600 transition-colors"><Shield size={16}/> Sicurezza</h4>
            <p className="text-xs text-slate-500">RBAC (Role-Based Access), Local Encryption, HTTPS Standard.</p>
         </div>
      </div>

      {/* DIAGNOSTIC SECTION (NEW) */}
      <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
         <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
               <Activity className="text-blue-600" size={20}/> Diagnostica di Sistema
            </h3>
            <button 
               onClick={runDiagnostics}
               disabled={testStatus === 'running'}
               className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all ${
                  testStatus === 'running' 
                  ? 'bg-slate-200 text-slate-400 cursor-wait' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md active:scale-95'
               }`}
            >
               {testStatus === 'running' ? <Cpu size={14} className="animate-spin"/> : <Play size={14}/>}
               {testStatus === 'running' ? 'Test in corso...' : 'Esegui Test Integrità'}
            </button>
         </div>
         
         {/* CONSOLE OUTPUT */}
         <div className="bg-slate-900 p-6 min-h-[200px] font-mono text-xs overflow-y-auto">
            {logs.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-full text-slate-600 gap-2 py-8">
                  <Terminal size={32} className="opacity-50"/>
                  <p>Console pronta. Avvia il test per controllare i componenti.</p>
               </div>
            ) : (
               <div className="space-y-2">
                  {logs.map((log, idx) => (
                     <div key={idx} className={`flex items-start gap-3 animate-in slide-in-from-left-2 duration-300 ${
                        log.type === 'error' ? 'text-red-400' : 
                        log.type === 'success' ? 'text-green-400' : 'text-slate-300'
                     }`}>
                        <span className="shrink-0 mt-0.5">
                           {log.type === 'error' ? <XCircle size={14}/> : 
                            log.type === 'success' ? <CheckCircle size={14}/> : 
                            <span className="block w-3.5 h-3.5 border-l-2 border-b-2 border-slate-600 mr-1"></span>}
                        </span>
                        <span>{log.msg}</span>
                     </div>
                  ))}
                  {testStatus === 'running' && (
                     <div className="h-4 w-2 bg-blue-500 animate-pulse mt-2"></div>
                  )}
               </div>
            )}
         </div>
      </div>

      <div className="border border-slate-200 rounded-2xl p-4 bg-white flex flex-col md:flex-row md:items-center md:justify-between gap-3">
         <div>
            <h3 className="font-bold text-slate-800">Manutenzione Cache</h3>
            <p className="text-xs text-slate-500">
              Se gli operatori non compaiono, forza una risincronizzazione utenti da Supabase.
            </p>
         </div>
         <button
            onClick={handleClearUserCache}
            className="px-4 py-2 rounded-lg text-sm font-bold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition-colors"
         >
            Svuota Cache Utenti
         </button>
      </div>

      <div className="text-center pt-4 opacity-50">
         <p className="text-[10px] text-slate-400">
            &copy; 2024 ComuneWork Solutions. All rights reserved.
         </p>
      </div>

    </div>
  );
};

export default InfoTab;
