
import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, User as UserIcon, ShieldAlert, Phone, Filter, X } from 'lucide-react';
import { User, Message, Role } from '../types';

interface ChatInterfaceProps {
  currentUser: User;
  users: User[];
  messages: Message[];
  onSendMessage: (text: string) => void;
  isEmergencyMode: boolean;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ currentUser, users, messages, onSendMessage, isEmergencyMode }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // New: Filter by specific user
  const [selectedUserFilter, setSelectedUserFilter] = useState<string | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, selectedUserFilter]);

  // Sort users: Manager first, then others (WITH DEDUPLICATION as safety net)
  const uniqueUsers = Array.from(
    new Map(users.map(u => [u.id, u])).values()
  );
  
  const sortedUsers = [...uniqueUsers].sort((a, b) => {
    if (a.role === Role.MANAGER) return -1;
    if (b.role === Role.MANAGER) return 1;
    return 0;
  });

  const handleUserClick = (userId: string) => {
     if (selectedUserFilter === userId) {
        setSelectedUserFilter(null); // Deselect
     } else {
        setSelectedUserFilter(userId); // Select
     }
  };

  const filteredMessages = selectedUserFilter 
     ? messages.filter(m => m.senderId === selectedUserFilter)
     : messages;

  return (
    // FIX MOBILE LAYOUT: Use h-full instead of calculated dvh. App.tsx now removes padding on mobile for chat.
    <div className="h-full flex flex-col bg-white md:rounded-3xl shadow-soft overflow-hidden border-x md:border border-slate-100 relative">
      
      {/* HEADER: Channel Info */}
      <div className={`px-4 md:px-6 py-3 md:py-4 border-b border-slate-100 flex justify-between items-center shrink-0 ${isEmergencyMode ? 'bg-red-50' : 'bg-white'}`}>
        <div>
            <h3 className={`font-black text-base md:text-lg tracking-tight flex items-center gap-2 ${isEmergencyMode ? 'text-red-700' : 'text-slate-800'}`}>
                <MessageSquare className={isEmergencyMode ? 'text-red-500' : 'text-blue-500'} size={20}/>
                Canale {isEmergencyMode ? 'EMERGENZA' : 'Operativo'}
            </h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
               {selectedUserFilter ? 'Filtro attivo: Messaggi utente' : 'Comunicazioni di servizio'}
            </p>
        </div>
        
        {selectedUserFilter && (
           <button 
             onClick={() => setSelectedUserFilter(null)}
             className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-bold flex items-center gap-1"
           >
             <Filter size={12}/> Reset
           </button>
        )}
      </div>

      {/* SUB-HEADER: Active Team List (Horizontal Scroll) */}
      <div className="bg-slate-50 border-b border-slate-100 p-2 shrink-0">
         <div className="flex gap-3 overflow-x-auto no-scrollbar px-1 pb-1">
            {sortedUsers.map(user => {
               const isManager = user.role === Role.MANAGER;
               const isMe = user.id === currentUser.id;
               const isSelected = selectedUserFilter === user.id;

               return (
                  <div 
                     key={user.id} 
                     onClick={() => handleUserClick(user.id)}
                     className={`flex flex-col items-center gap-1 min-w-[50px] relative group cursor-pointer transition-all ${isSelected ? 'opacity-100 scale-105' : selectedUserFilter ? 'opacity-40' : 'opacity-100'}`}
                  >
                     <div className={`relative w-10 h-10 md:w-12 md:h-12 rounded-2xl p-0.5 transition-all ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''} ${isManager ? 'bg-gradient-to-br from-purple-500 to-blue-500' : 'bg-slate-200'}`}>
                        <img 
                           src={user.avatar} 
                           alt={user.name} 
                           className="w-full h-full rounded-[14px] object-cover border-2 border-white"
                        />
                        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                     </div>
                     <span className={`text-[9px] md:text-[10px] font-bold truncate w-full text-center ${isMe ? 'text-blue-600' : isSelected ? 'text-blue-700' : 'text-slate-600'}`}>
                        {isMe ? 'Tu' : user.name.split(' ')[0]}
                     </span>
                  </div>
               )
            })}
         </div>
      </div>
      
      {/* MAIN CHAT AREA */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 scroll-smooth overscroll-contain">
        {filteredMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-300 opacity-60">
             <MessageSquare size={48} className="mb-2"/>
             <p className="font-medium text-sm">
                {selectedUserFilter ? 'Nessun messaggio da questo utente.' : 'Nessun messaggio oggi.'}
             </p>
          </div>
        )}
        
        {filteredMessages.map((msg, idx) => {
          const isMe = msg.senderId === currentUser.id;
          const sender = users.find(u => u.id === msg.senderId);
          const isSenderManager = sender?.role === Role.MANAGER;

          return (
            <div key={msg.id || idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2 duration-300`}>
              
              {!isMe && (
                 <span className="text-[10px] font-bold text-slate-400 ml-2 mb-1 flex items-center gap-1">
                    {sender?.name}
                    {isSenderManager && <span className="bg-purple-100 text-purple-600 px-1 rounded text-[8px] uppercase border border-purple-200">Centrale</span>}
                 </span>
              )}

              <div className={`max-w-[85%] md:max-w-[70%] rounded-2xl p-3 shadow-sm text-sm relative group ${
                isMe 
                ? 'bg-blue-600 text-white rounded-tr-none' 
                : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none'
              }`}>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  
                  <div className={`text-[9px] text-right mt-1 font-medium opacity-70 ${isMe ? 'text-blue-100' : 'text-slate-400'}`}>
                    {msg.timestamp instanceof Date ? msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '--:--'}
                    {isMe && <span className="ml-1">✓✓</span>}
                  </div>
              </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} className="h-1" />
      </div>
      
      {/* INPUT AREA */}
      <div className="p-2 md:p-4 pb-[env(safe-area-inset-bottom)] bg-white border-t border-slate-100 shrink-0 z-20">
        <div className="relative flex items-end gap-2">
            <input 
              ref={inputRef}
              style={{ fontSize: '16px', touchAction: 'manipulation' }}
              // FIXED: Added text-slate-900 to force dark text
              className="flex-1 bg-slate-100 text-slate-900 placeholder:text-slate-500 border-transparent focus:bg-white border-2 focus:border-blue-500 rounded-2xl pl-4 pr-12 py-3 outline-none font-medium transition-all min-h-[48px]"
              placeholder="Scrivi..."
              onKeyDown={(e) => {
                if(e.key === 'Enter') {
                  e.preventDefault(); // Prevents keyboard from closing on mobile
                  const val = (e.target as HTMLInputElement).value;
                  if(val.trim()) {
                     onSendMessage(val);
                     (e.target as HTMLInputElement).value = '';
                     // Force keep focus
                     setTimeout(() => inputRef.current?.focus(), 10);
                  }
                }
              }}
            />
            <button 
               className="bg-blue-600 text-white w-12 h-12 rounded-2xl flex items-center justify-center hover:bg-blue-700 active:scale-95 transition-all shadow-md shrink-0"
               onClick={() => {
                  if (inputRef.current && inputRef.current.value.trim()) {
                     onSendMessage(inputRef.current.value);
                     inputRef.current.value = '';
                     inputRef.current.focus();
                  }
               }}
            >
              <Send size={20} className="ml-0.5" />
            </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
