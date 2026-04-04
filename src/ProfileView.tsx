
import React, { useState, useEffect } from 'react';
import { LogOut, RefreshCw, Key, Shield, Sliders, ChevronRight, Eye, EyeOff, CheckCircle, Wifi, Briefcase, Plus, Trash2, Tag, Users, AlertTriangle, FileText, History, Clock, Send, Database, HardHat, Phone } from 'lucide-react';
import { User, Task, TaskOrigin, Personnel, Qualification, Role } from './types';
import { operationalReset, factoryReset, reloadPageClean, diagnosticStorageLog } from './utils/storageCleanup';
import { generateUUID } from './utils/uuid';

interface MenuButtonProps {
  icon: any;
  label: string;
  desc: string;
  onClick: () => void;
  color?: string;
}

const MenuButton = ({ icon: Icon, label, desc, onClick, color = "blue" }: MenuButtonProps) => (
  <button 
    onClick={onClick}
    className="w-full bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:bg-slate-50 transition-all active:scale-[0.98]"
  >
     <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color === 'red' ? 'bg-red-100 text-red-600' : color === 'green' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}>
        <Icon size={24} />
     </div>
     <div className="flex-1 text-left">
        <h3 className="font-bold text-slate-800">{label}</h3>
        <p className="text-xs text-slate-500">{desc}</p>
     </div>
     <ChevronRight size={20} className="text-slate-300" />
  </button>
);

interface SectionWrapperProps {
  children?: React.ReactNode;
  title: string;
  onBack: () => void;
}

const SectionWrapper = ({ children, title, onBack }: SectionWrapperProps) => (
   <div className="h-full flex flex-col bg-slate-50">
      <div className="p-4 bg-white shadow-sm shrink-0 flex items-center gap-2 z-10 sticky top-0">
         <button onClick={onBack} className="p-2 bg-slate-100 rounded-full shadow-sm text-slate-600 active:scale-95 transition-transform">
            <ChevronRight className="rotate-180" size={20}/>
         </button>
         <h2 className="text-xl font-bold text-slate-800">{title}</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-4 pb-32 custom-scrollbar">
         {children}
      </div>
   </div>
);

interface ProfileViewProps {
  currentUser: User;
  users?: User[];
  onLogout: () => void;
  onUpdateUser?: (user: User) => void;
  onNavigate?: (tab: any) => void;
  tasks?: Task[];
  municipalWorkers?: Personnel[];
  setMunicipalWorkers?: (workers: Personnel[]) => void;
  qualifications?: Qualification[];
}

const ProfileView = ({
  currentUser,
  users = [],
  onLogout,
  onUpdateUser,
  onNavigate,
  tasks = [],
  municipalWorkers = [],
  setMunicipalWorkers,
  qualifications = []
}: ProfileViewProps) => {
  const [activeSection, setActiveSection] = useState<'menu' | 'security' | 'customization' | 'history'>('menu');
  
  // FIXED: Load API key from storage
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('follonica_api_key') || '');
  const [apiKeyTestLoading, setApiKeyTestLoading] = useState(false);
  const [apiKeyTestMessage, setApiKeyTestMessage] = useState('');
  const [apiKeyTestSuccess, setApiKeyTestSuccess] = useState(false);
  
  const [showKey, setShowKey] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Security State
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState(false);
  
  // Customization State
  const [customSectors, setCustomSectors] = useState([
     { id: '1', name: 'Verde Pubblico' }, { id: '2', name: 'Illuminazione' }
  ]);
  const [newSectorName, setNewSectorName] = useState('');

  const [customQuals, setCustomQuals] = useState([
     { id: '1', name: 'Operaio Specializzato' }, { id: '2', name: 'Caposquadra' }
  ]);
  const [newQualName, setNewQualName] = useState('');

  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerPhone, setNewWorkerPhone] = useState('');
  const [newWorkerQual, setNewWorkerQual] = useState('');

  const [customTypes, setCustomTypes] = useState([
     { id: '1', name: 'Manutenzione Ordinaria' }, { id: '2', name: 'Guasto Improvviso' }
  ]);
  const [newTypeName, setNewTypeName] = useState('');

  const inferredWorkersFromUsers: Personnel[] = users
    .filter((user) => user.role === Role.OPERATOR)
    .map((user) => ({
      id: user.id,
      name: user.name,
      role: 'Operatore',
      phone: undefined
    }));

  const workersForList = municipalWorkers;

  useEffect(() => {
     const handleStatusChange = () => setIsOnline(navigator.onLine);
     window.addEventListener('online', handleStatusChange);
     window.addEventListener('offline', handleStatusChange);
     return () => {
       window.removeEventListener('online', handleStatusChange);
       window.removeEventListener('offline', handleStatusChange);
     };
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
       setIsRefreshing(false);
       window.location.reload();
    }, 1000);
  };

  // RESET OPERATIVO: Cancella solo dati operativi (tasks, messages, shifts)
  // Mantiene: utenti, impostazioni, API Key, preferenze
  const handleOperationalReset = () => {
     // Primo livello di conferma
     const confirmReset = window.confirm(
        '⚠️ SVUOTA DATI OPERATIVI\n\n' +
        'Verranno cancellati:\n' +
        '• Tutti gli interventi (tasks)\n' +
        '• Tutti i messaggi\n' +
        '• Tutti i turni (shifts)\n' +
        '• Tutti i blocchi stradali\n\n' +
        'Verranno MANTENUTI:\n' +
        '• Utenti e account\n' +
        '• Impostazioni\n' +
        '• API Key\n' +
        '• Preferenze personali\n\n' +
        'Vuoi continuare?'
     );

     if (!confirmReset) return;

     // Secondo livello: doppia conferma
     const finalConfirm = window.confirm(
        '🔴 ATTENZIONE - ULTIMA CONFERMA\n\n' +
        'Questa azione NON può essere annullata.\n' +
        'I dati verranno cancellati PERMANENTEMENTE.\n\n' +
        'Sei COMPLETAMENTE sicuro?'
     );

     if (!finalConfirm) return;

     try {
        // Log diagnostico prima del reset
        console.log('%c📊 Stato storage prima del reset:', 'color: #1a7f7e; font-weight: bold;');
        diagnosticStorageLog();

        // Esegui il reset operativo
        const result = operationalReset();
        console.log('%c✅ Reset operativo completato:', 'color: #51cf66; font-weight: bold;', result);

        // Alert di successo
        alert('✅ DATI OPERATIVI CANCELLATI\n\nL\'app si ricaricherà con i dati puliti.');

        // Ricarica la pagina
        reloadPageClean(800);
     } catch (error) {
        console.error('❌ Errore durante il reset operativo:', error);
        alert('❌ ERRORE: Il reset non è riuscito. Controlla la console per dettagli.');
     }
  };

  // RESET FABBRICA: Cancella TUTTO
  // Ripristina l'app allo stato iniziale completamente vuota
  const handleFactoryReset = () => {
     // Primo livello di conferma
     const confirmReset = window.confirm(
        '🔴 RESET DI FABBRICA - ATTENZIONE\n\n' +
        'Verranno cancellati COMPLETAMENTE:\n' +
        '• Tutti gli interventi (tasks)\n' +
        '• Tutti i messaggi\n' +
        '• Tutti i turni\n' +
        '• Tutti i blocchi stradali\n' +
        '• UTENTI e account\n' +
        '• IMPOSTAZIONI\n' +
        '• API Key\n' +
        '• Tutte le preferenze\n\n' +
        'L\'app tornerà COMPLETAMENTE VUOTA.\n\n' +
        'Vuoi continuare?'
     );

     if (!confirmReset) return;

     // Secondo livello: doppia conferma
     const secondConfirm = window.confirm(
        '⚠️ CONFERMA DOPPIA\n\n' +
        'Stai per cancellare TUTTO.\n' +
        'NON sarà possibile recuperare i dati.\n\n' +
        'Scrivi "RESET" per confermare:'
     );

     if (!secondConfirm) return;

     // Terzo livello: inserimento testo per sicurezza estrema
     const textConfirm = prompt(
        '🔒 CONFERMA FINALE - SICUREZZA ESTREMA\n\n' +
        'Scrivi "RESET FABBRICA" (maiuscolo esatto) per procedere:\n\n' +
        'Questa è l\'ultima chance per annullare!'
     );

     if (textConfirm?.toUpperCase() !== 'RESET FABBRICA') {
        alert('❌ Testo non corretto. Reset annullato.');
        return;
     }

     try {
        // Log diagnostico prima del reset totale
        console.log('%c📊 Stato storage prima del factory reset:', 'color: #d92550; font-weight: bold;');
        diagnosticStorageLog();

        // Esegui il factory reset
        const result = factoryReset();
        console.log('%c🧹 Factory reset completato:', 'color: #51cf66; font-weight: bold;', result);

        // Alert di successo
        alert('✅ TUTTI I DATI CANCELLATI\n\nL\'app si ricaricherà e sarà completamente vuota.');

        // Ricarica la pagina
        reloadPageClean(800);
     } catch (error) {
        console.error('❌ Errore durante il factory reset:', error);
        alert('❌ ERRORE: Il reset non è riuscito. Controlla la console per dettagli.');
     }
  };

  // FIXED: Handler to save API Key
  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
     const val = e.target.value;
     setApiKey(val);
     localStorage.setItem('follonica_api_key', val);
     // Clear test message when editing
     setApiKeyTestMessage('');
  };

  // Test API Key validity
  const handleTestApiKey = async () => {
     setApiKeyTestLoading(true);
     setApiKeyTestMessage('');
     setApiKeyTestSuccess(false);

     try {
        if (!apiKey.trim()) {
           setApiKeyTestMessage('❌ API Key non inserita');
           setApiKeyTestLoading(false);
           return;
        }

        // Test basic API connectivity with models list endpoint
        const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
           headers: { 'x-goog-api-key': apiKey }
        });

        if (response.ok) {
           const data = await response.json();
           const modelCount = data.models?.length || 0;
           setApiKeyTestMessage(`✅ API Key valida! ${modelCount} modelli disponibili.`);
           setApiKeyTestSuccess(true);
        } else if (response.status === 401 || response.status === 403) {
           setApiKeyTestMessage('❌ API Key non valida o senza permessi');
        } else if (response.status === 429) {
           setApiKeyTestMessage('⚠️ Limite di richieste raggiunto');
        } else {
           setApiKeyTestMessage('❌ Errore: ' + response.status);
        }
     } catch (error) {
        setApiKeyTestMessage('❌ Errore di connessione');
     } finally {
        setApiKeyTestLoading(false);
     }
  };

  const handleChangePassword = () => {
     setPassError('');
     setPassSuccess(false);

     if (!oldPass || !newPass) {
        setPassError('Tutti i campi sono obbligatori.');
        return;
     }
     
     if (currentUser.password && oldPass !== currentUser.password) {
        setPassError('La password attuale non è corretta.');
        return;
     }

     if (newPass.length < 4) {
        setPassError('La nuova password è troppo corta.');
        return;
     }

     if (onUpdateUser) {
        onUpdateUser({ ...currentUser, password: newPass });
        setPassSuccess(true);
        setOldPass('');
        setNewPass('');
        setTimeout(() => setPassSuccess(false), 3000);
     }
  };

  const addSector = () => { if (newSectorName.trim()) { setCustomSectors([...customSectors, { id: generateUUID(), name: newSectorName }]); setNewSectorName(''); } };
  const addQual = () => { if (newQualName.trim()) { setCustomQuals([...customQuals, { id: generateUUID(), name: newQualName }]); setNewQualName(''); } };
  const addWorker = () => {
    if (!newWorkerName.trim() || !setMunicipalWorkers) return;

    const role = newWorkerQual || 'Operatore Generico';
    const newWorker: Personnel = {
      id: generateUUID(),
      name: newWorkerName,
      role,
      phone: newWorkerPhone || undefined
    };

    setMunicipalWorkers([...workersForList, newWorker]);
    setNewWorkerName('');
    setNewWorkerPhone('');
    setNewWorkerQual('');
  };
  const addType = () => { if (newTypeName.trim()) { setCustomTypes([...customTypes, { id: generateUUID(), name: newTypeName }]); setNewTypeName(''); } };

  const removeSector = (id: string) => setCustomSectors(customSectors.filter(i => i.id !== id));
  const removeQual = (id: string) => setCustomQuals(customQuals.filter(i => i.id !== id));
  const removeWorker = (id: string) => {
    if (!setMunicipalWorkers) return;
    setMunicipalWorkers(workersForList.filter(worker => worker.id !== id));
  };
  const importWorkersFromUsers = () => {
    if (!setMunicipalWorkers || inferredWorkersFromUsers.length === 0) return;
    setMunicipalWorkers(inferredWorkersFromUsers);
  };
  const removeType = (id: string) => setCustomTypes(customTypes.filter(i => i.id !== id));

  // --- SEZIONI ---

  if (activeSection === 'history') {
     const myTasks = tasks.filter(t => 
        t.assignedTo === currentUser.id || t.createdBy === currentUser.id
     ).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

     return (
        <SectionWrapper title="Il Mio Storico" onBack={() => setActiveSection('menu')}>
           <div className="space-y-4">
              {myTasks.length === 0 && (
                 <div className="text-center p-8 text-slate-400 flex flex-col items-center gap-2 opacity-60 mt-10">
                    <History size={48}/>
                    <p className="text-sm font-medium">Nessuna attività registrata.</p>
                 </div>
              )}

              {myTasks.map(task => {
                 const isReport = task.origin === TaskOrigin.AUTONOMOUS && task.createdBy === currentUser.id;
                 
                 return (
                    <div key={task.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 relative overflow-hidden">
                       <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${isReport ? 'bg-orange-400' : 'bg-blue-500'}`}></div>
                       
                       <div className="pl-3">
                          <div className="flex justify-between items-start mb-2">
                             <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${isReport ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'}`}>
                                {isReport ? 'Segnalazione Inviata' : 'Lavoro Assegnato'}
                             </span>
                             <span className="text-[10px] font-mono text-slate-400">#{task.id.slice(-4)}</span>
                          </div>
                          
                          <h3 className="font-bold text-slate-800 leading-tight mb-1">{task.title}</h3>
                          <p className="text-xs text-slate-500 line-clamp-1 mb-3">{task.location.label}</p>
                          
                          <div className="pt-3 border-t border-slate-50 grid grid-cols-2 gap-2">
                             <div>
                                <span className="text-[9px] text-slate-400 uppercase font-bold block flex items-center gap-1"><Clock size={10}/> Creazione</span>
                                <span className="text-xs font-mono font-medium text-slate-600">{new Date(task.createdAt).toLocaleString()}</span>
                             </div>
                             <div>
                                <span className="text-[9px] text-slate-400 uppercase font-bold block flex items-center gap-1"><Send size={10}/> {isReport ? 'Invio' : 'Assegnazione'}</span>
                                <span className="text-xs font-mono font-medium text-slate-600">{new Date(task.createdAt).toLocaleString()}</span>
                             </div>
                          </div>
                       </div>
                    </div>
                 )
              })}
           </div>
        </SectionWrapper>
     );
  }

  if (activeSection === 'security') {
     return (
        <SectionWrapper title="Sicurezza" onBack={() => setActiveSection('menu')}>
           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
              <h3 className="font-bold text-slate-700 mb-2">Cambio Password</h3>
              <input type="password" placeholder="Password Attuale" className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-blue-500 text-slate-900" value={oldPass} onChange={e => setOldPass(e.target.value)} />
              <input type="password" placeholder="Nuova Password" className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-blue-500 text-slate-900" value={newPass} onChange={e => setNewPass(e.target.value)} />
              {passError && <p className="text-red-500 text-sm font-bold">{passError}</p>}
              {passSuccess && <p className="text-green-600 text-sm font-bold flex items-center gap-2"><CheckCircle size={16}/> Password aggiornata!</p>}
              <button onClick={handleChangePassword} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl mt-4 hover:bg-blue-700 transition-colors">Aggiorna Credenziali</button>
           </div>
        </SectionWrapper>
     );
  }

  if (activeSection === 'customization') {
      return (
        <SectionWrapper title="Personalizzazione" onBack={() => setActiveSection('menu')}>
           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6">
              <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><div className="p-1 bg-blue-100 text-blue-600 rounded"><Briefcase size={16}/></div> Settori Intervento</h3>
              <div className="flex gap-2 mb-4">
                 <input placeholder="Nuovo settore..." className="flex-1 p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-blue-500 text-sm text-slate-900" value={newSectorName} onChange={e => setNewSectorName(e.target.value)} />
                 <button onClick={addSector} className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700"><Plus/></button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                 {customSectors.map(s => (
                    <div key={s.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-transparent hover:border-blue-200 transition-colors">
                       <span className="text-sm font-bold text-slate-700">{s.name}</span>
                       <button onClick={() => removeSector(s.id)} className="text-slate-400 hover:text-red-500 bg-white p-1 rounded-md shadow-sm"><Trash2 size={14}/></button>
                    </div>
                 ))}
              </div>
           </div>

           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6">
              <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><div className="p-1 bg-emerald-100 text-emerald-600 rounded"><Users size={16}/></div> Qualifiche Staff</h3>
              <div className="flex gap-2 mb-4">
                 <input placeholder="Nuova qualifica..." className="flex-1 p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 text-sm text-slate-900" value={newQualName} onChange={e => setNewQualName(e.target.value)} />
                 <button onClick={addQual} className="bg-emerald-600 text-white p-3 rounded-xl hover:bg-emerald-700"><Plus/></button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                 {customQuals.map(q => (
                    <div key={q.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-transparent hover:border-emerald-200 transition-colors">
                       <span className="text-sm font-bold text-slate-700">{q.name}</span>
                       <button onClick={() => removeQual(q.id)} className="text-slate-400 hover:text-red-500 bg-white p-1 rounded-md shadow-sm"><Trash2 size={14}/></button>
                    </div>
                 ))}
              </div>
           </div>

           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                 <h3 className="font-bold text-slate-700 flex items-center gap-2"><div className="p-1 bg-indigo-100 text-indigo-600 rounded"><HardHat size={16}/></div> Operatori</h3>
                 <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold">{workersForList.length}</span>
              </div>

              {municipalWorkers.length === 0 && inferredWorkersFromUsers.length > 0 && setMunicipalWorkers && (
                 <div className="mb-4 p-3 rounded-xl border border-amber-200 bg-amber-50 flex items-start justify-between gap-3">
                    <p className="text-xs font-semibold text-amber-800">
                       Ho trovato operatori negli account utente. Puoi importarli qui con un tocco.
                    </p>
                    <button
                       onClick={importWorkersFromUsers}
                       className="shrink-0 px-3 py-2 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 hover:bg-amber-200 transition-colors"
                    >
                       Importa
                    </button>
                 </div>
              )}

              <div className="space-y-2 mb-4">
                 <input
                    placeholder="Nome Cognome"
                    className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-indigo-500 text-sm text-slate-900"
                    value={newWorkerName}
                    onChange={e => setNewWorkerName(e.target.value)}
                 />
                 <input
                    placeholder="Telefono"
                    className="w-full p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-indigo-500 text-sm text-slate-900"
                    value={newWorkerPhone}
                    onChange={e => setNewWorkerPhone(e.target.value)}
                 />
                 <div className="flex gap-2">
                    <select
                       value={newWorkerQual}
                       onChange={e => setNewWorkerQual(e.target.value)}
                       className="flex-1 p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-indigo-500 text-sm text-slate-900"
                    >
                       <option value="">Qualifica operatore</option>
                       {qualifications.map(qualification => (
                          <option key={qualification.id} value={qualification.name}>{qualification.name}</option>
                       ))}
                    </select>
                    <button onClick={addWorker} className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700"><Plus/></button>
                 </div>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                 {workersForList.map(worker => (
                    <div key={worker.id} className="flex justify-between items-center gap-3 p-3 bg-slate-50 rounded-xl border border-transparent hover:border-indigo-200 transition-colors">
                       <div className="min-w-0">
                          <span className="text-sm font-bold text-slate-700 block truncate">{worker.name}</span>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                             <span className="font-semibold uppercase">{worker.role}</span>
                             {worker.phone && <span className="flex items-center gap-1"><Phone size={11}/> {worker.phone}</span>}
                          </div>
                       </div>
                       {setMunicipalWorkers && (
                          <button onClick={() => removeWorker(worker.id)} className="text-slate-400 hover:text-red-500 bg-white p-1 rounded-md shadow-sm"><Trash2 size={14}/></button>
                       )}
                    </div>
                 ))}
              </div>
           </div>

           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6">
              <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><div className="p-1 bg-orange-100 text-orange-600 rounded"><Tag size={16}/></div> Tipologie Lavoro</h3>
              <div className="flex gap-2 mb-4">
                 <input placeholder="Nuova tipologia..." className="flex-1 p-3 bg-slate-50 rounded-xl border border-slate-200 outline-none focus:border-orange-500 text-sm text-slate-900" value={newTypeName} onChange={e => setNewTypeName(e.target.value)} />
                 <button onClick={addType} className="bg-orange-500 text-white p-3 rounded-xl hover:bg-orange-600"><Plus/></button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                 {customTypes.map(t => (
                    <div key={t.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-transparent hover:border-orange-200 transition-colors">
                       <span className="text-sm font-bold text-slate-700">{t.name}</span>
                       <button onClick={() => removeType(t.id)} className="text-slate-400 hover:text-red-500 bg-white p-1 rounded-md shadow-sm"><Trash2 size={14}/></button>
                    </div>
                 ))}
              </div>
           </div>
        </SectionWrapper>
      );
  }

  // --- MENU VIEW (DEFAULT) ---

  return (
    <div className="h-full bg-slate-50 flex flex-col">
      <div className="bg-white p-6 pb-8 rounded-b-[2.5rem] shadow-sm border-b border-slate-100 shrink-0">
         <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Il Mio Profilo</h1>
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-2 py-1 rounded">v2.5 (Fix Reset)</span>
                <button onClick={onLogout} className="bg-red-50 text-red-600 p-2 rounded-xl hover:bg-red-100 transition-colors" title="Disconnetti"><LogOut size={24} /></button>
            </div>
         </div>
         <div className="flex items-center gap-4">
            <div className="relative">
               <img src={currentUser.avatar} alt="Profile" className="w-20 h-20 rounded-2xl object-cover shadow-lg border-4 border-white" />
               <div className={`absolute -bottom-2 -right-2 p-1.5 rounded-lg border-2 border-white ${isOnline ? 'bg-green-500' : 'bg-red-500'}`}><Wifi size={12} className="text-white" /></div>
            </div>
            <div>
               <h2 className="text-xl font-bold text-slate-800 leading-none">{currentUser.name}</h2>
               <span className="inline-block mt-2 px-3 py-1 bg-blue-100 text-blue-700 text-xs font-black rounded-lg uppercase tracking-wider">{currentUser.role}</span>
            </div>
         </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 -mt-4 relative z-10 pb-32 custom-scrollbar">
         <MenuButton icon={History} label="Storico Attività" desc="Visualizza interventi e segnalazioni" color="blue" onClick={() => setActiveSection('history')} />
         <MenuButton icon={RefreshCw} label={isRefreshing ? "Aggiornamento..." : "Aggiorna App"} desc="Ricarica i dati e ripristina la connessione" color="green" onClick={handleRefresh} />
         
         <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-3"><div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><Key size={20} /></div><h3 className="font-bold text-slate-800">Chiave API AI</h3></div>
            <div className="relative mb-3">
               <input 
                  type={showKey ? "text" : "password"} 
                  value={apiKey} 
                  onChange={handleApiKeyChange}
                  placeholder="Incolla qui la tua API Key..." 
                  className="w-full p-3 pr-12 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-all font-mono text-slate-900"
               />
               <button onClick={() => setShowKey(!showKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1">{showKey ? <EyeOff size={18}/> : <Eye size={18}/>}</button>
            </div>
            
            {/* API Key Status and Test Button */}
            <div className="flex gap-2 mb-2">
               <button 
                  onClick={handleTestApiKey}
                  disabled={apiKeyTestLoading || !apiKey.trim()}
                  className="flex-1 py-2 px-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white text-sm font-bold rounded-lg transition-all active:scale-95 flex items-center justify-center gap-2"
               >
                  {apiKeyTestLoading ? (
                     <>
                        <RefreshCw size={14} className="animate-spin" />
                        Test...
                     </>
                  ) : (
                     <>
                        <CheckCircle size={14} />
                        Testa API
                     </>
                  )}
               </button>
               {apiKey.trim() && (
                  <div className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center ${
                     apiKeyTestSuccess 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-blue-100 text-blue-700'
                  }`}>
                     {apiKeyTestSuccess ? '✅ Salvata' : apiKey.length > 20 ? '💾 Memorizzata' : '⏳ In attesa'}
                  </div>
               )}
            </div>

            {/* Test Message */}
            {apiKeyTestMessage && (
               <div className={`p-2 rounded-lg text-xs font-bold text-center ${
                  apiKeyTestSuccess 
                     ? 'bg-green-50 text-green-700 border border-green-200' 
                     : 'bg-red-50 text-red-700 border border-red-200'
               }`}>
                  {apiKeyTestMessage}
               </div>
            )}
         </div>

         <MenuButton icon={Shield} label="Sicurezza Account" desc="Modifica password e permessi" onClick={() => setActiveSection('security')} />
         <MenuButton icon={Sliders} label="Personalizzazione" desc="Gestisci tipologie e settori intervento" onClick={() => setActiveSection('customization')} />
         
         {onNavigate && <MenuButton icon={FileText} label="Archivio & Report" desc="Esportazione dati e stampa interventi" onClick={() => onNavigate('archive')} />}

         <div className="pt-4 border-t border-slate-200 mt-4 space-y-3">
             <button onClick={handleOperationalReset} className="w-full py-3 text-orange-600 font-bold text-xs bg-orange-50 rounded-xl border border-orange-100 hover:bg-orange-100 transition-colors flex items-center justify-center gap-2 shadow-sm">
                <AlertTriangle size={14} /> SVUOTA TUTTO (Inizia da Zero)
             </button>
             
             <button onClick={handleFactoryReset} className="w-full py-3 text-slate-400 font-bold text-[10px] hover:text-slate-600 transition-colors flex items-center justify-center gap-2 border border-transparent hover:border-slate-200 rounded-xl">
                <Database size={12} /> Ripristina Dati Demo (Factory Reset)
             </button>
         </div>

         <button onClick={onLogout} className="w-full py-4 text-slate-500 font-bold text-sm hover:text-slate-700 transition-colors flex items-center justify-center gap-2 mt-4 border-t border-slate-100"><LogOut size={18} /> Disconnetti Account</button>
      </div>
    </div>
  );
};

export default ProfileView;
