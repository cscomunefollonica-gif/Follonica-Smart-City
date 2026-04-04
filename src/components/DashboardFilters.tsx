
import React from 'react';
import { Search } from 'lucide-react';
import { TaskStatus, TaskSector, Priority, TaskOrigin, User, Role, InterventionTypeDefinition, SectorDefinition } from '../types';

interface DashboardFiltersProps {
  filterStatus: string;
  setFilterStatus: (val: string) => void;
  filterSector: string;
  setFilterSector: (val: string) => void;
  filterType: string;
  setFilterType: (val: string) => void;
  filterPriority: string;
  setFilterPriority: (val: string) => void;
  filterOperator: string;
  setFilterOperator: (val: string) => void;
  filterOrigin: string;
  setFilterOrigin: (val: string) => void;
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  showClosed: boolean;
  setShowClosed: (val: boolean) => void;
  users: User[];
  interventionTypes?: InterventionTypeDefinition[];
  sectors?: SectorDefinition[];
}

const DashboardFilters: React.FC<DashboardFiltersProps> = ({
  filterStatus, setFilterStatus,
  filterSector, setFilterSector,
  filterType, setFilterType,
  filterPriority, setFilterPriority,
  filterOperator, setFilterOperator,
  filterOrigin, setFilterOrigin,
  searchTerm, setSearchTerm,
  showClosed, setShowClosed,
  users, interventionTypes = [], sectors = []
}) => {
  // Merge standard enum sectors with dynamic ones to ensure full coverage
  const standardSectors = Object.values(TaskSector) as string[];
  const dynamicSectors = sectors.map(s => s.name);
  const allSectorOptions = Array.from(new Set([...standardSectors, ...dynamicSectors]));

  return (
    <div className="space-y-4 mb-8">
      {/* Row 1 */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
         <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Stato</label>
            <select 
               value={filterStatus}
               onChange={(e) => setFilterStatus(e.target.value)}
               className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-600 outline-none focus:ring-2 focus:ring-blue-100"
            >
               <option value="ALL">Tutti gli stati</option>
               <option value={TaskStatus.PENDING}>In Attesa</option>
               <option value={TaskStatus.IN_PROGRESS}>In Corso</option>
               <option value={TaskStatus.COMPLETED}>Completati</option>
               <option value={TaskStatus.WAITING_FOR_FIRM}>Esterni</option>
            </select>
         </div>
         <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Settore</label>
            <select 
               value={filterSector}
               onChange={(e) => setFilterSector(e.target.value)}
               className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-600 outline-none focus:ring-2 focus:ring-blue-100"
            >
               <option value="ALL">Tutti i settori</option>
               {allSectorOptions.map(s => (
                  <option key={s} value={s}>{s}</option>
               ))}
            </select>
         </div>
         <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Tipologia</label>
            <select 
               value={filterType}
               onChange={(e) => setFilterType(e.target.value)}
               className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-600 outline-none focus:ring-2 focus:ring-blue-100"
            >
               <option value="ALL">Tutte le tipologie</option>
               {interventionTypes.map(t => (
                  <option key={t.id} value={t.name}>{t.name}</option>
               ))}
            </select>
         </div>
         <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Priorità</label>
            <select 
               value={filterPriority}
               onChange={(e) => setFilterPriority(e.target.value)}
               className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-600 outline-none focus:ring-2 focus:ring-blue-100"
            >
               <option value="ALL">Tutte</option>
               {Object.values(Priority).map(p => (
                  <option key={p} value={p}>{p}</option>
               ))}
            </select>
         </div>
         <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Operatore</label>
            <select 
               value={filterOperator}
               onChange={(e) => setFilterOperator(e.target.value)}
               className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-600 outline-none focus:ring-2 focus:ring-blue-100"
            >
               <option value="ALL">Tutti gli operatori</option>
               <option value="UNASSIGNED">Non Assegnato</option>
               {users.filter(u => u.role === Role.OPERATOR).map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
               ))}
            </select>
         </div>
      </div>

      {/* Row 2 */}
      <div className="flex flex-col md:flex-row gap-4 items-end">
         <div className="w-full md:w-1/5">
            <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Origine</label>
            <select 
               value={filterOrigin}
               onChange={(e) => setFilterOrigin(e.target.value)}
               className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-600 outline-none focus:ring-2 focus:ring-blue-100"
            >
               <option value="ALL">Tutte le origini</option>
               <option value="CENTRAL">Centrale (Ufficio)</option>
               <option value="OPERATOR">Operatore (Autonomo)</option>
               <option value="CITIZEN">Cittadino (Segnalazione)</option>
            </select>
         </div>
         <div className="w-full md:flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Cerca</label>
            <input 
               type="text" 
               placeholder="Oggetto, indirizzo, codice..." 
               className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm text-slate-600 outline-none focus:ring-2 focus:ring-blue-100"
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
            />
         </div>
         <div className="flex items-center gap-3 pb-2.5">
            <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700 select-none">
               <input 
                  type="checkbox" 
                  checked={showClosed}
                  onChange={(e) => setShowClosed(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
               />
               Mostra chiusi
            </label>
            <button className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg text-sm flex items-center gap-2 transition-colors ml-2">
               <Search size={16} /> Filtra
            </button>
         </div>
      </div>
    </div>
  );
};

export default DashboardFilters;
