
import React from 'react';
import { Clock, Wrench, CheckCircle, AlertTriangle, ListTodo } from 'lucide-react';

interface DashboardStatsProps {
  stats: {
    pending: number;
    inProgress: number;
    completed: number;
    emergencies: number;
    total: number;
  };
}

const DashboardStats: React.FC<DashboardStatsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center hover:shadow-md transition-shadow">
         <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-2">
            <Clock size={20} />
         </div>
         <span className="text-3xl font-black text-slate-800">{stats.pending}</span>
         <span className="text-xs text-slate-500 font-bold mt-1">In Attesa (Start)</span>
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center hover:shadow-md transition-shadow">
         <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mb-2">
            <Wrench size={20} />
         </div>
         <span className="text-3xl font-black text-orange-600">{stats.inProgress}</span>
         <span className="text-xs text-slate-500 font-bold mt-1">In Corso (Work)</span>
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center hover:shadow-md transition-shadow">
         <div className="w-10 h-10 rounded-full bg-green-100 text-green-600 flex items-center justify-center mb-2">
            <CheckCircle size={20} />
         </div>
         <span className="text-3xl font-black text-green-600">{stats.completed}</span>
         <span className="text-xs text-slate-500 font-bold mt-1">Completati (End)</span>
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center hover:shadow-md transition-shadow">
         <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2">
            <AlertTriangle size={20} />
         </div>
         <span className="text-3xl font-black text-red-600">{stats.emergencies}</span>
         <span className="text-xs text-slate-500 font-bold mt-1">Emergenze</span>
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center hover:shadow-md transition-shadow col-span-2 md:col-span-1">
         <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-2">
            <ListTodo size={20} />
         </div>
         <span className="text-3xl font-black text-blue-600">{stats.total}</span>
         <span className="text-xs text-slate-500 font-bold mt-1">Totale Interventi</span>
      </div>
    </div>
  );
};

export default DashboardStats;
