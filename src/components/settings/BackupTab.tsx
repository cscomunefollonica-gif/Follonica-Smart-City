import React, { useRef, useState } from 'react';
import { Download, Upload, CheckCircle, AlertTriangle, Database } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import * as db from '../../services/supabaseService';

const buildLocalStorageSnapshot = () => {
  const snapshot: Record<string, unknown> = {};
  const keys = Object.keys(localStorage)
    .filter((key) => key.startsWith('follonica_'))
    .sort();

  keys.forEach((key) => {
    const value = localStorage.getItem(key);
    if (value === null) return;
    try {
      snapshot[key] = JSON.parse(value);
    } catch {
      snapshot[key] = value;
    }
  });

  return snapshot;
};

const BackupTab: React.FC = () => {
  const { currentUser, isEmergencyMode, trackingFrequency, data, config, theme } = useApp();
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const safePersistValue = (key: string, value: unknown) => {
    if (typeof value === 'string') {
      localStorage.setItem(key, value);
      return;
    }
    localStorage.setItem(key, JSON.stringify(value ?? null));
  };

  const restoreBackupFromPayload = (payload: any) => {
    const snapshot = payload?.localStorageSnapshot && typeof payload.localStorageSnapshot === 'object'
      ? payload.localStorageSnapshot
      : null;

    const keysToRemove = Object.keys(localStorage).filter((key) => key.startsWith('follonica_'));
    keysToRemove.forEach((key) => localStorage.removeItem(key));

    if (snapshot) {
      Object.entries(snapshot).forEach(([key, value]) => {
        if (!key.startsWith('follonica_')) return;
        safePersistValue(key, value);
      });
      return;
    }

    const datasets = payload?.datasets || {};
    const appState = payload?.appState || {};
    const usersDataset = datasets.users || datasets.loginUsers;
    const municipalWorkersDataset = datasets.municipalWorkers || datasets.operators;

    if (usersDataset) safePersistValue('follonica_users', usersDataset);
    if (datasets.tasks) safePersistValue('follonica_tasks', datasets.tasks);
    if (datasets.messages) safePersistValue('follonica_messages', datasets.messages);
    if (datasets.roadBlocks) safePersistValue('follonica_roadblocks', datasets.roadBlocks);
    if (datasets.logs) safePersistValue('follonica_logs', datasets.logs);
    if (datasets.shifts) safePersistValue('follonica_shifts', datasets.shifts);
    if (datasets.fixedTeams) safePersistValue('follonica_fixed_teams', datasets.fixedTeams);
    if (datasets.volunteerTeams) safePersistValue('follonica_volunteer_teams', datasets.volunteerTeams);
    if (municipalWorkersDataset) safePersistValue('follonica_municipal_workers', municipalWorkersDataset);
    if (datasets.policeOfficers) safePersistValue('follonica_police_officers', datasets.policeOfficers);
    if (datasets.interventionTypes) safePersistValue('follonica_types', datasets.interventionTypes);
    if (datasets.sectors) safePersistValue('follonica_sectors', datasets.sectors);
    if (datasets.qualifications) safePersistValue('follonica_qualifications', datasets.qualifications);
    if (datasets.emergencyTeamTasks) safePersistValue('follonica_emergency_team_tasks', datasets.emergencyTeamTasks);
    if (datasets.emergencyMessages) safePersistValue('follonica_emergency_messages', datasets.emergencyMessages);
    if (datasets.emergencyInterventions) safePersistValue('follonica_emergency_interventions', datasets.emergencyInterventions);
    if (datasets.emailSettings) safePersistValue('follonica_email_settings', datasets.emailSettings);
    if (datasets.securityPassword) safePersistValue('follonica_sec_pass', datasets.securityPassword);

    if (appState.theme) safePersistValue('follonica_theme', appState.theme);
    if (appState.activeUserId) safePersistValue('follonica_session_user', appState.activeUserId);
  };

  const syncImportedDatasets = async (datasets: any) => {
    if (!datasets || typeof datasets !== 'object') return;
    const usersDataset = datasets.users || datasets.loginUsers;
    const municipalWorkersDataset = datasets.municipalWorkers || datasets.operators;

    if (Array.isArray(usersDataset)) {
      await db.syncProfiles(usersDataset);
    }
    if (Array.isArray(datasets.interventionTypes)) {
      await config.setInterventionTypes(datasets.interventionTypes);
    }
    if (Array.isArray(datasets.sectors)) {
      await config.setSectors(datasets.sectors);
    }
    if (Array.isArray(datasets.qualifications)) {
      await config.setQualifications(datasets.qualifications);
    }
    if (Array.isArray(datasets.shifts)) {
      await config.setShifts(datasets.shifts);
    }
    if (Array.isArray(datasets.fixedTeams)) {
      await config.setFixedTeams(datasets.fixedTeams);
    }
    if (Array.isArray(datasets.volunteerTeams)) {
      await db.saveVolunteerTeams(datasets.volunteerTeams);
    }
    if (Array.isArray(municipalWorkersDataset)) {
      await db.saveMunicipalWorkers(municipalWorkersDataset);
    }
    if (Array.isArray(datasets.policeOfficers)) {
      await db.savePoliceOfficers(datasets.policeOfficers);
    }
    if (datasets.emailSettings) {
      await config.setEmailSettings(datasets.emailSettings);
    }
    if (typeof datasets.securityPassword === 'string') {
      await config.setSecurityPassword(datasets.securityPassword);
    }
    if (Array.isArray(datasets.emergencyTeamTasks)) {
      config.setEmergencyTeamTasks(datasets.emergencyTeamTasks);
    }
  };

  const createBackup = () => {
    try {
      const payload = {
        metadata: {
          app: 'Follonica Smart City',
          formatVersion: 1,
          exportedAt: new Date().toISOString(),
          exportedBy: currentUser?.name || 'Sistema',
        },
        appState: {
          isEmergencyMode,
          trackingFrequency,
          theme: theme.theme,
          activeUserId: currentUser?.id || null,
        },
        datasets: {
          loginUsers: data.users,
          users: data.users,
          tasks: data.tasks,
          messages: data.messages,
          roadBlocks: data.roadBlocks,
          logs: config.logs,
          shifts: config.shifts,
          fixedTeams: config.fixedTeams,
          volunteerTeams: config.volunteerTeams,
          operators: config.municipalWorkers,
          municipalWorkers: config.municipalWorkers,
          policeOfficers: config.policeOfficers,
          interventionTypes: config.interventionTypes,
          sectors: config.sectors,
          qualifications: config.qualifications,
          emergencyTeamTasks: config.emergencyTeamTasks,
          emergencyMessages: config.emergencyMessages,
          emergencyInterventions: config.emergencyInterventions,
          emailSettings: config.emailSettings,
          securityPassword: config.securityPassword,
        },
        localStorageSnapshot: buildLocalStorageSnapshot(),
      };

      const json = JSON.stringify(payload, null, 2);
      const fileName = `follonica-backup-${new Date().toISOString().replace(/[:]/g, '-').slice(0, 19)}.json`;
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);

      setStatus('success');
      setStatusMessage(`Backup creato con successo: ${fileName}`);
    } catch (error) {
      setStatus('error');
      setStatusMessage(`Errore durante il backup: ${error instanceof Error ? error.message : 'Sconosciuto'}`);
    }
  };

  const openImportPicker = () => {
    fileInputRef.current?.click();
  };

  const handleImportBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (!selected) return;

    try {
      const raw = await selected.text();
      const payload = JSON.parse(raw);
      const isValidBackupPayload =
        payload &&
        typeof payload === 'object' &&
        (payload.localStorageSnapshot || payload.datasets || payload.appState);

      if (!isValidBackupPayload) {
        throw new Error('Formato backup non riconosciuto.');
      }

      const confirmImport = window.confirm(
        "Importare questo backup? L'operazione sostituirà i dati locali correnti e ricaricherà l'app."
      );
      if (!confirmImport) return;

      restoreBackupFromPayload(payload);
      await syncImportedDatasets(payload?.datasets);

      setStatus('success');
      setStatusMessage(
        `Backup importato: ${selected.name}. Ricarico l'app per applicare i dati...`
      );

      window.setTimeout(() => {
        window.location.reload();
      }, 700);
    } catch (error) {
      setStatus('error');
      setStatusMessage(`Errore durante import backup: ${error instanceof Error ? error.message : 'Sconosciuto'}`);
    } finally {
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Database className="text-blue-600" size={22} />
          Backup Completo Dati
        </h3>
        <p className="text-sm text-slate-600 mt-2">
          Esporta un file JSON con tutti i dati correnti dell&apos;app, inclusi utenti, interventi, messaggi, log e
          dati di reperibilità (anagrafiche, turni, squadre, telefoni).
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5 text-sm">
          <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
            <span className="text-slate-500">Utenti</span>
            <div className="font-bold text-slate-800">{data.users.length}</div>
          </div>
          <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
            <span className="text-slate-500">Interventi</span>
            <div className="font-bold text-slate-800">{data.tasks.length}</div>
          </div>
          <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
            <span className="text-slate-500">Messaggi</span>
            <div className="font-bold text-slate-800">{data.messages.length}</div>
          </div>
          <div className="bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
            <span className="text-slate-500">Turni Reperibilità</span>
            <div className="font-bold text-slate-800">{config.shifts.length}</div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportBackup}
          className="hidden"
        />

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            onClick={createBackup}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-3 rounded-xl shadow-lg flex items-center gap-2 active:scale-95 transition-transform"
          >
            <Download size={18} />
            Crea Backup JSON
          </button>
          <button
            onClick={openImportPicker}
            className="bg-slate-700 hover:bg-slate-800 text-white font-bold px-5 py-3 rounded-xl shadow-lg flex items-center gap-2 active:scale-95 transition-transform"
          >
            <Upload size={18} />
            Importa Backup JSON
          </button>
        </div>

        {status !== 'idle' && (
          <div
            className={`mt-4 p-3 rounded-xl border text-sm font-semibold flex items-center gap-2 ${
              status === 'success'
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {status === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
            {statusMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export default BackupTab;
