
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, Task, TrackingFrequency, Role, UserLog } from '../types';
import { useSupabaseData } from '../hooks/useSupabaseData';
import { supabase, isConfigured } from '../supabaseClient';
import { useLocalConfig } from '../hooks/useLocalConfig';
import { useTheme } from '../hooks/useTheme';
import { useGPS } from '../hooks/useGPS';
import { generateEmergencyReport } from '../services/geminiService';
import { normalizeRole } from '../utils/role';
import {
  canAccessEmergency,
  canAccessOrdinary,
  canToggleBetweenModes,
  normalizeAccessScope,
} from '../utils/accessScope';
import { savePersistentBackup } from '../utils/persistentBackup';

interface AppContextType {
  currentUser: User | null;
  activeTab: string;
  isEmergencyMode: boolean;
  trackingFrequency: TrackingFrequency;
  aiReport: string;
  loadingAi: boolean;
  data: ReturnType<typeof useSupabaseData>;
  config: ReturnType<typeof useLocalConfig>;
  theme: ReturnType<typeof useTheme>;
  login: (user: User) => void;
  logout: () => void;
  setActiveTab: (tab: any) => void;
  toggleEmergencyMode: () => void;
  setTrackingFrequency: (freq: TrackingFrequency) => void;
  generateReport: (targetTaskId?: string) => void;
  playSound: () => void;
  isRestoringSession: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [trackingFrequency, setTrackingFrequency] = useState<TrackingFrequency>('OFF');
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  
  const [aiReport, setAiReport] = useState<string>("");
  const [loadingAi, setLoadingAi] = useState(false);

  const data = useSupabaseData(); 
  const config = useLocalConfig(); 
  const theme = useTheme();
  
  useGPS(currentUser, trackingFrequency, data.updateUserLocation);

  const normalizeSessionUser = (user: User): User => ({
    ...user,
    role: normalizeRole(user.role),
    accessScope: normalizeAccessScope(user.accessScope, user.role),
  });

  const applyModeForUser = (user: User) => {
    const scope = normalizeAccessScope(user.accessScope, user.role);
    if (!canAccessOrdinary(scope) && canAccessEmergency(scope)) {
      setIsEmergencyMode(true);
      return;
    }
    if (!canAccessEmergency(scope) && canAccessOrdinary(scope)) {
      setIsEmergencyMode(false);
      return;
    }
    setIsEmergencyMode(false);
  };

  useEffect(() => {
    if (!isRestoringSession) return;
    const savedUserId = localStorage.getItem('follonica_session_user');
    
    if (!savedUserId) { 
      setIsRestoringSession(false); 
      return; 
    }

    if (data.users.length > 0) {
       const user = data.users.find(u => u.id === savedUserId);
       if (user) {
          if (user.expirationDate && new Date() > new Date(user.expirationDate)) {
             alert("Sessione scaduta.");
             localStorage.removeItem('follonica_session_user');
          } else {
             const normalized = normalizeSessionUser(user);
             setCurrentUser(normalized);
             applyModeForUser(normalized);
             data.updateUserStatus(normalized.id, true);
          }
       } 
       setIsRestoringSession(false);
    }
  }, [data.users, isRestoringSession]);

  const login = (user: User) => {
      if (user.expirationDate && new Date() > new Date(user.expirationDate)) {
         alert("Accesso negato: Le credenziali temporanee sono scadute.");
         return;
      }
      if (supabase && isConfigured && user.email && user.password) {
        (async () => {
          try {
            const { data, error } = await supabase.auth.signInWithPassword({
              email: user.email,
              password: user.password,
            });
            if (!error && data.session) {
              return;
            }
            const message = (error?.message || '').toLowerCase();
            const shouldTrySignup =
              message.includes('invalid login') ||
              message.includes('invalid credentials') ||
              message.includes('user not found');
            if (!shouldTrySignup) {
              console.warn('[AUTH] Login Supabase fallito, uso sessione locale:', error?.message);
              return;
            }
            const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
              email: user.email,
              password: user.password,
            });
            if (signUpError) {
              console.warn('[AUTH] Signup Supabase fallito:', signUpError.message);
              return;
            }
            if (!signUpData.session) {
              console.warn('[AUTH] Signup completato ma sessione non attiva (verifica conferma email).');
            }
          } catch (e) {
            console.warn('[AUTH] Errore login Supabase, uso sessione locale:', e);
          }
        })();
      }
      const normalized = normalizeSessionUser(user);
      localStorage.setItem('follonica_session_user', normalized.id);
      setCurrentUser(normalized);
      applyModeForUser(normalized);
      setActiveTab('dashboard');
      data.updateUserStatus(normalized.id, true);
      config.addLog(normalized.id, 'LOGIN', 'Accesso effettuato');
  };

  const logout = () => {
    if (currentUser) {
       data.updateUserStatus(currentUser.id, false);
       config.addLog(currentUser.id, 'LOGOUT', 'Disconnessione');
    }
    if (supabase && isConfigured) {
       supabase.auth.signOut().catch((e) => {
          console.warn('[AUTH] Errore logout Supabase:', e);
       });
    }
    localStorage.removeItem('follonica_session_user');
    setCurrentUser(null);
    setIsEmergencyMode(false);
    setActiveTab('dashboard');
  };

  const toggleEmergencyMode = () => {
     if (!currentUser) return;
     const userScope = normalizeAccessScope(currentUser.accessScope, currentUser.role);
     if (!canToggleBetweenModes(userScope)) {
        alert('Questo account non può cambiare modalità operativa.');
        return;
     }
     const newMode = !isEmergencyMode;
     setIsEmergencyMode(newMode);
     setActiveTab('dashboard');
     config.addLog(currentUser.id, 'EMERGENCY_ACCESS', newMode ? 'Attivazione emergenza' : 'Disattivazione emergenza');
  };

  useEffect(() => {
    if (!currentUser) return;
    const scope = normalizeAccessScope(currentUser.accessScope, currentUser.role);

    if (isEmergencyMode && !canAccessEmergency(scope)) {
      setIsEmergencyMode(false);
      setActiveTab('dashboard');
      return;
    }
    if (!isEmergencyMode && !canAccessOrdinary(scope)) {
      setIsEmergencyMode(true);
      setActiveTab('dashboard');
    }
  }, [currentUser, isEmergencyMode]);

  const generateReport = async (targetTaskId?: string) => {
    setLoadingAi(true);
    const report = await generateEmergencyReport(data.tasks);
    setAiReport(report);
    
    // Se c'è un task selezionato nella War Room, salviamo il report IA lì per persistenza
    if (targetTaskId) {
       const task = data.tasks.find(t => t.id === targetTaskId);
       if (task) {
          data.saveTask({ ...task, aiReport: report }).catch((error) => {
             console.error('Errore salvataggio report IA sul task:', error);
          });
       }
    }
    
    setLoadingAi(false);
  };

  const playSound = () => {
    try {
       const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
       if (!AudioContext) return;
       const ctx = new AudioContext();
       if (ctx.state === 'suspended') ctx.resume().catch(() => {});
       const osc = ctx.createOscillator();
       const gain = ctx.createGain();
       osc.connect(gain);
       gain.connect(ctx.destination);
       osc.type = 'sine';
       osc.frequency.setValueAtTime(880, ctx.currentTime); 
       osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.1);
       gain.gain.setValueAtTime(0.5, ctx.currentTime);
       gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
       osc.start();
       osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
       console.warn("Audio playback failed.");
    }
  };

  useEffect(() => {
     if (data.tasks.length > data.prevTasksLen.current) {
        playSound();
     }
     data.prevTasksLen.current = data.tasks.length;
  }, [data.tasks.length]);

  useEffect(() => {
     if (data.messages.length > data.prevMsgsLen.current) {
        const lastMsg = data.messages[data.messages.length - 1];
        if (currentUser && lastMsg.senderId !== currentUser.id) {
           playSound();
        }
     }
     data.prevMsgsLen.current = data.messages.length;
  }, [data.messages.length]);

  // Monitor emergency messages separately
  useEffect(() => {
     if (data.emergencyMessages.length > 0) {
        const emergencyMsgsRef = { current: 0 };
        if (emergencyMsgsRef.current < data.emergencyMessages.length) {
           const lastEmergencyMsg = data.emergencyMessages[data.emergencyMessages.length - 1];
           if (currentUser && lastEmergencyMsg.senderId !== currentUser.id) {
              playSound();
           }
           emergencyMsgsRef.current = data.emergencyMessages.length;
        }
     }
  }, [data.emergencyMessages.length, playSound, currentUser]);

  useEffect(() => {
    const persistSnapshot = () => {
      savePersistentBackup();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        persistSnapshot();
      }
    };

    // Prima snapshot immediata, poi aggiornamenti durante il ciclo vita.
    persistSnapshot();
    window.addEventListener('beforeunload', persistSnapshot);
    window.addEventListener('local-storage-sync', persistSnapshot as EventListener);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', persistSnapshot);
      window.removeEventListener('local-storage-sync', persistSnapshot as EventListener);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <AppContext.Provider value={{
      currentUser,
      activeTab,
      isEmergencyMode,
      trackingFrequency,
      aiReport,
      loadingAi,
      data,
      config,
      theme,
      login,
      logout,
      setActiveTab,
      toggleEmergencyMode,
      setTrackingFrequency,
      generateReport,
      playSound,
      isRestoringSession
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
