import React, { useEffect, useState } from 'react';
import { ShieldAlert, Key, ArrowRight, HardHat, ChevronDown, Database, WifiOff, AlertTriangle, Wifi, Loader2 } from 'lucide-react';
import { Role, User } from '../types';
import { isConfigured, supabase } from '../supabaseClient';
import { normalizeRole } from '../utils/role';
import { canAccessEmergency, canAccessOrdinary, normalizeAccessScope } from '../utils/accessScope';

interface LoginScreenProps {
  onLogin: (user: User) => void;
  users?: User[];
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, users = [] }) => {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [operatorLoginMode, setOperatorLoginMode] = useState<'ORDINARY' | 'EMERGENCY'>('ORDINARY');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [dbStatus, setDbStatus] = useState<'checking' | 'online' | 'offline' | 'not-configured'>(
    isConfigured ? 'checking' : 'not-configured'
  );
  const [dbStatusText, setDbStatusText] = useState(
    isConfigured ? 'Verifica connessione Supabase...' : 'Supabase non configurato'
  );

  useEffect(() => {
    if (!isConfigured || !supabase) {
      setDbStatus('not-configured');
      setDbStatusText('Supabase non configurato: dati solo locali');
      return;
    }

    let cancelled = false;

    const checkSupabaseReachability = async () => {
      setDbStatus('checking');
      setDbStatusText('Verifica connessione Supabase...');

      try {
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('timeout')), 4000);
        });

        const queryPromise = supabase.from('tasks').select('id').limit(1);
        const { error } = await Promise.race([queryPromise, timeoutPromise]);

        if (cancelled) return;

        if (error) {
          const message = `${error.message || ''}`.toLowerCase();
          const isNetworkError =
            message.includes('fetch') ||
            message.includes('network') ||
            message.includes('timeout') ||
            message.includes('failed');

          if (isNetworkError) {
            setDbStatus('offline');
            setDbStatusText('Supabase non raggiungibile da questo dispositivo');
            return;
          }

          // Anche con errori di policy/permessi il backend è raggiungibile.
          setDbStatus('online');
          setDbStatusText('Supabase raggiungibile (controllare eventuali permessi)');
          return;
        }

        setDbStatus('online');
        setDbStatusText('Supabase raggiungibile e attivo');
      } catch (e) {
        if (cancelled) return;
        setDbStatus('offline');
        setDbStatusText('Supabase non raggiungibile da questo dispositivo');
      }
    };

    checkSupabaseReachability();
    const intervalId = window.setInterval(checkSupabaseReachability, 30000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  const handleRoleSelect = (role: Role) => {
     setSelectedRole(role);
     setOperatorLoginMode('ORDINARY');
     setSelectedUserId('');
     setPassword('');
     setError('');
  };

  const roleUsers = users.filter(
    (u) => normalizeRole(u.role) === selectedRole && !!u.password?.trim()
  );

  const ordinaryUsers = roleUsers.filter((u) => canAccessOrdinary(normalizeAccessScope(u.accessScope, u.role)));
  const emergencyOnlyUsers = roleUsers.filter((u) => {
    const scope = normalizeAccessScope(u.accessScope, u.role);
    return canAccessEmergency(scope) && !canAccessOrdinary(scope);
  });

  const filteredUsers =
    selectedRole === Role.OPERATOR
      ? operatorLoginMode === 'EMERGENCY'
        ? emergencyOnlyUsers
        : ordinaryUsers
      : roleUsers;

  useEffect(() => {
    if (!selectedUserId) return;
    const stillAvailable = filteredUsers.some((user) => user.id === selectedUserId);
    if (!stillAvailable) setSelectedUserId('');
  }, [selectedUserId, filteredUsers]);

  useEffect(() => {
    if (selectedRole !== Role.OPERATOR) return;
    if (operatorLoginMode === 'ORDINARY' && ordinaryUsers.length === 0 && emergencyOnlyUsers.length > 0) {
      setOperatorLoginMode('EMERGENCY');
    }
  }, [selectedRole, operatorLoginMode, ordinaryUsers.length, emergencyOnlyUsers.length]);

  const dbStatusClass = (() => {
    if (dbStatus === 'online') return 'text-green-700 bg-green-50 border border-green-200';
    if (dbStatus === 'checking') return 'text-amber-700 bg-amber-50 border border-amber-200';
    return 'text-red-700 bg-red-50 border border-red-200';
  })();

  const DbStatusIcon = (() => {
    if (dbStatus === 'online') return Wifi;
    if (dbStatus === 'checking') return Loader2;
    return WifiOff;
  })();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const user = users.find(u => u.id === selectedUserId);

    if (!user) {
       setError('Seleziona un utente dalla lista.');
       return;
    }

    if (!user.password || user.password.trim() === '') {
      setError('Utente non configurato correttamente: password mancante.');
      return;
    }

    // La password è ora obbligatoria per tutti
    if (user.password !== password) {
      setError('Password non valida.');
      return;
    }

    // Se siamo qui, il login ha successo.
    onLogin(user);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop')] bg-cover bg-center opacity-20"></div>

      <div className="relative z-10 w-full max-w-4xl flex bg-white rounded-3xl shadow-2xl overflow-hidden min-h-[500px] animate-in fade-in zoom-in-95 duration-500 mx-4 flex-col md:flex-row">
         {!isConfigured && (
            <div className="absolute top-0 left-0 right-0 bg-red-500 text-white text-xs font-bold py-2 px-4 text-center z-50 flex items-center justify-center gap-2 shadow-md">
               <WifiOff size={16} />
               MODALITÀ OFFLINE ATTIVA: Il Database non è collegato. I dati restano solo su questo dispositivo.
            </div>
         )}

         <div className="hidden md:flex flex-col justify-between w-1/2 bg-slate-950 p-12 text-white relative">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600 rounded-full blur-[100px] opacity-20 -mr-20 -mt-20"></div>

            <div className="relative z-10 mt-10">
               <h1 className="text-4xl font-black tracking-tight mb-4">Follonica<br/><span className="text-blue-500">Smart City</span></h1>
               <div className="h-1 w-20 bg-blue-500 rounded-full mb-6"></div>
               <p className="text-slate-400 font-medium leading-relaxed">
                 Sistema integrato per la gestione operativa, manutenzioni urbane e coordinamento emergenze.
               </p>
            </div>

            <div className="relative z-10">
                <div className={`flex items-center gap-2 text-xs font-mono py-2 px-3 rounded-lg w-fit ${isConfigured ? 'text-green-400 bg-green-900/20 border border-green-800' : 'text-red-400 bg-red-900/20 border border-red-800'}`}>
                    <Database size={12} />
                    {isConfigured ? 'DATABASE: CONNECTED' : 'DATABASE: DISCONNECTED'}
                </div>
                <div className="text-[10px] text-slate-600 mt-2">SECURE ACCESS v2.4</div>
            </div>
         </div>

         <div className="w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-white/95 backdrop-blur pt-16 md:pt-12">
            <div className={`mb-5 p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${dbStatusClass}`}>
              <DbStatusIcon size={14} className={dbStatus === 'checking' ? 'animate-spin' : ''} />
              <span>{dbStatusText}</span>
            </div>

            {!selectedRole ? (
               <div className="space-y-6">
                  <h2 className="text-2xl font-bold text-slate-900 mb-8">Chi sta accedendo?</h2>

                  <button 
                     onClick={() => handleRoleSelect(Role.MANAGER)}
                     className="w-full p-4 rounded-xl border-2 border-slate-100 hover:border-blue-500 hover:bg-blue-50 transition-all flex items-center gap-4 group text-left"
                  >
                     <div className="w-12 h-12 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <ShieldAlert size={24} />
                     </div>
                     <div>
                        <h3 className="font-bold text-slate-900 group-hover:text-blue-700">Centrale Operativa</h3>
                        <p className="text-xs text-slate-500">Coordinamento & Emergenze</p>
                     </div>
                  </button>

                  <button 
                     onClick={() => handleRoleSelect(Role.OPERATOR)}
                     className="w-full p-4 rounded-xl border-2 border-slate-100 hover:border-emerald-500 hover:bg-emerald-50 transition-all flex items-center gap-4 group text-left"
                  >
                     <div className="w-12 h-12 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <HardHat size={24} />
                     </div>
                     <div>
                        <h3 className="font-bold text-slate-900 group-hover:text-emerald-700">Operatore Mobile</h3>
                        <p className="text-xs text-slate-500">Interventi sul campo</p>
                     </div>
                  </button>
               </div>
            ) : (
               <div className="animate-in slide-in-from-right-8 duration-300">
                  <button 
                     onClick={() => setSelectedRole(null)} 
                     className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-600 mb-6 font-bold uppercase tracking-wider"
                  >
                     <ArrowRight className="rotate-180" size={14}/> Indietro
                  </button>

                  <h2 className="text-2xl font-bold text-slate-900 mb-2 flex items-center gap-2">
                     {selectedRole === Role.MANAGER ? <ShieldAlert className="text-blue-600"/> : <HardHat className="text-emerald-600"/>}
                     Login {selectedRole === Role.MANAGER ? 'Manager' : 'Operatore'}
                  </h2>
                  <p className="text-slate-500 text-sm mb-6">
                    Inserisci le tue credenziali per continuare.
                  </p>

                  {selectedRole === Role.OPERATOR && (
                    <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOperatorLoginMode('ORDINARY');
                          setSelectedUserId('');
                          setPassword('');
                        }}
                        className={`rounded-xl border px-3 py-2 text-left transition-all ${
                          operatorLoginMode === 'ORDINARY'
                            ? 'border-emerald-300 bg-emerald-50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-black uppercase tracking-wide text-emerald-700">Ordinario</div>
                        <div className="text-[11px] text-slate-500 font-bold">{ordinaryUsers.length} operatori</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOperatorLoginMode('EMERGENCY');
                          setSelectedUserId('');
                          setPassword('');
                        }}
                        className={`rounded-xl border px-3 py-2 text-left transition-all ${
                          operatorLoginMode === 'EMERGENCY'
                            ? 'border-red-300 bg-red-50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-black uppercase tracking-wide text-red-700">Solo Emergenza</div>
                        <div className="text-[11px] text-slate-500 font-bold">{emergencyOnlyUsers.length} operatori</div>
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleLogin} className="space-y-4">
                     <>
                        <div>
                           <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                              {selectedRole === Role.OPERATOR && operatorLoginMode === 'EMERGENCY'
                                ? 'Operatore Emergenza'
                                : 'Utente'}
                           </label>
                           <div className="relative">
                              <select 
                                 value={selectedUserId}
                                 onChange={(e) => setSelectedUserId(e.target.value)}
                                 className="w-full p-3 pl-4 pr-10 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-slate-700 outline-none focus:border-blue-500 appearance-none cursor-pointer"
                              >
                                 <option value="">-- Seleziona --</option>
                                 {filteredUsers.map(u => (
                                    <option key={u.id} value={u.id}>
                                      {u.name}
                                    </option>
                                 ))}
                              </select>
                              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18}/>
                           </div>
                           {selectedRole === Role.OPERATOR && operatorLoginMode === 'EMERGENCY' && filteredUsers.length === 0 && (
                              <p className="mt-2 text-[11px] text-red-600 font-bold">
                                Nessun account impostato come accesso solo emergenza.
                              </p>
                           )}
                        </div>

                        <div>
                           <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Password</label>
                           <div className="relative">
                              <input 
                                 type="password"
                                 value={password}
                                 onChange={(e) => setPassword(e.target.value)}
                                 className="w-full p-3 pl-10 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:border-blue-500 placeholder:text-slate-300"
                                 placeholder="••••••"
                              />
                              <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                           </div>
                        </div>
                     </>

                     {error && (
                        <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-lg flex items-center gap-2 border border-red-100">
                           <AlertTriangle size={14}/> {error}
                        </div>
                     )}

                     <button 
                        type="submit"
                        disabled={!selectedUserId || !password}
                        className={`w-full py-4 rounded-xl text-white font-bold shadow-lg flex items-center justify-center gap-2 mt-4 transition-all active:scale-95 ${
                           !selectedUserId || !password 
                           ? 'bg-slate-300 cursor-not-allowed' 
                           : selectedRole === Role.MANAGER ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'
                        }`}
                     >
                        Accedi <ArrowRight size={18}/>
                     </button>
                  </form>
               </div>
            )}
         </div>
      </div>
    </div>
  );
};

export default LoginScreen;
