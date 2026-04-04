
import React from 'react';
import { Users, User, HardHat, Phone, List, X, Link } from 'lucide-react';
import { FixedMaintenanceTeam } from '../../types';

interface TeamSidebarProps {
  show: boolean;
  onClose: () => void;
  fixedTeams: FixedMaintenanceTeam[];
  currentTeamId?: string;
  isManager: boolean;
  onUpdateMember: (teamId: string, memberIdx: 1 | 2, field: 'name' | 'phone' | 'qual', value: string) => void;
  onPickRequest: (teamId: string, slot: 1 | 2) => void;
}

export const TeamSidebar: React.FC<TeamSidebarProps> = ({ 
  show, onClose, fixedTeams, currentTeamId, isManager, onUpdateMember, onPickRequest 
}) => {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <h2 className="font-black text-lg text-slate-800 flex items-center gap-2">
          <Users className="text-blue-600"/> Squadre
        </h2>
        <button onClick={onClose} className="md:hidden p-2 bg-white rounded-full shadow text-slate-500"><X size={20} /></button>
        <div className="text-[10px] bg-blue-100 text-blue-700 px-2 py-1 rounded font-bold hidden md:block" title="Slot Fissi: 1-5, 6-10, 11-15...">SLOT FISSI</div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
        {fixedTeams.map((team) => {
          const isActiveNow = currentTeamId === team.id;
          
          return (
            <div key={team.id} className={`rounded-xl border-2 p-3 transition-all ${isActiveNow ? 'border-green-500 shadow-md ring-1 ring-green-100' : 'border-slate-100 bg-white'}`}>
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: team.color }}></div>
                  <span className="font-bold text-slate-800 text-sm uppercase">{team.name}</span>
                </div>
                {isActiveNow && <span className="text-[9px] font-black bg-green-500 text-white px-1.5 py-0.5 rounded animate-pulse">IN SERVIZIO</span>}
              </div>
              
              <div className="space-y-2">
                {[1, 2].map((slot) => {
                   const memberIdx = slot as 1 | 2;
                   const name = memberIdx === 1 ? team.members.operator1Name : team.members.operator2Name;
                   const qual = memberIdx === 1 ? team.members.operator1Qual : team.members.operator2Qual;
                   const phone = memberIdx === 1 ? team.members.operator1Phone : team.members.operator2Phone;
                   const linkedId = memberIdx === 1 ? team.members.operator1Id : team.members.operator2Id;

                   return (
                    <div key={slot} className="flex flex-col gap-1 bg-slate-50 p-2 rounded-lg border border-slate-200 relative group/op">
                      <div className="flex items-center gap-2">
                        {linkedId ? (
                           <div className="bg-blue-100 text-blue-600 p-0.5 rounded" title="Collegato ad Anagrafica"><Link size={12}/></div>
                        ) : (
                           <User size={14} className="text-slate-400 shrink-0"/>
                        )}
                        {isManager ? (
                          <input className="bg-transparent text-xs font-bold outline-none w-full text-slate-700 placeholder:font-normal" placeholder={`Operatore ${slot}...`} value={name || ''} onChange={(e) => onUpdateMember(team.id, memberIdx, 'name', e.target.value)} />
                        ) : (
                          <span className="text-xs font-bold text-slate-700 truncate">{name || '---'}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <HardHat size={14} className="text-slate-300 shrink-0"/>
                        {isManager ? (
                          <input className="bg-transparent text-[10px] font-medium outline-none w-full text-slate-500 placeholder:font-normal" placeholder="Qualifica..." value={qual || ''} onChange={(e) => onUpdateMember(team.id, memberIdx, 'qual', e.target.value)} />
                        ) : (
                          <span className="text-[10px] text-slate-500 truncate">{qual || ''}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-slate-300 shrink-0"/>
                        {isManager ? (
                          <input className="bg-transparent text-[10px] outline-none w-full text-slate-500 placeholder:font-normal" placeholder="Telefono..." value={phone || ''} onChange={(e) => onUpdateMember(team.id, memberIdx, 'phone', e.target.value)} />
                        ) : (
                          <span className="text-[10px] text-slate-500 font-mono">{phone || '-'}</span>
                        )}
                      </div>
                      {isManager && (
                         <button 
                            onClick={() => onPickRequest(team.id, memberIdx)} 
                            className="absolute top-1 right-1 p-1.5 bg-white border border-slate-200 rounded-lg shadow-sm text-blue-600 hover:bg-blue-50 transition-all hover:scale-105" 
                            title="Seleziona da lista"
                         >
                            <List size={14}/>
                         </button>
                      )}
                    </div>
                   );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
