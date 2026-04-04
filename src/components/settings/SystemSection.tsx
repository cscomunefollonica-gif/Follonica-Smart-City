
import React from 'react';
import { AlertTriangle, Sun, Moon, Monitor, CheckCircle } from 'lucide-react';

interface SystemSectionProps {
  isEmergencyMode: boolean;
  toggleEmergencyMode: () => void;
  canToggleEmergency?: boolean;
  currentTheme: 'light' | 'dark' | 'system';
  onThemeChange: (theme: 'light' | 'dark' | 'system') => void;
}

const SystemSection: React.FC<SystemSectionProps> = ({ 
  isEmergencyMode, toggleEmergencyMode, canToggleEmergency = true, currentTheme, onThemeChange
}) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-8">
       {/* Emergency Section */}
       <div className={`rounded-2xl p-6 border-2 transition-all h-fit ${isEmergencyMode ? 'bg-red-50 border-red-500 shadow-glow-red' : 'bg-white border-slate-200'}`}>
          <div className="flex items-start justify-between">
             <div className="flex gap-4">
                <div className={`p-3 rounded-xl ${isEmergencyMode ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-100 text-slate-400'}`}>
                   <AlertTriangle size={32} />
                </div>
                <div>
                   <h3 className={`text-xl font-black uppercase tracking-tight ${isEmergencyMode ? 'text-red-700' : 'text-slate-800'}`}>
                      Protocollo Emergenza (Civile)
                   </h3>
                   <p className={`text-sm mt-1 font-medium ${isEmergencyMode ? 'text-red-600' : 'text-slate-500'}`}>
                      Attiva l'interfaccia di crisi. Le notifiche diventano persistenti, la mappa evidenzia criticità e il tema vira al rosso/scuro.
                   </p>
                </div>
             </div>
             
             <button 
                onClick={toggleEmergencyMode}
                disabled={!canToggleEmergency}
                className={`relative inline-flex h-10 w-20 items-center rounded-full transition-colors focus:outline-none shadow-inner ${isEmergencyMode ? 'bg-red-600' : 'bg-slate-200'} ${canToggleEmergency ? '' : 'opacity-50 cursor-not-allowed'}`}
             >
                <span className={`${isEmergencyMode ? 'translate-x-11' : 'translate-x-1'} inline-block h-8 w-8 transform rounded-full bg-white shadow-lg transition-transform duration-300 flex items-center justify-center`}>
                   {isEmergencyMode && <AlertTriangle size={14} className="text-red-600"/>}
                </span>
             </button>
          </div>
       </div>

       {/* Interface Preferences */}
       <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
             <button 
                onClick={() => onThemeChange('light')}
                className={`flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 relative transition-all ${currentTheme === 'light' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
             >
                {currentTheme === 'light' && <div className="absolute top-2 right-2 text-blue-500"><CheckCircle size={16}/></div>}
                <Sun size={24} />
                <span className="font-bold text-sm">Chiaro</span>
             </button>
             
             <button 
                onClick={() => onThemeChange('dark')}
                className={`flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 relative transition-all ${currentTheme === 'dark' ? 'border-slate-700 bg-slate-800 text-white' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
             >
                {currentTheme === 'dark' && <div className="absolute top-2 right-2 text-white"><CheckCircle size={16}/></div>}
                <Moon size={24} />
                <span className="font-bold text-sm">Scuro</span>
             </button>
             
             <button 
                onClick={() => onThemeChange('system')}
                className={`flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 relative transition-all ${currentTheme === 'system' ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}
             >
                {currentTheme === 'system' && <div className="absolute top-2 right-2 text-purple-500"><CheckCircle size={16}/></div>}
                <Monitor size={24} />
                <span className="font-bold text-sm">Sistema</span>
             </button>
          </div>
       </div>
    </div>
  );
};

export default SystemSection;
