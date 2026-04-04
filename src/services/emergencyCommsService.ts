/**
 * EMERGENCY COMMUNICATIONS SERVICE
 * Gestisce messaggi e comunicazioni SOLO per situazioni di emergenza
 * Completamente isolato dal sistema ordinario
 * 
 * Salvataggio:
 * - Database: messages table con channel='EMERGENCY'
 * - LocalStorage: follonica_emergency_messages (isolato da ordinari)
 * - Real-time: Subscription separata tramite subscribeToEmergencyComms
 */

import { supabase } from '../supabaseClient';
import { Message } from '../types';

// --- LOCAL STORAGE HELPERS (ISOLATO per EMERGENZA) ---
const getLocal = (key: string, def: any = []) => {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return def;
    return JSON.parse(stored);
  } catch (e) {
    console.error(`Error reading ${key} from localStorage`, e);
    return def;
  }
};

const setLocal = (key: string, data: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('emergency-storage-sync', { detail: { key } }));
  } catch (e) {
    console.error(`Error writing ${key} to localStorage`, e);
  }
};

// --- EMERGENCY MESSAGE HELPERS ---

const hydrateEmergencyMessage = (m: any): Message => ({
  ...m,
  timestamp: m.timestamp instanceof Date ? m.timestamp : new Date(m.timestamp || new Date())
});

// --- DATABASE OPERATIONS ---

/**
 * Fetch tutti i messaggi di emergenza dal database
 * Filtro: channel='EMERGENCY'
 */
export const fetchEmergencyMessages = async (): Promise<Message[]> => {
  const localMessages = getLocal('follonica_emergency_messages', [])
    .map((m: any) => hydrateEmergencyMessage(m));

  if (!supabase) {
    console.log('[FETCH_EMERGENCY_MESSAGES] LocalStorage fallback - loaded', localMessages.length, 'messages');
    return localMessages;
  }

  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('channel', 'EMERGENCY')
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('[FETCH_EMERGENCY_MESSAGES] ⚠️ Supabase query error:', error.message);
      console.log('[FETCH_EMERGENCY_MESSAGES] Fallback to LocalStorage - loaded', localMessages.length, 'messages');
      return localMessages;
    }

    const remoteMessages = (data || []).map((m: any) => ({
      id: m.id,
      senderId: m.sender_id,
      taskId: m.task_id,
      text: m.text,
      isSystem: m.is_system,
      channel: 'EMERGENCY' as const,
      timestamp: new Date(m.created_at)
    }));

    // Merge: remote + local non ancora sincronizzati
    const remoteMessageIds = new Set(remoteMessages.map(m => m.id));
    const localOnlyMessages = localMessages.filter(m => !remoteMessageIds.has(m.id));

    if (localOnlyMessages.length > 0) {
      console.log(`[FETCH_EMERGENCY_MESSAGES] ✅ Merged ${remoteMessages.length} remote with ${localOnlyMessages.length} local-only messages.`);
      const finalMessages = [...remoteMessages, ...localOnlyMessages]
        .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
      
      // Aggiorna localStorage con solo i messaggi ancora locali
      setLocal('follonica_emergency_messages', finalMessages.filter(m => localOnlyMessages.some(l => l.id === m.id)));
      return finalMessages;
    }

    console.log('[FETCH_EMERGENCY_MESSAGES] ✅ Loaded', data.length, 'messages from Supabase');
    if (localMessages.length > 0) {
      setLocal('follonica_emergency_messages', []);
    }
    return remoteMessages;

  } catch (e) {
    console.error('[FETCH_EMERGENCY_MESSAGES] ❌ Exception:', e);
    return localMessages;
  }
};

/**
 * Invia un messaggio di emergenza
 * - Salva su DB (channel='EMERGENCY')
 * - Fallback localStorage se DB non disponibile
 */
export const sendEmergencyMessage = async (msg: Message): Promise<Message> => {
  if (!supabase) {
    const msgs = getLocal('follonica_emergency_messages', []);
    const updatedMsgs = [...msgs, msg];
    setLocal('follonica_emergency_messages', updatedMsgs);
    console.log('[LOCAL_EMERGENCY_MESSAGE] Saved to localStorage:', msg.id);
    return msg;
  }

  let { data, error } = await supabase
    .from('messages')
    .insert({
      id: msg.id,
      sender_id: msg.senderId,
      task_id: msg.taskId || null,
      text: msg.text,
      channel: 'EMERGENCY',
      created_at: new Date().toISOString()
    })
    .select()
    .single();

  // Compatibilità schema: se colonna id non accetta client-side, ritenta senza
  if (error && (error.code === '22P02' || error.code === '23502')) {
    const retry = await supabase
      .from('messages')
      .insert({
        sender_id: msg.senderId,
        task_id: msg.taskId || null,
        text: msg.text,
        channel: 'EMERGENCY',
        created_at: new Date().toISOString()
      })
      .select()
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    console.warn('[EMERGENCY_MESSAGE_DB_ERROR] Falling back to localStorage:', error);
    // FALLBACK: Salva in localStorage se il DB fallisce
    const msgs = getLocal('follonica_emergency_messages', []);
    const updatedMsgs = [...msgs, msg];
    setLocal('follonica_emergency_messages', updatedMsgs);
    console.log('[EMERGENCY_MESSAGE_FALLBACK] Saved to localStorage:', msg.id);
    return msg;
  }

  return { 
    ...msg, 
    id: data?.id || msg.id, 
    timestamp: new Date(data?.created_at || new Date().toISOString()) 
  };
};

/**
 * Eliminare un messaggio di emergenza
 */
export const deleteEmergencyMessage = async (messageId: string) => {
  if (!supabase) {
    const msgs = getLocal('follonica_emergency_messages', []);
    setLocal('follonica_emergency_messages', msgs.filter((m: any) => m.id !== messageId));
    return true;
  }

  const { error } = await supabase
    .from('messages')
    .delete()
    .eq('id', messageId)
    .eq('channel', 'EMERGENCY');

  if (error) {
    console.error('Error deleting emergency message:', error);
    return false;
  }
  return true;
};

/**
 * Reality-time subscription per messaggi di emergenza
 * Handler separato dal sistema ordinario
 */
export const subscribeToEmergencyComms = (
  onNewMessage: (msg: Message) => void,
  onError?: (error: any) => void
) => {
  if (!supabase) {
    console.log('[EMERGENCY_SUBSCRIBE] Supabase not available, using localStorage only');
    return null;
  }

  try {
    const channel = supabase
      .channel(`emergency_messages_${Math.random().toString(36).slice(2, 9)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `channel=eq.EMERGENCY`
        },
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            const newMsg: Message = {
              id: payload.new.id,
              senderId: payload.new.sender_id,
              taskId: payload.new.task_id,
              text: payload.new.text,
              isSystem: payload.new.is_system,
              channel: 'EMERGENCY',
              timestamp: new Date(payload.new.created_at)
            };
            onNewMessage(newMsg);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.warn('[EMERGENCY_SUBSCRIBE] Channel error');
          if (onError) onError(new Error('Emergency comms channel error'));
        } else if (status === 'SUBSCRIBED') {
          console.log('[EMERGENCY_SUBSCRIBE] ✅ Subscribed to emergency messages');
        }
      });

    return channel;
  } catch (error) {
    console.error('[EMERGENCY_SUBSCRIBE] Error setting up subscription:', error);
    if (onError) onError(error);
    return null;
  }
};

/**
 * Clear all emergency messages (reset completo)
 */
export const clearAllEmergencyMessages = async (): Promise<{ cleared: number }> => {
  const localMessages = getLocal('follonica_emergency_messages', []);
  const localCount = localMessages.length;

  if (!supabase) {
    setLocal('follonica_emergency_messages', []);
    return { cleared: localCount };
  }

  let remoteCount = 0;
  
  // Count remote first
  const { count, error: countError } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('channel', 'EMERGENCY');
  
  if (!countError && count) {
    remoteCount = count;
  }

  // Delete all emergency messages
  const { error: deleteError } = await supabase
    .from('messages')
    .delete()
    .eq('channel', 'EMERGENCY');

  if (deleteError) {
    console.error('Error clearing emergency messages from database:', deleteError);
    throw deleteError;
  }

  // Clear local
  setLocal('follonica_emergency_messages', []);

  return { cleared: remoteCount + localCount };
};

/**
 * Export tutti i messaggi di emergenza per backup/logging
 */
export const exportEmergencyConversation = async (): Promise<string> => {
  const messages = await fetchEmergencyMessages();
  return JSON.stringify(messages, null, 2);
};
