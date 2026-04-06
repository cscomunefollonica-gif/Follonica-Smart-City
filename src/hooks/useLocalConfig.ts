
import { useState, useEffect, useCallback } from 'react';
import * as db from '../services/supabaseService';
import { InterventionTypeDefinition, EmailSettings, Shift, FixedMaintenanceTeam, UserLog, VolunteerTeam, Personnel, SectorDefinition, Qualification, Message, Task } from '../types';
import { INITIAL_INTERVENTION_TYPES, INITIAL_EMAIL_SETTINGS, INITIAL_FIXED_TEAMS, INITIAL_TEAMS, INITIAL_WORKERS, INITIAL_POLICE, INITIAL_SECTORS, INITIAL_QUALIFICATIONS } from '../data/constants';
import { supabase } from '../supabaseClient';
import { generateUUID } from '../utils/uuid';

const DEFAULT_EMERGENCY_TEAM_TASKS = [
  'Chiusura strada',
  'Spegnimento incendio',
  'Soccorso feriti',
  'Chiusura strada + Spegnimento incendio',
  'Spegnimento incendio + Soccorso feriti',
  'Supporto logistico',
  'Monitoraggio area',
];

const normalizeRegistryName = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

const dedupeSectorsByName = (items: SectorDefinition[]): SectorDefinition[] => {
  const seen = new Set<string>();
  const deduped: SectorDefinition[] = [];

  for (const item of items) {
    const normalizedName = typeof item?.name === 'string' ? item.name.trim().replace(/\s+/g, ' ') : '';
    if (!normalizedName) continue;
    const key = normalizeRegistryName(normalizedName);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push({ ...item, name: normalizedName });
  }

  return deduped;
};

const dedupeTypesByName = (items: InterventionTypeDefinition[]): InterventionTypeDefinition[] => {
  const seen = new Set<string>();
  const deduped: InterventionTypeDefinition[] = [];

  for (const item of items) {
    const normalizedName = typeof item?.name === 'string' ? item.name.trim().replace(/\s+/g, ' ') : '';
    if (!normalizedName) continue;

    const normalizedCategory = item.category === 'EMERGENCY' ? 'EMERGENCY' : 'STANDARD';
    const normalizedSector = typeof item.sector === 'string' ? item.sector.trim().replace(/\s+/g, ' ') : '';
    const key = `${normalizedCategory}|${normalizeRegistryName(normalizedSector)}|${normalizeRegistryName(normalizedName)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    deduped.push({
      ...item,
      name: normalizedName,
      category: normalizedCategory,
      sector: normalizedSector || item.sector
    });
  }

  return deduped;
};

/**
 * Carica i dati dal localStorage con fallback ai valori iniziali
 */
const loadFromLocalStorage = (key: string, fallback: any) => {
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored);
      return Array.isArray(fallback) ? parsed : parsed;
    }
  } catch (e) {
    console.warn(`Errore caricamento ${key}:`, e);
  }
  return fallback;
};

export const useLocalConfig = () => {
  const [interventionTypes, setInterventionTypesState] = useState<InterventionTypeDefinition[]>(INITIAL_INTERVENTION_TYPES);
  const [emailSettings, setEmailSettingsState] = useState<EmailSettings>(INITIAL_EMAIL_SETTINGS);
  const [shifts, setShiftsState] = useState<Shift[]>([]);
  const [fixedTeams, setFixedTeamsState] = useState<FixedMaintenanceTeam[]>(INITIAL_FIXED_TEAMS);
  const [sectors, setSectorsState] = useState<SectorDefinition[]>(INITIAL_SECTORS);
  const [qualifications, setQualificationsState] = useState<Qualification[]>(INITIAL_QUALIFICATIONS);
  const [securityPassword, setSecurityPasswordState] = useState<string>('admin');
  
  const [logs, setLogs] = useState<UserLog[]>([]);
  const [volunteerTeams, setVolunteerTeams] = useState<VolunteerTeam[]>(loadFromLocalStorage('follonica_volunteer_teams', INITIAL_TEAMS));
  const [municipalWorkers, setMunicipalWorkers] = useState<Personnel[]>(loadFromLocalStorage('follonica_municipal_workers', INITIAL_WORKERS));
  const [policeOfficers, setPoliceOfficers] = useState<Personnel[]>(loadFromLocalStorage('follonica_police_officers', INITIAL_POLICE));
  const [emergencyTeamTasks, setEmergencyTeamTasksState] = useState<string[]>(DEFAULT_EMERGENCY_TEAM_TASKS);
  const [emergencyMessages, setEmergencyMessagesState] = useState<Message[]>([]);
  const [emergencyInterventions, setEmergencyInterventionsState] = useState<Task[]>([]);

  const refreshDynamicLists = useCallback(async (reason: string) => {
    try {
      const [types, sectors, quals] = await Promise.all([
        db.fetchInterventionTypes(),
        db.fetchSectors(),
        db.fetchQualifications()
      ]);
      setInterventionTypesState(dedupeTypesByName(types));
      setSectorsState(dedupeSectorsByName(sectors));
      setQualificationsState(quals);
      console.log(`[CONFIG] Dynamic lists refreshed (${reason})`, {
        types: types.length,
        sectors: sectors.length,
        qualifications: quals.length
      });
    } catch (error) {
      console.warn('[CONFIG] Dynamic lists refresh failed:', error);
    }
  }, []);

  const refreshPersonnelLists = useCallback(async (reason: string) => {
    try {
      const [remoteVolunteerTeams, remoteMunicipalWorkers, remotePoliceOfficers] = await Promise.all([
        db.fetchVolunteerTeams(),
        db.fetchMunicipalWorkers(),
        db.fetchPoliceOfficers()
      ]);
      setVolunteerTeams(remoteVolunteerTeams);
      setMunicipalWorkers(remoteMunicipalWorkers);
      setPoliceOfficers(remotePoliceOfficers);
      console.log(`[CONFIG] Personnel lists refreshed (${reason})`, {
        volunteerTeams: remoteVolunteerTeams.length,
        municipalWorkers: remoteMunicipalWorkers.length,
        policeOfficers: remotePoliceOfficers.length
      });
    } catch (error) {
      console.warn('[CONFIG] Personnel lists refresh failed:', error);
    }
  }, []);

  // Effetto per salvare policeOfficers in localStorage ogni volta che cambia
  useEffect(() => {
    localStorage.setItem('follonica_police_officers', JSON.stringify(policeOfficers));
    console.log('[LOCAL CONFIG] Polizia Locale salvata in localStorage:', policeOfficers.length, 'agenti');
  }, [policeOfficers]);

  // Effetto per salvare municipalWorkers in localStorage ogni volta che cambia
  useEffect(() => {
    localStorage.setItem('follonica_municipal_workers', JSON.stringify(municipalWorkers));
    console.log('[LOCAL CONFIG] Personale Comunale salvato in localStorage:', municipalWorkers.length, 'persone');
  }, [municipalWorkers]);

  // Effetto per salvare volunteerTeams in localStorage ogni volta che cambia
  useEffect(() => {
    localStorage.setItem('follonica_volunteer_teams', JSON.stringify(volunteerTeams));
    console.log('[LOCAL CONFIG] Team Volontari salvati in localStorage:', volunteerTeams.length, 'team');
  }, [volunteerTeams]);

  useEffect(() => {
     const fetchConfig = async () => {
        const [
          types,
          email,
          remoteShifts,
          remoteFixedTeams,
          remoteSectors,
          remoteQualifications,
          secPass,
          remoteVolunteerTeams,
          remoteMunicipalWorkers,
          remotePoliceOfficers
        ] = await Promise.all([
          db.fetchInterventionTypes(),
          db.fetchEmailSettings(),
          db.fetchShifts(),
          db.fetchFixedTeams(),
          db.fetchSectors(),
          db.fetchQualifications(),
          db.fetchSecurityPassword(),
          db.fetchVolunteerTeams(),
          db.fetchMunicipalWorkers(),
          db.fetchPoliceOfficers()
        ]);
        setInterventionTypesState(dedupeTypesByName(types));
        setEmailSettingsState(email);
        setShiftsState(remoteShifts);
        setFixedTeamsState(remoteFixedTeams);
        setSectorsState(dedupeSectorsByName(remoteSectors));
        setQualificationsState(remoteQualifications);
        setSecurityPasswordState(secPass);
        setVolunteerTeams(remoteVolunteerTeams);
        setMunicipalWorkers(remoteMunicipalWorkers);
        setPoliceOfficers(remotePoliceOfficers);
        const dbLogs = await db.fetchLogs();
        const localLogs = localStorage.getItem('follonica_logs');
        let allLogs: UserLog[] = dbLogs;
        if (localLogs) {
           try {
              const parsed = JSON.parse(localLogs).map((log: any) => ({
                 ...log,
                 timestamp: new Date(log.timestamp)
              }));
              // Mergia logs dal DB e dal localStorage, evitando duplicati
              const dbIds = new Set(dbLogs.map(l => l.id));
              allLogs = [...dbLogs, ...parsed.filter(l => !dbIds.has(l.id))];
           } catch (e) {
              console.warn('Errore nel caricamento logs locali:', e);
           }
        }
        setLogs(allLogs);
     };
     fetchConfig();

     // Carica i messaggi e interventi di emergenza dal localStorage
     const savedEmergencyMessages = localStorage.getItem('follonica_emergency_messages');
     const savedEmergencyInterventions = localStorage.getItem('follonica_emergency_interventions');
     
     if (savedEmergencyMessages) {
        try {
           const parsed = JSON.parse(savedEmergencyMessages);
           setEmergencyMessagesState(parsed.map((msg: any) => ({
              ...msg,
              timestamp: new Date(msg.timestamp)
           })));
        } catch (e) {
           console.warn('Errore nel caricamento dei messaggi di emergenza:', e);
        }
     }

     if (savedEmergencyInterventions) {
        try {
           const parsed = JSON.parse(savedEmergencyInterventions);
           setEmergencyInterventionsState(parsed.map((task: any) => ({
              ...task,
              createdAt: new Date(task.createdAt)
           })));
        } catch (e) {
           console.warn('Errore nel caricamento degli interventi di emergenza:', e);
        }
     }

     const savedEmergencyTeamTasks = localStorage.getItem('follonica_emergency_team_tasks');
     if (savedEmergencyTeamTasks) {
        try {
           const parsed = JSON.parse(savedEmergencyTeamTasks);
           if (Array.isArray(parsed) && parsed.every(item => typeof item === 'string')) {
              const cleaned = parsed.map(item => item.trim()).filter(Boolean);
              if (cleaned.length > 0) {
                 setEmergencyTeamTasksState(cleaned);
              }
           }
        } catch (e) {
           console.warn('Errore nel caricamento compiti squadre emergenza:', e);
        }
     }

     const sub = db.subscribeToRealtime(
        () => {}, () => {}, () => {}, () => {},
        async (payload) => {
           if (payload.table === 'shifts' || payload.table === 'GENERIC') setShiftsState(await db.fetchShifts());
           if (payload.table === 'fixed_teams' || payload.table === 'GENERIC') setFixedTeamsState(await db.fetchFixedTeams());
           if (payload.table === 'intervention_types' || payload.table === 'GENERIC') setInterventionTypesState(dedupeTypesByName(await db.fetchInterventionTypes()));
           if (payload.table === 'app_settings' || payload.table === 'GENERIC') {
              setEmailSettingsState(await db.fetchEmailSettings());
              setSecurityPasswordState(await db.fetchSecurityPassword());
              await refreshPersonnelLists('realtime:app_settings');
           }
           if (payload.table === 'sectors' || payload.table === 'GENERIC') setSectorsState(dedupeSectorsByName(await db.fetchSectors()));
           if (payload.table === 'qualifications' || payload.table === 'GENERIC') setQualificationsState(await db.fetchQualifications());
        }
     );

     const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
           refreshDynamicLists('visibility');
           refreshPersonnelLists('visibility');
        }
     };

     const handleFocus = () => {
        refreshDynamicLists('focus');
        refreshPersonnelLists('focus');
     };

     document.addEventListener('visibilitychange', handleVisibilityChange);
     window.addEventListener('focus', handleFocus);

     let intervalId: any;
     if (supabase) {
        intervalId = setInterval(() => {
           refreshDynamicLists('poll');
           refreshPersonnelLists('poll');
        }, 45000);
     }

     return () => { 
        if (sub && typeof sub.unsubscribe === 'function') {
           const result = sub.unsubscribe();
           // Handle both sync and async unsubscribe
           if (result && typeof (result as any).catch === 'function') {
              (result as any).catch((error: any) => {
                 console.warn('[CLEANUP] Error unsubscribing from config channel:', error);
              });
           }
        }
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('focus', handleFocus);
        if (intervalId) clearInterval(intervalId);
     };
  }, [refreshDynamicLists, refreshPersonnelLists]);

  const setInterventionTypes = async (data: InterventionTypeDefinition[]) => {
     const normalizedData = dedupeTypesByName(data);
     setInterventionTypesState(normalizedData);
     localStorage.setItem('follonica_types', JSON.stringify(normalizedData));
     const current = await db.fetchInterventionTypes();
     const newIds = new Set(normalizedData.map(d => d.id));
     const toDelete = current.filter(c => !newIds.has(c.id));
     await Promise.all(toDelete.map(d => db.deleteInterventionType(d.id)));
     await Promise.all(normalizedData.map(d => db.saveInterventionType(d)));
  };

  const setEmailSettings = async (data: EmailSettings) => {
     setEmailSettingsState(data);
     await db.saveEmailSettings(data);
  };

  const setShifts = async (data: Shift[]) => {
     setShiftsState(data);
     const current = await db.fetchShifts();
     const newIds = new Set(data.map(s => s.id));
     const toDelete = current.filter(s => !newIds.has(s.id));
     await Promise.all(toDelete.map(s => db.deleteShift(s.id)));
     await Promise.all(data.map(s => db.saveShift(s)));
  };

  const setFixedTeams = async (data: FixedMaintenanceTeam[]) => {
     setFixedTeamsState(data);
     for (const t of data) await db.saveFixedTeam(t);
  };

  const setSectors = async (data: SectorDefinition[]) => {
     const normalizedData = dedupeSectorsByName(data);
     setSectorsState(normalizedData);
     const current = await db.fetchSectors();
     const newIds = new Set(normalizedData.map(d => d.id));
     const toDelete = current.filter(c => !newIds.has(c.id));
     await Promise.all(toDelete.map(d => db.deleteSector(d.id)));
     await Promise.all(normalizedData.map(d => db.saveSector(d)));
  };

  const setQualifications = async (data: Qualification[]) => {
     setQualificationsState(data);
     const current = await db.fetchQualifications();
     const newIds = new Set(data.map(d => d.id));
     const toDelete = current.filter(c => !newIds.has(c.id));
     await Promise.all(toDelete.map(d => db.deleteQualification(d.id)));
     await Promise.all(data.map(d => db.saveQualification(d)));
  };

  const setPoliceOfficersWrapped = (data: Personnel[]) => {
     setPoliceOfficers(data);
     db.savePoliceOfficers(data).catch((e) => {
        console.warn('[CONFIG] Errore sync Polizia Locale su app_settings:', e);
     });
     console.log('[CONFIG] Stato Polizia Locale aggiornato:', data.length, 'agenti (salvataggio in corso...)');
  };

  const setMunicipalWorkersWrapped = (data: Personnel[]) => {
     try {
        // Lock "empty" utile solo in offline locale.
        // Con Supabase online non deve bloccare il rilancio remoto.
        if (!supabase && data.length === 0) {
           localStorage.setItem('follonica_municipal_workers_lock_empty', '1');
        } else {
           localStorage.removeItem('follonica_municipal_workers_lock_empty');
        }
     } catch (e) {
        console.warn('[CONFIG] Impossibile aggiornare lock empty operatori:', e);
     }
     setMunicipalWorkers(data);
     db.saveMunicipalWorkers(data).catch((e) => {
        console.warn('[CONFIG] Errore sync Personale Comunale su app_settings:', e);
     });
     console.log('[CONFIG] Stato Personale Comunale aggiornato:', data.length, 'persone (salvataggio in corso...)');
  };

  const setVolunteerTeamsWrapped = (data: VolunteerTeam[]) => {
     setVolunteerTeams(data);
     db.saveVolunteerTeams(data).catch((e) => {
        console.warn('[CONFIG] Errore sync Team Volontari su app_settings:', e);
     });
     console.log('[CONFIG] Stato Team Volontari aggiornato:', data.length, 'team (salvataggio in corso...)');
  };

  const setSecurityPassword = async (pass: string) => {
     setSecurityPasswordState(pass);
     await db.saveSecurityPassword(pass);
  };

  const setEmergencyTeamTasks = (tasks: string[]) => {
     const cleaned = tasks.map(task => task.trim()).filter(Boolean);
     const next = cleaned.length > 0 ? cleaned : DEFAULT_EMERGENCY_TEAM_TASKS;
     setEmergencyTeamTasksState(next);
     localStorage.setItem('follonica_emergency_team_tasks', JSON.stringify(next));
  };

  const addLog = (userId: string, action: UserLog['action'], details: string) => {
     const newLog: UserLog = {
        id: generateUUID(),
        userId,
        action,
        details,
        timestamp: new Date()
     };
     // Aggiorna lo stato locale immediatamente
     setLogs(prev => [newLog, ...prev]);
     
     // Salva nel localStorage come backup
     try {
        const currentJson = localStorage.getItem('follonica_logs');
        let current: UserLog[] = [];
        if (currentJson) {
           try {
              current = JSON.parse(currentJson).map((log: any) => ({
                 ...log,
                 timestamp: new Date(log.timestamp)
              }));
           } catch (e) {
              console.warn('Errore nel parsing logs locali:', e);
           }
        }
        const updated = [newLog, ...current];
        const serialized = JSON.stringify(updated);
        localStorage.setItem('follonica_logs', serialized);
     } catch (e) {
        console.warn('Errore nel salvataggio logs nel localStorage:', e);
     }
     
     // Salva nel database Supabase (async, non aspettare)
     db.saveLog(newLog).catch((e) => {
        console.warn('Errore nel salvataggio log remoto:', e);
     });
  };

  /**
   * Salva un messaggio di emergenza in localStorage
   */
  const saveEmergencyMessage = (message: Message) => {
     // Leggi il valore corrente da localStorage per evitare race conditions
     const currentJson = localStorage.getItem('follonica_emergency_messages');
     let current: Message[] = [];
     if (currentJson) {
        try {
           current = JSON.parse(currentJson).map((msg: any) => ({
              ...msg,
              timestamp: new Date(msg.timestamp)
           }));
        } catch (e) {
           console.warn('Errore nel parsing messaggi di emergenza:', e);
        }
     }
     
     const updated = [...current, message];
     setEmergencyMessagesState(updated);
     localStorage.setItem('follonica_emergency_messages', JSON.stringify(updated));
  };

  /**
   * Recupera i messaggi di emergenza salvati localmente
   */
  const getEmergencyMessages = (): Message[] => {
     return emergencyMessages;
  };

  /**
   * Cancella un messaggio di emergenza dal localStorage
   */
  const deleteEmergencyMessage = (messageId: string) => {
     const updated = emergencyMessages.filter(msg => msg.id !== messageId);
     setEmergencyMessagesState(updated);
     localStorage.setItem('follonica_emergency_messages', JSON.stringify(updated));
  };

  /**
   * Salva un intervento di emergenza in localStorage
   */
  const saveEmergencyIntervention = (task: Task) => {
     // Leggi il valore corrente da localStorage per evitare race conditions
     const currentJson = localStorage.getItem('follonica_emergency_interventions');
     let current: Task[] = [];
     if (currentJson) {
        try {
           current = JSON.parse(currentJson).map((t: any) => ({
              ...t,
              createdAt: new Date(t.createdAt)
           }));
        } catch (e) {
           console.warn('Errore nel parsing interventi di emergenza:', e);
        }
     }
     
     const existing = current.findIndex(t => t.id === task.id);
     let updated: Task[];
     
     if (existing >= 0) {
        updated = [...current];
        updated[existing] = task;
     } else {
        updated = [task, ...current];
     }
     
     setEmergencyInterventionsState(updated);
     localStorage.setItem('follonica_emergency_interventions', JSON.stringify(updated));
  };

  /**
   * Recupera gli interventi di emergenza salvati localmente
   */
  const getEmergencyInterventions = (): Task[] => {
     return emergencyInterventions;
  };

  /**
   * Cancella un intervento di emergenza dal localStorage
   */
  const deleteEmergencyIntervention = (taskId: string) => {
     const updated = emergencyInterventions.filter(task => task.id !== taskId);
     setEmergencyInterventionsState(updated);
     localStorage.setItem('follonica_emergency_interventions', JSON.stringify(updated));
  };

  /**
   * Pulisce tutti i dati di emergenza salvati localmente (quando l'emergenza termina)
   */
  const clearEmergencyData = () => {
     setEmergencyMessagesState([]);
     setEmergencyInterventionsState([]);
     localStorage.removeItem('follonica_emergency_messages');
     localStorage.removeItem('follonica_emergency_interventions');
  };

  return {
     interventionTypes, setInterventionTypes,
     emailSettings, setEmailSettings,
     shifts, setShifts,
     fixedTeams, setFixedTeams,
     sectors, setSectors,
     qualifications, setQualifications,
     securityPassword, setSecurityPassword,
     logs, addLog,
     volunteerTeams, setVolunteerTeams: setVolunteerTeamsWrapped,
     municipalWorkers, setMunicipalWorkers: setMunicipalWorkersWrapped,
     policeOfficers, setPoliceOfficers: setPoliceOfficersWrapped,
     emergencyTeamTasks, setEmergencyTeamTasks,
     emergencyMessages, getEmergencyMessages, saveEmergencyMessage, deleteEmergencyMessage,
     emergencyInterventions, getEmergencyInterventions, saveEmergencyIntervention, deleteEmergencyIntervention,
     clearEmergencyData
  };
};
