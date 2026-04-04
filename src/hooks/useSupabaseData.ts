
import { useState, useEffect, useRef, useCallback } from 'react';
import * as db from '../services/supabaseService';
import * as emergencyComms from '../services/emergencyCommsService';
import { supabase } from '../supabaseClient';
import { Task, User, Message, RoadBlock, Role } from '../types';

export const useSupabaseData = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [emergencyMessages, setEmergencyMessages] = useState<Message[]>([]);
  const [roadBlocks, setRoadBlocks] = useState<RoadBlock[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  
  // Utilizziamo un ref per i task per avere sempre l'ultimo stato disponibile nelle closure degli eventi
  const tasksRef = useRef<Task[]>([]);
  useEffect(() => { tasksRef.current = tasks; }, [tasks]);

  const prevTasksLen = useRef(0);
  const prevMsgsLen = useRef(0);
  
  // Flag per evitare che fetchData venga chiamato contemporaneamente (causa duplicati)
  const isFetchingRef = useRef(false);
  
  const createMessageId = () =>
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const fetchData = useCallback(async () => {
     // Evita fetch concorrenti che potrebbero causare duplicati
     if (isFetchingRef.current) {
        console.log('[FETCH_DATA] Fetch già in corso, ignoro richiesta concorrente');
        return;
     }
     
     isFetchingRef.current = true;
     try {
        const t = await db.fetchTasks();
        setTasks(t);
        
        const u = await db.fetchUsers();
        // DEDUPLICAZIONE SAFEGUARD: Rimuove utenti duplicati se fetchUsers li restituisce
        const uniqueUsers = Array.from(
          new Map(u.map(user => [user.id, user])).values()
        );
        setUsers(uniqueUsers);
        
        const m = await db.fetchMessages();
        setMessages(m);
        
        // Carica messaggi emergenza separati
        const em = await emergencyComms.fetchEmergencyMessages();
        setEmergencyMessages(em);

        const b = await db.fetchRoadBlocks();
        setRoadBlocks(b);
     } catch (err) {
        console.error("Errore caricamento dati:", err);
     } finally {
        isFetchingRef.current = false;
     }
  }, []);

  useEffect(() => {
    // CLEANUP INIZIALE: Deduplica localStorage se ha duplicati residui da sessioni precedenti
    try {
      const stored = localStorage.getItem('follonica_users');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const dedupedByIdMap = new Map(parsed.map((u: any) => [u.id, u]));
          if (dedupedByIdMap.size < parsed.length) {
            console.log(`[STARTUP_CLEANUP] Detected ${parsed.length - dedupedByIdMap.size} duplicate users in localStorage, cleaning up...`);
            localStorage.setItem('follonica_users', JSON.stringify(Array.from(dedupedByIdMap.values())));
          }
        }
      }
    } catch (e) {
      console.warn('[STARTUP_CLEANUP] Error cleaning up localStorage:', e);
    }

    // Caricamento iniziale
    fetchData();

    // Sottoscrizione per messaggi di emergenza
    const emergencyChannel = emergencyComms.subscribeToEmergencyComms(
      (newMsg) => {
        setEmergencyMessages(prev => 
          prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg]
        );
      },
      (error) => {
        console.error('[EMERGENCY_COMMS] Subscription error:', error);
      }
    );

    // Sottoscrizione agli eventi ordinari (Realtime o LocalStorage Sync)
    const channel = db.subscribeToRealtime(
       (payload) => { 
           // Se siamo in localhost, ignoriamo gli update granulari e facciamo un fetch pulito
           // per evitare conflitti di versione
           if (!supabase) {
              fetchData();
              return;
           }

           if (payload.eventType === 'INSERT') {
               const newTask = db.mapTaskFromDB(payload.new);
                setTasks(prev => {
                    const existingIndex = prev.findIndex(t => t.id === newTask.id);
                    if (existingIndex !== -1) {
                        const newTasks = [...prev];
                        newTasks[existingIndex] = newTask;
                        return newTasks;
                    }
                    return [newTask, ...prev];
                });
           } else if (payload.eventType === 'UPDATE') {
               const updated = db.mapTaskFromDB(payload.new);
               setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
           } else if (payload.eventType === 'DELETE') {
               setTasks(prev => prev.filter(t => t.id !== payload.old.id));
           } else if (payload.eventType === 'RELOAD') {
               fetchData();
           }
       }, 
       (newMsg) => {
          setMessages(prev => prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg]);
       },
       (payload) => { 
           if (!supabase) { db.fetchRoadBlocks().then(setRoadBlocks); return; }
           if (payload.eventType === 'INSERT') {
               setRoadBlocks(prev => [...prev, db.mapRoadBlockFromDB(payload.new)]);
           } else if (payload.eventType === 'UPDATE') {
               const updated = db.mapRoadBlockFromDB(payload.new);
               setRoadBlocks(prev => prev.map(b => b.id === updated.id ? updated : b));
           } else if (payload.eventType === 'DELETE') {
               setRoadBlocks(prev => prev.filter(b => b.id !== payload.old.id));
           } else if (payload.eventType === 'RELOAD') {
               db.fetchRoadBlocks().then(setRoadBlocks);
           }
       },
       () => { fetchData(); },
       (payload) => { 
          const settingKey = payload?.new?.setting_key || payload?.old?.setting_key;
          if (payload?.table === 'app_settings' && settingKey === 'login_users') {
             fetchData();
          }
       }
    );

    // Polling fallback: se non abbiamo una connessione sempre attiva, effettuiamo un fetch periodico
    // Ma solo per database remoto - il localStorage sync è real-time
    let intervalId: any;
    if (supabase) {
       // Polling meno aggressivo: ogni 60 secondi solo per verificare inconsistenze
       intervalId = setInterval(() => {
          try {
             fetchData();
          } catch (error) {
             console.error('[POLLING] Error during polling refresh:', error);
          }
       }, 60000); // Every 60 seconds (reduced from 30)
    }

    return () => { 
       // Cleanup subscription properly
       if (channel && typeof channel.unsubscribe === 'function') {
          const result = channel.unsubscribe();
          // Handle both sync and async unsubscribe
          if (result && typeof (result as any).catch === 'function') {
             (result as any).catch((error: any) => {
                console.warn('[CLEANUP] Error unsubscribing from channel:', error);
             });
          }
       }
       // Cleanup emergency channel
       if (emergencyChannel && typeof emergencyChannel.unsubscribe === 'function') {
          const result = emergencyChannel.unsubscribe();
          if (result && typeof (result as any).catch === 'function') {
             (result as any).catch((error: any) => {
                console.warn('[CLEANUP] Error unsubscribing from emergency channel:', error);
             });
          }
       }
       if (intervalId) clearInterval(intervalId);
    };
  }, [fetchData]); 

  useEffect(() => {
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      // Dopo login/logout/token refresh ricarichiamo i dataset protetti (es. profiles).
      fetchData();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [fetchData]);

  // --- ACTIONS ---

  const handleSaveTask = async (task: Task) => {
     const existingTask = tasks.find(t => t.id === task.id);

     // 1. Aggiornamento atomico dello stato locale IMMEDIATAMENTE
     setTasks(prev => {
        const idx = prev.findIndex(t => t.id === task.id);
        if (idx >= 0) {
           const next = [...prev];
           next[idx] = task;
           return next;
        }
        return [task, ...prev];
     });

     // 2. Persistenza fisica (LocalStorage o DB)
     try {
         const savedTask = await db.saveTask(task);
        if (!savedTask) {
           throw new Error('Task save returned an empty result.');
        }

        // Sincronizza con il valore salvato dal DB (che potrebbe avere modifiche server-side)
        if (savedTask) setTasks(prev => prev.map(t => t.id === savedTask.id ? savedTask : t));
         console.log('[TASK SAVED] Task successfully persisted:', savedTask.id);

     } catch (error) {
        console.error("❌ Errore salvataggio task:", error);
        // IMPORTANTE: NON cancellare il task dal state - mantieni la copia locale
        // Il task è comunque salvato in localStorage, non rollback
        console.warn('[FALLBACK] Task mantenuto in stato locale, sarà sincronizzato al prossimo refresh');
        // Non lanciare errore silenziosamente - il task è comunque disponibile
     }
  };

  const handleDeleteTask = async (taskId: string) => {
     const taskToDelete = tasks.find(t => t.id === taskId);
     setTasks(prev => prev.filter(t => t.id !== taskId));
     
     try {
        await db.deleteTask(taskId);
     } catch (error) {
        console.error("Errore eliminazione task:", error);
        // Rollback
        if (taskToDelete) {
           setTasks(prev => [...prev, taskToDelete]);
        }
        throw error;
     }
  };

  const handleSendMessage = async (
    text: string,
    userId: string,
    taskId?: string,
    channel?: 'STANDARD' | 'EMERGENCY',
    messageId?: string
  ) => {
     const clientMessageId = messageId || createMessageId();
     const newMsg: Message = {
        id: clientMessageId,
        senderId: userId,
        text,
        timestamp: new Date(),
        taskId,
        channel
     };
     // Aggiungi il messaggio allo stato IMMEDIATAMENTE
     setMessages(prev => (prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg]));

     try {
        const savedMessage = await db.sendMessage(newMsg);
        if (!savedMessage) {
           throw new Error('Message save returned an empty result.');
        }

        // Sincronizza con il messaggio salvato dal DB
        setMessages(prev => {
           const withoutLocalDraft = prev.filter(m => m.id !== clientMessageId);
           if (withoutLocalDraft.some(m => m.id === savedMessage.id)) {
              return withoutLocalDraft;
           }
           return [...withoutLocalDraft, savedMessage];
        });
        console.log('[MESSAGE SENT] Message persisted:', savedMessage.id);

        return savedMessage;
     } catch (error) {
        console.error("❌ Errore invio messaggio:", error);
        // IMPORTANTE: NON cancellare il messaggio - mantieni la copia locale
        console.warn('[FALLBACK] Messaggio mantenuto in stato locale, sarà sincronizzato al prossimo refresh');
        // Non lanciare errore silenziosamente - il messaggio è comunque disponibile
        // throw error;
     }
  };

  const handleUpdateRoadBlocks = async (blocks: RoadBlock[]) => {
     const currentIds = new Set(blocks.map(b => b.id));
     const removedBlocks = roadBlocks.filter(b => !currentIds.has(b.id));
     await Promise.all(removedBlocks.map(b => db.deleteRoadBlock(b.id)));
     await Promise.all(blocks.map(b => db.saveRoadBlock(b)));
     setRoadBlocks(blocks);
  };

  const handleUpdateUserStatus = (userId: string, isOnline: boolean) => {
     db.updateUserStatus(userId, isOnline);
     setUsers(prev => prev.map(u => u.id === userId ? { ...u, isOnline } : u));
  };

  const handleUpdateUserLocation = (userId: string, location: {x: number, y: number}) => {
     db.updateUserLocation(userId, location);
  };

  const handleManageUsers = (newUsers: User[]) => {
      // DEDUPLICAZIONE: Rimuove qualsiasi possibile duplicato negli utenti passati
      const uniqueNewUsers = Array.from(
        new Map(newUsers.map(u => [u.id, u])).values()
      );
      
      const previousUsers = users;
      const currentIds = new Set(uniqueNewUsers.map(u => u.id));
      setUsers(uniqueNewUsers);

      (async () => {
        try {
          const removedUsers = previousUsers.filter(u => !currentIds.has(u.id));
          await Promise.all(removedUsers.map((u) => db.deleteUser(u.id)));
          await db.syncProfiles(uniqueNewUsers);
        } catch (error) {
          console.error('[USERS] Errore durante la sincronizzazione utenti:', error);
        }
      })();
  };

  const handleSendEmergencyMessage = async (
    text: string,
    userId: string,
    taskId?: string,
    messageId?: string
  ) => {
     const clientMessageId = messageId || createMessageId();
     const newMsg: Message = {
        id: clientMessageId,
        senderId: userId,
        text,
        timestamp: new Date(),
        taskId,
        channel: 'EMERGENCY'
     };
     // Aggiungi il messaggio allo stato IMMEDIATAMENTE
     setEmergencyMessages(prev => (prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg]));

     try {
        const savedMessage = await emergencyComms.sendEmergencyMessage(newMsg);
        if (!savedMessage) {
           throw new Error('Emergency message save returned an empty result.');
        }

        // Sincronizza con il messaggio salvato dal DB
        setEmergencyMessages(prev => {
           const withoutLocalDraft = prev.filter(m => m.id !== clientMessageId);
           if (withoutLocalDraft.some(m => m.id === savedMessage.id)) {
              return withoutLocalDraft;
           }
           return [...withoutLocalDraft, savedMessage];
        });
        console.log('[EMERGENCY_MESSAGE_SENT] Message persisted:', savedMessage.id);

        return savedMessage;
     } catch (error) {
        console.error("❌ Errore invio messaggio emergenza:", error);
        // IMPORTANTE: NON cancellare il messaggio - mantieni la copia locale
        console.warn('[FALLBACK] Messaggio emergenza mantenuto in stato locale, sarà sincronizzato al prossimo refresh');
     }
  };

  return {
     tasks, setTasks,
     messages, setMessages,
     emergencyMessages, setEmergencyMessages,
     roadBlocks, setRoadBlocks,
     users, setUsers: handleManageUsers, 
     saveTask: handleSaveTask,
     deleteTask: handleDeleteTask,
     sendMessage: handleSendMessage,
     sendEmergencyMessage: handleSendEmergencyMessage,
     updateRoadBlocks: handleUpdateRoadBlocks,
     updateUserStatus: handleUpdateUserStatus,
     updateUserLocation: handleUpdateUserLocation,
     prevTasksLen, prevMsgsLen
  };
};
