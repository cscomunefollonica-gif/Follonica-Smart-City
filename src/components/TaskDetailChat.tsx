
import React, { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import { Task, Message, User } from '../types';

interface TaskDetailChatProps {
  task: Task;
  messages: Message[];
  currentUser: User;
  users: User[];
  onSendMessage?: (text: string, taskId: string) => void;
}

const TaskDetailChat: React.FC<TaskDetailChatProps> = ({ task, messages, currentUser, users, onSendMessage }) => {
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Filter messages for this task
  const taskMessages = messages
    .filter(m => m.taskId === task.id)
    .sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  useEffect(() => {
     if (chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
     }
  }, [taskMessages.length]);

  const handleSendChat = () => {
     if (!chatInput.trim() || !onSendMessage) return;
     onSendMessage(chatInput, task.id);
     setChatInput('');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border flex flex-col h-full overflow-hidden">
      <div className="p-3 border-b bg-gray-50 font-semibold text-gray-700 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-green-500"></span> Chat Squadra
      </div>
      
      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50">
        {taskMessages.length === 0 ? (
           <div className="text-center text-slate-400 text-xs italic mt-10">
              Nessun messaggio in questa chat.<br/>Inizia la coordinazione.
           </div>
        ) : (
           taskMessages.map((msg, idx) => {
              const isMe = msg.senderId === currentUser.id;
              const sender = users.find(u => u.id === msg.senderId);
              
              return (
                 <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className={`p-2 rounded-lg border text-sm max-w-[90%] shadow-sm ${
                       isMe ? 'bg-blue-100 border-blue-200 text-blue-900' : 'bg-white border-slate-200 text-gray-700'
                    }`}>
                       {!isMe && <span className="text-[10px] font-bold block text-blue-600 mb-0.5">{sender?.name}</span>}
                       {msg.text}
                    </div>
                    <div className="text-[9px] text-gray-400 px-1 mt-0.5">
                       {new Date(msg.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                    </div>
                 </div>
              );
           })
        )}
        <div ref={chatEndRef}></div>
      </div>

      <div className="p-3 border-t bg-white flex gap-2">
        <input 
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
             if (e.key === 'Enter') {
                e.preventDefault(); 
                handleSendChat();
             }
          }}
          placeholder="Scrivi aggiornamento..." 
          className="flex-1 bg-gray-100 text-slate-900 border-0 rounded-full px-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <button 
           onClick={handleSendChat}
           disabled={!chatInput.trim()}
           className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
};

export default TaskDetailChat;
