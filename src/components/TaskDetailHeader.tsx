
import React from 'react';
import { ArrowLeft, Mail, CheckCircle, ShieldAlert } from 'lucide-react';
import { Task, Priority } from '../types';

interface TaskDetailHeaderProps {
  task: Task;
  onBack: () => void;
  onOpenPoliceModal: () => void;
}

const TaskDetailHeader: React.FC<TaskDetailHeaderProps> = ({ task, onBack, onOpenPoliceModal }) => {
  return (
    <div className="bg-white border-b px-6 py-4 flex flex-col md:flex-row md:items-center gap-4 shadow-sm shrink-0 sticky top-0 z-30 justify-between">
      <div className="flex items-center gap-4">
         <button 
           onClick={onBack}
           className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-600"
         >
           <ArrowLeft size={24} />
         </button>
         <div>
           <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
             {task.title}
             <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
               task.priority === Priority.CRITICAL ? 'bg-purple-100 text-purple-700' :
               task.priority === Priority.HIGH ? 'bg-red-100 text-red-700' :
               task.priority === Priority.MEDIUM ? 'bg-yellow-100 text-yellow-700' :
               'bg-green-100 text-green-700'
             }`}>
               {task.priority === Priority.CRITICAL ? 'Critica' : task.priority === Priority.HIGH ? 'Alta' : task.priority === Priority.MEDIUM ? 'Media' : 'Bassa'}
             </span>
           </h1>
           <p className="text-sm text-gray-500">ID: {task.id} • Creato il {task.createdAt.toLocaleDateString()}</p>
         </div>
      </div>

      {/* NOTIFY POLICE BUTTON */}
      <button 
         onClick={onOpenPoliceModal}
         className={`px-4 py-2 rounded-lg font-bold text-sm shadow-sm flex items-center gap-2 transition-all ${
            task.policeNotification 
            ? 'bg-green-100 text-green-700 border border-green-200' 
            : 'bg-slate-800 text-white hover:bg-slate-700 hover:shadow-md'
         }`}
      >
         {task.policeNotification ? (
            <>
               <CheckCircle size={16}/> Notifica Inviata
               <span className="text-[10px] opacity-70">({new Date(task.policeNotification.declaredExecutionDate).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})})</span>
            </>
         ) : (
            <>
               <Mail size={16}/> Invia E-mail Notifica
            </>
         )}
      </button>
    </div>
  );
};

export default TaskDetailHeader;
