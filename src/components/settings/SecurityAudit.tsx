
import React, { useState } from 'react';
import { User, UserLog } from '../../types';
import { Activity, Search } from 'lucide-react';

interface SecurityAuditProps {
  logs: UserLog[];
  users: User[];
}

const SecurityAudit: React.FC<SecurityAuditProps> = ({ logs, users }) => {
  const [auditUserFilter, setAuditUserFilter] = useState<string>('ALL');

  return (
    <div className="space-y-6 max-w-6xl mx-auto h-full flex flex-col">
       
       {/* Filter Header */}
       <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
             <Activity size={20} className="text-purple-600"/>
             <h3 className="font-bold text-slate-800">Registro Operazioni</h3>
          </div>
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
             <Search size={16} className="text-slate-400 ml-2"/>
             <select 
                value={auditUserFilter}
                onChange={(e) => setAuditUserFilter(e.target.value)}
                className="bg-transparent text-sm font-bold text-slate-600 outline-none p-1 min-w-[150px]"
             >
                <option value="ALL">Tutti gli Operatori</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
             </select>
          </div>
       </div>

       {/* Log Table/Timeline */}
       <div className="bg-white border border-slate-200 rounded-2xl flex-1 overflow-hidden flex flex-col">
          <div className="flex-1 overflow-y-auto custom-scrollbar p-0">
             <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase font-bold text-slate-500 sticky top-0 z-10 shadow-sm">
                   <tr>
                      <th className="px-6 py-4">Data/Ora</th>
                      <th className="px-6 py-4">Operatore</th>
                      <th className="px-6 py-4">Evento</th>
                      <th className="px-6 py-4">Dettagli</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                   {logs.filter(l => auditUserFilter === 'ALL' || l.userId === auditUserFilter).map(log => {
                      const user = users.find(u => u.id === log.userId);
                      return (
                         <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                               {log.timestamp.toLocaleDateString()} <br/>
                               <span className="font-bold text-slate-700">{log.timestamp.toLocaleTimeString()}</span>
                            </td>
                            <td className="px-6 py-4">
                               <div className="flex items-center gap-3">
                                  {user ? (
                                     <img src={user.avatar} className="w-8 h-8 rounded-full border border-slate-200" alt="av"/>
                                  ) : (
                                     <div className="w-8 h-8 rounded-full bg-slate-200"></div>
                                  )}
                                  <div>
                                     <div className="font-bold text-slate-800">{user?.name || 'Utente Eliminato'}</div>
                                     <div className="text-[10px] text-slate-400">{log.userId}</div>
                                  </div>
                               </div>
                            </td>
                            <td className="px-6 py-4">
                               <span className={`inline-block px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider ${
                                  log.action === 'LOGIN' ? 'bg-green-100 text-green-700' :
                                  log.action === 'LOGOUT' ? 'bg-slate-100 text-slate-600' :
                                  log.action === 'EMERGENCY_ACCESS' ? 'bg-red-100 text-red-700' :
                                  'bg-blue-50 text-blue-600'
                               }`}>
                                  {log.action.replace('_', ' ')}
                               </span>
                            </td>
                            <td className="px-6 py-4 text-slate-600 font-medium">
                               {log.details}
                            </td>
                         </tr>
                      )
                   })}
                   {logs.length === 0 && (
                      <tr>
                         <td colSpan={4} className="p-8 text-center text-slate-400 italic">Nessun evento registrato</td>
                      </tr>
                   )}
                </tbody>
             </table>
          </div>
       </div>

    </div>
  );
};

export default SecurityAudit;
