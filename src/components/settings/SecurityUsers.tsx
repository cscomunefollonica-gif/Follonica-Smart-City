
import React, { useState } from 'react';
import { User, Role, UserAccessScope } from '../../types';
import { generateUUID } from '../../utils/uuid';
import { DEFAULT_USERS } from '../../services/supabaseService';
import { UserPlus, Key, Clock, CheckCircle, AlertTriangle, Trash2, Edit, Save, X, ArrowLeft } from 'lucide-react';
import { getScopeLabel, normalizeAccessScope } from '../../utils/accessScope';

interface SecurityUsersProps {
  users: User[];
  setUsers?: (users: User[]) => void;
  securityPassword?: string;
  setSecurityPassword?: (pass: string) => void;
}

const SecurityUsers: React.FC<SecurityUsersProps> = ({ users, setUsers, securityPassword, setSecurityPassword }) => {
  const managedUsers = users.filter(
    (u) => typeof u.password === 'string' && u.password.trim().length > 0
  );

  // Create User State
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [newUser, setNewUser] = useState<Partial<User>>({ role: Role.OPERATOR, accessScope: 'BOTH', name: '' });
  const [newUserPassword, setNewUserPassword] = useState('123');
  const [isTemporary, setIsTemporary] = useState(false);
  const [tempHours, setTempHours] = useState(24);

  // Edit User State
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editAccessScope, setEditAccessScope] = useState<UserAccessScope>('BOTH');

  // Master Password Change State
  const [newMasterPass, setNewMasterPass] = useState('');
  const [showMasterPassInput, setShowMasterPassInput] = useState(false);

  // --- ACTIONS ---

  const handleClearLocalUsers = () => {
    const confirm = window.confirm(
      "ATTENZIONE: Stai per cancellare la cache locale di tutti gli utenti dal browser.\n\n" +
      "Questa operazione è utile se gli utenti si rigenerano inaspettatamente.\n" +
      "Dopo il reset, l'app si ricaricherà e sincronizzerà gli utenti dal database (se connesso).\n\n" +
      "Sei sicuro di voler procedere?"
    );
    if (confirm) {
      localStorage.removeItem('follonica_users');
      localStorage.removeItem('follonica_session_user');
      window.location.reload();
    }
  };

  const handleResetLoginUsers = () => {
     if (!setUsers) return;
     const defaultsPreview = DEFAULT_USERS
       .map(u => `- ${u.name} (${u.role === Role.MANAGER ? 'Manager' : 'Operatore'})`)
       .join('\n');
     const confirmReset = window.confirm(
        `Ripristinare gli utenti di login predefiniti?\n\nQuesto sostituirà l'elenco corrente con:\n${defaultsPreview}`
     );
     if (!confirmReset) return;
     const defaults = DEFAULT_USERS.map(u => ({
        ...u,
        isOnline: false,
        expirationDate: undefined
     }));
     setUsers(defaults);
     setIsCreatingUser(false);
     setEditingUser(null);
  };

  const handleChangeMasterPassword = () => {
     if (!newMasterPass.trim() || !setSecurityPassword) return;
     setSecurityPassword(newMasterPass);
     setNewMasterPass('');
     setShowMasterPassInput(false);
     alert("Password di sicurezza aggiornata con successo.");
  };

  const handleCreateUser = () => {
     if (!setUsers || !newUser.name || !newUser.name.trim()) {
        alert("Errore: Il nome utente non può essere vuoto.");
        return;
     }

     const trimmedName = newUser.name.trim();
     const trimmedPassword = newUserPassword.trim();
     if (!trimmedPassword) {
        alert("Errore: la password non può essere vuota.");
        return;
     }

     const nameExists = managedUsers.some(user => user.name.toLowerCase() === trimmedName.toLowerCase());
     if (nameExists) {
        alert("Errore: esiste già un utente con questo nome.");
        return;
     }
     
     const createdUser: User = {
        id: generateUUID(),
        name: trimmedName,
        role: newUser.role || Role.OPERATOR,
        accessScope: normalizeAccessScope(newUser.accessScope, newUser.role || Role.OPERATOR),
        avatar: `https://ui-avatars.com/api/?name=${trimmedName}&background=random`,
        password: trimmedPassword,
        expirationDate: isTemporary ? new Date(Date.now() + tempHours * 3600000) : undefined
     };

     setUsers([...managedUsers, createdUser]);
     setIsCreatingUser(false);
     setNewUser({ role: Role.OPERATOR, accessScope: 'BOTH', name: '' });
     setNewUserPassword('123');
     setIsTemporary(false);
  };

  const handleDeleteUser = (id: string) => {
     if (!setUsers) return;
     if (window.confirm("Sei sicuro di voler eliminare definitivamente questo utente?")) {
        setUsers(managedUsers.filter(u => u.id !== id));
     }
  };

  const startEditing = (user: User) => {
     setEditingUser(user);
     setEditName(user.name);
     setEditPassword(user.password || '');
     setEditAccessScope(normalizeAccessScope(user.accessScope, user.role));
  };

  const saveUserChanges = () => {
     if (!setUsers || !editingUser || !editName.trim()) {
       alert("Errore: Il nome utente non può essere vuoto.");
       return;
     }
     if (!editPassword.trim()) {
       alert("Errore: la password non può essere vuota.");
       return;
     }

     const trimmedName = editName.trim();
     const trimmedPassword = editPassword.trim();

     const nameExists = managedUsers.some(
       user => user.name.toLowerCase() === trimmedName.toLowerCase() && user.id !== editingUser.id
     );

     if (nameExists) {
       alert("Errore: esiste già un altro utente con questo nome.");
       return;
     }
     
     const updatedUsers = managedUsers.map(u => {
        if (u.id === editingUser.id) {
           return {
              ...u,
              name: trimmedName,
              password: trimmedPassword,
              accessScope: editAccessScope
           };
        }
        return u;
     });

     setUsers(updatedUsers);
     setEditingUser(null);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
       
       {/* MASTER PASSWORD CHANGE CARD */}
       {setSecurityPassword && (
          <div className="bg-slate-800 text-white rounded-xl p-4 shadow-md flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-700 rounded-lg"><Key size={20}/></div>
                <div>
                   <h4 className="font-bold text-sm">Accesso Console Sicurezza</h4>
                   <p className="text-xs text-slate-400">Modifica la password richiesta per accedere a questa sezione.</p>
                </div>
             </div>
             {showMasterPassInput ? (
                <div className="flex items-center gap-2">
                   <input 
                      type="password"
                      className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500 text-white w-40"
                      placeholder="Nuova Password"
                      value={newMasterPass}
                      onChange={e => setNewMasterPass(e.target.value)}
                   />
                   <button onClick={handleChangeMasterPassword} className="bg-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg text-xs font-bold">Salva</button>
                   <button onClick={() => setShowMasterPassInput(false)} className="text-slate-400 hover:text-white px-2"><X size={16}/></button>
                </div>
             ) : (
                <button onClick={() => setShowMasterPassInput(true)} className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg text-xs font-bold transition-colors">Modifica Password</button>
             )}
          </div>
       )}

       {/* Action Bar */}
       <div className="flex flex-wrap gap-3 justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div>
             <h3 className="font-bold text-slate-800">Personale Autorizzato</h3>
             <p className="text-xs text-slate-500">Gestisci accessi permanenti e temporanei</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
             <button 
                onClick={handleClearLocalUsers}
                className="bg-red-100 text-red-700 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-red-200"
                title="Svuota la cache degli utenti nel browser per forzare un ricaricamento pulito dal server."
             >
                <Trash2 size={14}/> Reset Cache Utenti
             </button>
             {setUsers && (
                <button 
                   onClick={handleResetLoginUsers}
                   className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-200"
                >
                   Ripristina Login
                </button>
             )}
             {!isCreatingUser ? (
                <button 
                   onClick={() => setIsCreatingUser(true)}
                   className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-blue-700 shadow-md"
                >
                   <UserPlus size={18}/> Nuovo Utente
                </button>
             ) : (
                <button 
                   onClick={() => setIsCreatingUser(false)}
                   className="bg-slate-100 text-slate-600 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-200"
                >
                   <ArrowLeft size={18}/> Annulla Creazione
                </button>
             )}
          </div>
       </div>

       {/* CREATE FORM */}
       {isCreatingUser && (
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 animate-in slide-in-from-top-4">
             <h4 className="font-bold text-blue-800 mb-4 flex items-center gap-2">
                <UserPlus size={20}/> Inserimento Nuova Anagrafica
             </h4>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                   <label className="block text-xs font-bold text-blue-600 uppercase mb-1">Nome Completo</label>
                   <input 
                      value={newUser.name}
                      onChange={e => setNewUser({...newUser, name: e.target.value})}
                      className="w-full p-3 rounded-lg border border-blue-200 outline-none focus:border-blue-500 font-bold"
                      placeholder="Es. Mario Rossi"
                   />
                </div>
               <div>
                  <label className="block text-xs font-bold text-blue-600 uppercase mb-1">Ruolo</label>
                  <select 
                     value={newUser.role}
                     onChange={e => setNewUser({...newUser, role: e.target.value as Role})}
                     className="w-full p-3 rounded-lg border border-blue-200 outline-none focus:border-blue-500 font-bold bg-white"
                  >
                     <option value={Role.OPERATOR}>Operatore</option>
                     <option value={Role.MANAGER}>Manager</option>
                  </select>
                </div>
                <div>
                   <label className="block text-xs font-bold text-blue-600 uppercase mb-1">Accesso App</label>
                   <select
                      value={normalizeAccessScope(newUser.accessScope, newUser.role)}
                      onChange={e => setNewUser({ ...newUser, accessScope: e.target.value as UserAccessScope })}
                      className="w-full p-3 rounded-lg border border-blue-200 outline-none focus:border-blue-500 font-bold bg-white"
                   >
                      <option value="BOTH">Ordinario + Emergenza</option>
                      <option value="ORDINARY_ONLY">Solo Ordinario</option>
                      <option value="EMERGENCY_ONLY">Solo Emergenza</option>
                   </select>
                </div>
                <div className="md:col-span-2">
                   <label className="block text-xs font-bold text-blue-600 uppercase mb-1">Password Accesso</label>
                   <input
                      type="text"
                      value={newUserPassword}
                      onChange={e => setNewUserPassword(e.target.value)}
                      className="w-full p-3 rounded-lg border border-blue-200 outline-none focus:border-blue-500 font-bold"
                      placeholder="Es. Password sicura"
                   />
                </div>
             </div>
             
             {/* Temporary Access Toggle */}
             <div className="mt-6 p-4 bg-white rounded-lg border border-blue-200">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${isTemporary ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-400'}`}>
                         <Clock size={20}/>
                      </div>
                      <div>
                         <h5 className="font-bold text-sm text-slate-800">Accesso Temporaneo (Emergenza)</h5>
                         <p className="text-xs text-slate-500">L'account verrà disattivato automaticamente.</p>
                      </div>
                   </div>
                   <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={isTemporary}
                        onChange={() => {
                          const next = !isTemporary;
                          setIsTemporary(next);
                          if (next) {
                            setNewUser(prev => ({ ...prev, accessScope: 'EMERGENCY_ONLY' }));
                          }
                        }}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
                   </label>
                </div>
                
                {isTemporary && (
                   <div className="mt-4 pt-4 border-t border-slate-100">
                      <label className="block text-xs font-bold text-orange-600 uppercase mb-2">Durata Validità</label>
                      <div className="flex gap-2">
                         {[12, 24, 48, 72].map(h => (
                            <button 
                               key={h}
                               onClick={() => setTempHours(h)}
                               className={`px-4 py-2 rounded-lg text-sm font-bold border transition-all ${tempHours === h ? 'bg-orange-500 text-white border-orange-600' : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300'}`}
                            >
                               {h} Ore
                            </button>
                         ))}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-2 italic">Scadenza prevista: {new Date(Date.now() + tempHours * 3600000).toLocaleString()}</p>
                   </div>
                )}
             </div>

             <div className="flex justify-end mt-6">
                <button 
                   onClick={handleCreateUser}
                   className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 shadow-lg flex items-center gap-2"
                >
                   <CheckCircle size={18}/> Conferma Creazione
                </button>
             </div>
          </div>
       )}

       {/* USER LIST */}
       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-20">
          {managedUsers.map(u => {
             const isExpired = u.expirationDate && new Date() > u.expirationDate;
             
             return (
                <div key={u.id} className={`bg-white p-4 rounded-xl border-2 flex items-center gap-4 transition-all ${isExpired ? 'border-red-200 opacity-60' : 'border-slate-100 hover:border-blue-200 shadow-sm'}`}>
                   <div className="relative">
                      <img src={u.avatar} className="w-12 h-12 rounded-xl object-cover border border-slate-200" alt="av"/>
                      {u.expirationDate && (
                         <div className="absolute -top-2 -right-2 bg-orange-100 text-orange-600 p-1 rounded-full border border-orange-200 shadow-sm">
                            <Clock size={12} />
                         </div>
                      )}
                   </div>
                   <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-800 truncate">{u.name}</h4>
                      <div className="flex items-center gap-2 text-xs">
                         <span className={`px-2 py-0.5 rounded font-bold uppercase ${u.role === Role.MANAGER ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>
                            {u.role}
                         </span>
                         <span className="px-2 py-0.5 rounded font-bold bg-blue-50 text-blue-700 border border-blue-100">
                            {getScopeLabel(u.accessScope)}
                         </span>
                         {isExpired && <span className="text-red-500 font-bold flex items-center gap-1"><AlertTriangle size={10}/> SCADUTO</span>}
                      </div>
                      {u.expirationDate && !isExpired && (
                         <div className="text-[10px] text-orange-600 mt-1 font-mono">
                            Scade il: {u.expirationDate.toLocaleDateString()} {u.expirationDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                         </div>
                      )}
                   </div>
                   
                   {/* ACTIONS */}
                   <div className="flex flex-col gap-1">
                      <button 
                         onClick={() => startEditing(u)}
                         className="text-slate-400 hover:text-blue-600 hover:bg-blue-50 p-2 rounded-lg transition-colors"
                         title="Modifica Utente / Password"
                      >
                         <Edit size={18} />
                      </button>
                      <button 
                         onClick={() => handleDeleteUser(u.id)}
                         className="text-slate-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                         title="Elimina Utente"
                      >
                         <Trash2 size={18} />
                      </button>
                   </div>
                </div>
             )
          })}
       </div>

       {/* EDIT USER MODAL (OVERLAY) */}
       {editingUser && (
          <div className="absolute inset-0 z-50 bg-white/90 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in">
             <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6">
                <div className="flex justify-between items-center mb-6">
                   <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                      <Edit className="text-blue-600"/> Modifica Utente
                   </h3>
                   <button onClick={() => setEditingUser(null)} className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><X size={20}/></button>
                </div>
                
                <div className="space-y-4">
                   <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Nome Completo</label>
                      <input 
                         value={editName}
                         onChange={e => setEditName(e.target.value)}
                         className="w-full p-3 rounded-lg border border-slate-200 outline-none focus:border-blue-500 font-bold text-slate-800 bg-slate-50"
                      />
                   </div>
                   
                   <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Imposta Nuova Password</label>
                      <div className="relative">
                         <input 
                            type="text" // Visible for admin to set
                            value={editPassword}
                            onChange={e => setEditPassword(e.target.value)}
                            className="w-full p-3 rounded-lg border border-slate-200 outline-none focus:border-blue-500 font-bold text-slate-800 bg-slate-50 pr-10"
                            placeholder="Inserisci nuova password..."
                         />
                         <Key className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                      </div>
                   </div>

                   <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Accesso App</label>
                      <select
                         value={editAccessScope}
                         onChange={e => setEditAccessScope(e.target.value as UserAccessScope)}
                         className="w-full p-3 rounded-lg border border-slate-200 outline-none focus:border-blue-500 font-bold text-slate-800 bg-slate-50"
                      >
                         <option value="BOTH">Ordinario + Emergenza</option>
                         <option value="ORDINARY_ONLY">Solo Ordinario</option>
                         <option value="EMERGENCY_ONLY">Solo Emergenza</option>
                      </select>
                   </div>

                   <div className="flex gap-3 pt-4">
                      <button 
                         onClick={() => setEditingUser(null)}
                         className="flex-1 py-3 font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition-colors"
                      >
                         Annulla
                      </button>
                      <button 
                         onClick={saveUserChanges}
                         className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg flex items-center justify-center gap-2"
                      >
                         <Save size={18}/> Salva Modifiche
                      </button>
                   </div>
                </div>
             </div>
          </div>
       )}
    </div>
  );
};

export default SecurityUsers;
