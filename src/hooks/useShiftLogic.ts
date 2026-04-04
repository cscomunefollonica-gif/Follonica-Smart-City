
import { Shift, ShiftType, FixedMaintenanceTeam, OperatorAbsence } from '../types';

export const useShiftLogic = (shifts: Shift[], fixedTeams: FixedMaintenanceTeam[]) => {
  
  // Helper to format date consistent with how it's stored (YYYY-MM-DD)
  // Always uses LOCAL components to avoid UTC shifts
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Safe parsing to local date from YYYY-MM-DD string
  const parseLocalLink = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0);
  };

  // Verifica se un operatore è assente in una data specifica
  const isOperatorAbsentOnDate = (absences: OperatorAbsence[] | undefined, date: Date): boolean => {
    if (!absences || absences.length === 0) return false;
    return absences.some(abs => {
      const absentStart = new Date(abs.startDate);
      const absentEnd = new Date(abs.endDate);
      return date >= absentStart && date <= absentEnd;
    });
  };

  // Conta giorni di reperibilità per un operatore nel mese corrente
  const countOperatorDaysInMonth = (
    team: FixedMaintenanceTeam,
    operatorNum: 1 | 2,
    year: number,
    month: number
  ): number => {
    const absences = operatorNum === 1 ? team.operator1Absences : team.operator2Absences;
    let count = 0;
    
    // Itera su tutti i giorni del mese
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day, 0, 0, 0);
      
      // Verifica se questa data è un giorno di reperibilità della squadra
      const dateStr = formatDate(date);
      const shift = shifts.find(s => s.dateString === dateStr && s.type === ShiftType.MAINTENANCE && s.assignedTeamId === team.id);
      
      if (shift || isTeamScheduledForDate(team, date)) {
        // Se è un giorno di reperibilità
        if (!isOperatorAbsentOnDate(absences, date)) {
          count++;
        }
      }
    }
    return count;
  };

  // Verifica se una squadra è programmata per un determinato giorno (rotazione base)
  const isTeamScheduledForDate = (team: FixedMaintenanceTeam, date: Date): boolean => {
    const teamIndex = fixedTeams.indexOf(team);
    if (teamIndex === -1) return false;

    const day = date.getDate();
    let slotIndex = 0;
    if (day >= 1 && day <= 5) slotIndex = 0;
    else if (day >= 6 && day <= 10) slotIndex = 1;
    else if (day >= 11 && day <= 15) slotIndex = 2;
    else if (day >= 16 && day <= 20) slotIndex = 3;
    else if (day >= 21 && day <= 25) slotIndex = 4;
    else if (day >= 26) slotIndex = 5;

    const month = date.getMonth();
    const rotationOffset = month >= 5 ? 1 : 0;
    const expectedTeamIndex = (slotIndex + rotationOffset) % 6;
    
    return fixedTeams[expectedTeamIndex]?.id === team.id;
  };

  const getCalculatedTeam = (date: Date): FixedMaintenanceTeam | undefined => {
     const dateStr = formatDate(date);
     const shift = shifts.find(s => s.dateString === dateStr && s.type === ShiftType.MAINTENANCE);
     
     let baseTeam: FixedMaintenanceTeam | undefined;

     // 1. Determine Base Team (Rotation or Whole Team Override)
     if (shift && shift.assignedTeamId) {
        baseTeam = fixedTeams.find(t => t.id === shift.assignedTeamId);
     } else {
        const day = date.getDate();
        const month = date.getMonth(); 
        let slotIndex = 0;
        if (day >= 1 && day <= 5) slotIndex = 0;
        else if (day >= 6 && day <= 10) slotIndex = 1;
        else if (day >= 11 && day <= 15) slotIndex = 2;
        else if (day >= 16 && day <= 20) slotIndex = 3;
        else if (day >= 21 && day <= 25) slotIndex = 4;
        else if (day >= 26) slotIndex = 5;

        const rotationOffset = month >= 5 ? 1 : 0; 
        const teamIndex = (slotIndex + rotationOffset) % 6;
        baseTeam = fixedTeams[teamIndex];
     }

     if (!baseTeam) return undefined;

     // 2. Gestisci Assenze Operatori Singoli (NUOVO)
     // Se un operatore è assente, l'altro lo copre
     let resultTeam = { ...baseTeam, members: { ...baseTeam.members } };
     
     const op1Absent = isOperatorAbsentOnDate(baseTeam.operator1Absences, date);
     const op2Absent = isOperatorAbsentOnDate(baseTeam.operator2Absences, date);

     // Se operatore 1 è assente, operatore 2 lo copre
     if (op1Absent && !op2Absent) {
        resultTeam.members.operator1Name = baseTeam.members.operator2Name + ' (sostituzione)';
        resultTeam.members.operator1Phone = baseTeam.members.operator2Phone;
     }
     // Se operatore 2 è assente, operatore 1 lo copre
     else if (op2Absent && !op1Absent) {
        resultTeam.members.operator2Name = baseTeam.members.operator1Name + ' (sostituzione)';
        resultTeam.members.operator2Phone = baseTeam.members.operator1Phone;
     }
     // Se entrambi assenti, ritorna il team base (situazione critica da gestire manualmente)
     else if (op1Absent && op2Absent) {
        resultTeam.members.operator1Name = '⚠️ ASSENTE';
        resultTeam.members.operator2Name = '⚠️ ASSENTE';
     }

     // 3. Apply Individual Operator Overrides
     if (shift && shift.overrides && shift.overrides.length > 0) {
        shift.overrides.forEach(ov => {
           if (ov.slot === 1) {
              resultTeam.members.operator1Name = ov.substituteName;
              resultTeam.members.operator1Phone = ov.substitutePhone;
           } else {
              resultTeam.members.operator2Name = ov.substituteName;
              resultTeam.members.operator2Phone = ov.substitutePhone;
           }
        });
     }
     
     return resultTeam;
  };

  const getPoliceShift = (date: Date) => {
     const dateStr = formatDate(date);
     return shifts.find(s => s.dateString === dateStr && s.type === ShiftType.POLICE);
  };

  // Ritorna info sulla sostituzione per una data
  const getSubstitutionInfo = (date: Date, team: FixedMaintenanceTeam | undefined): { 
    hasSubstitution: boolean; 
    absentOperators: string[] 
  } => {
    if (!team) return { hasSubstitution: false, absentOperators: [] };

    const op1Absent = isOperatorAbsentOnDate(team.operator1Absences, date);
    const op2Absent = isOperatorAbsentOnDate(team.operator2Absences, date);

    const absentOps: string[] = [];
    if (op1Absent) absentOps.push(team.members.operator1Name);
    if (op2Absent) absentOps.push(team.members.operator2Name);

    return {
      hasSubstitution: op1Absent || op2Absent,
      absentOperators: absentOps
    };
  };

  return { 
    getCalculatedTeam, 
    getPoliceShift, 
    formatDate, 
    parseLocalLink,
    countOperatorDaysInMonth,
    isOperatorAbsentOnDate,
    getSubstitutionInfo
  };
};
