import React from 'react';
import { Settings } from 'lucide-react';
import { User } from '../types';

interface UserManagementProps {
  users: User[];
}

const UserManagement: React.FC<UserManagementProps> = ({ users }) => {
  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm p-8">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2"><Settings className="text-gray-400"/> Gestione Credenziali</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* List */}
        <div>
            <h3 className="font-semibold text-gray-600 mb-4">Personale Autorizzato</h3>
            <ul className="space-y-3">
              {users.map(u => (
                <li key={u.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <img src={u.avatar} className="w-10 h-10 rounded-full" alt="av" />
                    <div>
                      <p className="font-bold text-sm">{u.name}</p>
                      <p className="text-xs text-gray-500">{u.role}</p>
                    </div>
                  </div>
                  <div className="text-xs font-mono bg-gray-100 px-2 py-1 rounded text-gray-500">
                    ***
                  </div>
                </li>
              ))}
            </ul>
        </div>

        {/* Add User Form (Mock) */}
        <div className="bg-gray-50 p-6 rounded-xl h-fit">
            <h3 className="font-semibold text-gray-600 mb-4">Aggiungi Operatore</h3>
            <div className="space-y-3">
              <input className="w-full border p-2 rounded" placeholder="Nome Completo" />
              <input className="w-full border p-2 rounded" placeholder="Password Provvisoria" type="password" />
              <select className="w-full border p-2 rounded">
                <option>OPERATOR</option>
                <option>MANAGER</option>
              </select>
              <button className="w-full bg-slate-800 text-white py-2 rounded hover:bg-slate-900">Salva Credenziali</button>
            </div>
            <p className="text-xs text-gray-400 mt-4">Le password sono crittografate nel database di produzione.</p>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;