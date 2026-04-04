
import React from 'react';
import { LayoutGrid, Map as MapIcon, Phone, MessageSquare, User as UserIcon, AlertTriangle } from 'lucide-react';

interface MobileNavProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  isEmergencyMode: boolean;
  onToggleEmergency: () => void;
  canToggleEmergency?: boolean;
  isHidden: boolean;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  setActiveTab,
  isEmergencyMode,
  onToggleEmergency,
  canToggleEmergency = true,
  isHidden
}) => {
  if (isHidden) return null;

  return (
     <div className="md:hidden print:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-2 py-2 pb-[env(safe-area-inset-bottom)] z-50 flex justify-between items-center shadow-[0_-5px_20px_rgba(0,0,0,0.05)] h-[64px] gap-1">
        <button onClick={() => setActiveTab('dashboard')} className={`flex-1 min-w-0 flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${activeTab === 'dashboard' ? 'text-blue-600 bg-blue-50' : 'text-slate-400'}`}><LayoutGrid size={20} /><span className="text-[8px] font-bold">Lavori</span></button>
        <button onClick={() => setActiveTab('map')} className={`flex-1 min-w-0 flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${activeTab === 'map' ? 'text-blue-600 bg-blue-50' : 'text-slate-400'}`}><MapIcon size={20} /><span className="text-[8px] font-bold">Mappa</span></button>
        <button onClick={() => setActiveTab('availability')} className={`flex-1 min-w-0 flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${activeTab === 'availability' ? 'text-blue-600 bg-blue-50' : 'text-slate-400'}`}><Phone size={20} /><span className="text-[8px] font-bold">Turni</span></button>
        {canToggleEmergency && (
          <button onClick={onToggleEmergency} className={`flex-1 min-w-0 flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${isEmergencyMode ? 'text-red-700 bg-red-100' : 'text-red-600 bg-red-50'}`}><AlertTriangle size={20} /><span className="text-[8px] font-black">Emerg</span></button>
        )}
        <button onClick={() => setActiveTab('chat')} className={`flex-1 min-w-0 flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${activeTab === 'chat' ? 'text-blue-600 bg-blue-50' : 'text-slate-400'}`}><MessageSquare size={20} /><span className="text-[8px] font-bold">Chat</span></button>
        <button onClick={() => setActiveTab('profile')} className={`flex-1 min-w-0 flex flex-col items-center gap-1 p-1.5 rounded-xl transition-all ${activeTab === 'profile' ? 'text-blue-600 bg-blue-50' : 'text-slate-400'}`}><UserIcon size={20} /><span className="text-[8px] font-bold">Profilo</span></button>
     </div>
  );
};
