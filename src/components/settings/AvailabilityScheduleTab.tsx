import React, { useState } from 'react';
import { AlertCircle, Save, Calendar, Users, Trash2, Plus } from 'lucide-react';
import { FixedMaintenanceTeam, OperatorAbsence } from '../../types';
import { INITIAL_FIXED_TEAMS } from '../../data/constants';

interface AvailabilityScheduleTabProps {
  fixedTeams: FixedMaintenanceTeam[];
  setFixedTeams: (teams: FixedMaintenanceTeam[]) => void;
}

const AvailabilityScheduleTab: React.FC<AvailabilityScheduleTabProps> = ({ fixedTeams, setFixedTeams }) => {
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [showAddAbsence, setShowAddAbsence] = useState<{ teamId: string; operator: 1 | 2 } | null>(null);
  const hasTeams = fixedTeams && fixedTeams.length > 0;

  // Form state per nuova assenza
  const [absenceForm, setAbsenceForm] = useState({
    startDate: '',
    endDate: '',
    type: 'ILLNESS' as const,
    reason: ''
  });

  // Salvataggio configurazione
  const handleSave = () => {
    setIsSaving(true);
    setFixedTeams([...fixedTeams]);
    setTimeout(() => {
      setIsSaving(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }, 500);
  };

  // Aggiungi assenza operatore
  const handleAddAbsence = (teamId: string, operator: 1 | 2) => {
    if (!absenceForm.startDate || !absenceForm.endDate) return;

    const updated = fixedTeams.map(t => {
      if (t.id === teamId) {
        const newAbsence: OperatorAbsence = {
          id: Math.random().toString(36).substr(2, 9),
          startDate: new Date(absenceForm.startDate),
          endDate: new Date(absenceForm.endDate),
          type: absenceForm.type,
          reason: absenceForm.reason
        };

        if (operator === 1) {
          return {
            ...t,
            operator1Absences: [...(t.operator1Absences || []), newAbsence]
          };
        } else {
          return {
            ...t,
            operator2Absences: [...(t.operator2Absences || []), newAbsence]
          };
        }
      }
      return t;
    });

    setFixedTeams(updated);
    setAbsenceForm({ startDate: '', endDate: '', type: 'ILLNESS', reason: '' });
    setShowAddAbsence(null);
  };

  // Rimuovi assenza operatore
  const handleRemoveAbsence = (teamId: string, operator: 1 | 2, absenceId: string) => {
    const updated = fixedTeams.map(t => {
      if (t.id === teamId) {
        if (operator === 1) {
          return {
            ...t,
            operator1Absences: (t.operator1Absences || []).filter(a => a.id !== absenceId)
          };
        } else {
          return {
            ...t,
            operator2Absences: (t.operator2Absences || []).filter(a => a.id !== absenceId)
          };
        }
      }
      return t;
    });
    setFixedTeams(updated);
  };

  // Calcola giorni di reperibilità nel mese corrente per un operatore
  const countDaysThisMonth = (absences: OperatorAbsence[] | undefined): { total: number; available: number } => {
    const today = new Date();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const totalDays = 5; // Default 5 giorni al mese per la rotazione base
    
    const absentDays = (absences || []).reduce((sum, abs) => {
      const start = Math.max(
        new Date(abs.startDate).getDate(),
        1
      );
      const end = Math.min(
        new Date(abs.endDate).getDate(),
        daysInMonth
      );
      return sum + (end - start + 1);
    }, 0);

    return {
      total: totalDays,
      available: totalDays - absentDays
    };
  };

  if (!hasTeams) {
    return (
      <div className="p-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-black text-slate-800 mb-2">Reperibilita non disponibile</h3>
          <p className="text-sm text-slate-600 mb-4">
            Nessuna squadra risulta configurata. Ripristina le squadre base per gestire le assenze.
          </p>
          <button
            onClick={() => setFixedTeams(INITIAL_FIXED_TEAMS)}
            className="px-4 py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-700"
          >
            Ripristina squadre base
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h3 className="text-2xl font-black text-slate-800 mb-2">Gestione Assenze Operatori</h3>
          <p className="text-sm text-slate-500">
            Configura assenze per i singoli operatori. Gli altri li copriranno automaticamente
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold transition-all whitespace-nowrap ${
            isSaving
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200'
          }`}
        >
          <Save size={16} />
          {isSaving ? 'Salvataggio...' : 'Salva'}
        </button>
      </div>

      {/* Success Message */}
      {saveSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-2 h-2 bg-green-600 rounded-full"></div>
          <p className="text-sm font-bold text-green-700">Configurazione salvata con successo</p>
        </div>
      )}

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
        <AlertCircle className="text-blue-600 shrink-0" size={18} />
        <div className="text-sm text-blue-800">
          <p className="font-bold mb-1">⚠️ Limite Normativo:</p>
          <ul className="text-xs space-y-1">
            <li><strong>Max 6 giorni/mese</strong> per operatore in reperibilità</li>
            <li>• Se un operatore è assente, l'altro lo <strong>sostituisce automaticamente</strong></li>
            <li>• Se <strong>entrambi assenti</strong>, il sistema mostra ⚠️ ASSENTE</li>
            <li>• Mesi con 31gg: ultimo slot (26-31) = 6 giorni (gestione manuale)</li>
          </ul>
        </div>
      </div>

      {/* Lista Squadre */}
      <div className="space-y-4">
        {fixedTeams.map((team) => {
          const op1Days = countDaysThisMonth(team.operator1Absences);
          const op2Days = countDaysThisMonth(team.operator2Absences);
          const isExpanded = expandedTeamId === team.id;

          return (
            <div key={team.id} className="border rounded-xl bg-white hover:border-slate-300 transition-all">
              {/* Team Header */}
              <button
                onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
                className="w-full p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: team.color }}
                  ></div>
                  <div className="text-left">
                    <h4 className="font-bold text-slate-800">{team.name}</h4>
                    <p className="text-xs text-slate-500">
                      {team.members.operator1Name} & {team.members.operator2Name}
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="text-slate-700 font-bold">{(team.operator1Absences || []).length + (team.operator2Absences || []).length} assenze</p>
                </div>
              </button>

              {/* Team Details (Expandable) */}
              {isExpanded && (
                <div className="border-t border-slate-100 p-6 space-y-6 bg-slate-50">
                  {/* Operatore 1 */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-bold text-slate-800 flex items-center gap-2">
                          <Users size={16} />
                          {team.members.operator1Name}
                        </h5>
                        <p className="text-xs text-slate-500 mt-1">
                          📞 {team.members.operator1Phone}
                          {team.members.operator1Qual && (
                            <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                              {team.members.operator1Qual}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-700">
                          {op1Days.available}/{op1Days.total} gg <span className="text-xs text-slate-500">questo mese</span>
                        </p>
                        <p className={`text-xs mt-1 font-bold ${
                          op1Days.available <= 1 ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {op1Days.available <= 1 ? '⚠️ Limite prossimo' : '✅ Disponibile'}
                        </p>
                      </div>
                    </div>

                    {/* Assenze Operatore 1 */}
                    <div className="space-y-2 ml-8">
                      {(team.operator1Absences || []).map(absence => (
                        <div key={absence.id} className="bg-white rounded-lg p-3 flex items-center justify-between border border-slate-200">
                          <div className="text-sm">
                            <div className="font-bold text-slate-700">
                              {['ILLNESS', 'MALATTIA'].includes(absence.type) && '🏥'}
                              {['VACATION', 'FERIE'].includes(absence.type) && '🏖️'}
                              {['OTHER'].includes(absence.type) && '📋'}
                              {' '}{absence.type === 'ILLNESS' ? 'Malattia' : absence.type === 'VACATION' ? 'Ferie' : 'Altro'}
                            </div>
                            <p className="text-xs text-slate-600">
                              {new Date(absence.startDate).toLocaleDateString('it-IT')} - {new Date(absence.endDate).toLocaleDateString('it-IT')}
                            </p>
                            {absence.reason && <p className="text-xs text-slate-500 italic">{absence.reason}</p>}
                          </div>
                          <button
                            onClick={() => handleRemoveAbsence(team.id, 1, absence.id)}
                            className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}

                      {/* Btn Aggiungi Assenza */}
                      {showAddAbsence?.teamId === team.id && showAddAbsence?.operator === 1 ? (
                        <div className="bg-white rounded-lg p-4 border border-slate-200 space-y-3">
                          <input
                            type="date"
                            value={absenceForm.startDate}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, startDate: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:border-blue-500 focus:outline-none"
                            placeholder="Data inizio"
                          />
                          <input
                            type="date"
                            value={absenceForm.endDate}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, endDate: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:border-blue-500 focus:outline-none"
                            placeholder="Data fine"
                          />
                          <select
                            value={absenceForm.type}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, type: e.target.value as any })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:outline-none"
                          >
                            <option value="ILLNESS">Malattia</option>
                            <option value="VACATION">Ferie</option>
                            <option value="OTHER">Altro</option>
                          </select>
                          <input
                            type="text"
                            value={absenceForm.reason}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, reason: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:outline-none"
                            placeholder="Motivo (opzionale)"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleAddAbsence(team.id, 1)}
                              className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700"
                            >
                              Aggiungi
                            </button>
                            <button
                              onClick={() => setShowAddAbsence(null)}
                              className="flex-1 px-3 py-2 bg-slate-100 text-slate-700 text-sm font-bold rounded-lg hover:bg-slate-200"
                            >
                              Annulla
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setShowAddAbsence({ teamId: team.id, operator: 1 });
                            setAbsenceForm({ startDate: '', endDate: '', type: 'ILLNESS', reason: '' });
                          }}
                          className="w-full text-sm font-bold text-blue-600 hover:bg-blue-50 py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <Plus size={14} /> Aggiungi assenza
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Operatore 2 */}
                  <div className="border-t border-slate-200 pt-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h5 className="font-bold text-slate-800 flex items-center gap-2">
                          <Users size={16} />
                          {team.members.operator2Name}
                        </h5>
                        <p className="text-xs text-slate-500 mt-1">
                          📞 {team.members.operator2Phone}
                          {team.members.operator2Qual && (
                            <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                              {team.members.operator2Qual}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-700">
                          {op2Days.available}/{op2Days.total} gg <span className="text-xs text-slate-500">questo mese</span>
                        </p>
                        <p className={`text-xs mt-1 font-bold ${
                          op2Days.available <= 1 ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {op2Days.available <= 1 ? '⚠️ Limite prossimo' : '✅ Disponibile'}
                        </p>
                      </div>
                    </div>

                    {/* Assenze Operatore 2 */}
                    <div className="space-y-2 ml-8">
                      {(team.operator2Absences || []).map(absence => (
                        <div key={absence.id} className="bg-white rounded-lg p-3 flex items-center justify-between border border-slate-200">
                          <div className="text-sm">
                            <div className="font-bold text-slate-700">
                              {['ILLNESS', 'MALATTIA'].includes(absence.type) && '🏥'}
                              {['VACATION', 'FERIE'].includes(absence.type) && '🏖️'}
                              {['OTHER'].includes(absence.type) && '📋'}
                              {' '}{absence.type === 'ILLNESS' ? 'Malattia' : absence.type === 'VACATION' ? 'Ferie' : 'Altro'}
                            </div>
                            <p className="text-xs text-slate-600">
                              {new Date(absence.startDate).toLocaleDateString('it-IT')} - {new Date(absence.endDate).toLocaleDateString('it-IT')}
                            </p>
                            {absence.reason && <p className="text-xs text-slate-500 italic">{absence.reason}</p>}
                          </div>
                          <button
                            onClick={() => handleRemoveAbsence(team.id, 2, absence.id)}
                            className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}

                      {/* Btn Aggiungi Assenza */}
                      {showAddAbsence?.teamId === team.id && showAddAbsence?.operator === 2 ? (
                        <div className="bg-white rounded-lg p-4 border border-slate-200 space-y-3">
                          <input
                            type="date"
                            value={absenceForm.startDate}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, startDate: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:border-blue-500 focus:outline-none"
                            placeholder="Data inizio"
                          />
                          <input
                            type="date"
                            value={absenceForm.endDate}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, endDate: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:border-blue-500 focus:outline-none"
                            placeholder="Data fine"
                          />
                          <select
                            value={absenceForm.type}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, type: e.target.value as any })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:outline-none"
                          >
                            <option value="ILLNESS">Malattia</option>
                            <option value="VACATION">Ferie</option>
                            <option value="OTHER">Altro</option>
                          </select>
                          <input
                            type="text"
                            value={absenceForm.reason}
                            onChange={(e) => setAbsenceForm({ ...absenceForm, reason: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:outline-none"
                            placeholder="Motivo (opzionale)"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleAddAbsence(team.id, 2)}
                              className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700"
                            >
                              Aggiungi
                            </button>
                            <button
                              onClick={() => setShowAddAbsence(null)}
                              className="flex-1 px-3 py-2 bg-slate-100 text-slate-700 text-sm font-bold rounded-lg hover:bg-slate-200"
                            >
                              Annulla
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setShowAddAbsence({ teamId: team.id, operator: 2 });
                            setAbsenceForm({ startDate: '', endDate: '', type: 'ILLNESS', reason: '' });
                          }}
                          className="w-full text-sm font-bold text-blue-600 hover:bg-blue-50 py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <Plus size={14} /> Aggiungi assenza
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Nota finale */}
      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
        <p className="text-xs text-slate-600">
          <strong>📌 Rimandi:</strong> Le assenze operatori specifici vengono coperte automaticamente dagli altri membri della squadra.
          Il contatore mostra quanti giorni di reperibilità rimangono disponibili nel mese corrente (max 6/mese per normativa).
        </p>
      </div>
    </div>
  );
};

export default AvailabilityScheduleTab;
