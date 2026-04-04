
import React, { useRef, useMemo, useState } from 'react';
import { Task, User, TaskStatus, VolunteerTeam, Personnel, Message } from '../types';
import { FileSpreadsheet, Upload, Archive as ArchiveIcon, Printer, CheckCircle, AlertTriangle, X, MapPin, User as UserIcon, Calendar, Camera, FileText, ChevronRight, Trash2, Lock, Users, MessageSquare, Clock, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ArchiveProps {
  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  onDeleteTask?: (taskId: string) => void;
  users: User[];
  volunteerTeams?: VolunteerTeam[];
  municipalWorkers?: Personnel[];
  policeOfficers?: Personnel[];
  messages?: Message[];
  isEmergencyMode?: boolean; 
}

const Archive: React.FC<ArchiveProps> = ({ 
  tasks, setTasks, onDeleteTask, users, 
  volunteerTeams = [], municipalWorkers = [], policeOfficers = [],
  messages = [], isEmergencyMode = false 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modalContentRef = useRef<HTMLDivElement>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // DELETE STATE
  const [deleteModal, setDeleteModal] = useState<{isOpen: boolean, taskId: string | null}>({isOpen: false, taskId: null});
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');

  // --- HELPER: Get assigned personnel for a task ---
  const getAssignedPersonnel = (task: Task) => {
    const assigned = {
      volunteers: [] as Array<{name: string, type: string}>,
      operators: [] as Array<{name: string, type: string}>,
      police: [] as Array<{name: string, type: string}>
    };

    if (task.assignedTeamIds && task.assignedTeamIds.length > 0) {
      // Check volunteer teams
      volunteerTeams.forEach(team => {
        if (task.assignedTeamIds?.includes(team.id)) {
          assigned.volunteers.push({ name: team.name, type: team.type });
        }
      });
      
      // Check municipal workers and operators
      [...municipalWorkers, ...policeOfficers].forEach(person => {
        if (task.assignedTeamIds?.includes(person.id)) {
          if (policeOfficers.find(p => p.id === person.id)) {
            assigned.police.push({ name: person.name, type: 'Ufficiale' });
          } else {
            assigned.operators.push({ name: person.name, type: 'Operatore' });
          }
        }
      });
    }

    return assigned;
  };

  // --- HELPER: Convert coordinate percentages to actual lat/lng ---
  const projectToLatLng = (x: number, y: number): { lat: number; lng: number } => {
    const FOLLONICA_BOUNDS = {
      minLat: 42.9180, 
      maxLat: 42.9550, 
      minLng: 10.7300, 
      maxLng: 10.7900  
    };
    
    const latRange = FOLLONICA_BOUNDS.maxLat - FOLLONICA_BOUNDS.minLat;
    const lngRange = FOLLONICA_BOUNDS.maxLng - FOLLONICA_BOUNDS.minLng;
    const lat = FOLLONICA_BOUNDS.maxLat - (y / 100) * latRange;
    const lng = FOLLONICA_BOUNDS.minLng + (x / 100) * lngRange;
    return { lat, lng };
  };

  // --- HELPER: Get task messages ---
  const getTaskMessages = (taskId: string) => {
    return messages.filter(m => m.taskId === taskId).sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  };

  // --- LOGIC: SHOW HISTORY (Completed OR Archived) FILTERED BY MODE ---
  const historicalTasks = useMemo(() => {
    return tasks.filter(t => 
       // Match mode
       t.isEmergency === isEmergencyMode &&
       // Is historical
       (t.isArchived || t.status === TaskStatus.COMPLETED)
    );
  }, [tasks, isEmergencyMode]);

  // --- EXPORT FUNCTION (CSV compatible with Excel) ---
  const handleExportExcel = () => {
    // CSV Header
    const headers = [
       "ID Intervento",
       "Data Creazione",
       "Titolo",
       "Descrizione",
       "Stato",
       "Priorità",
       "Settore",
       "Origine",
       "Assegnato A",
       "Note/Chiusura"
    ];

    // Helper to escape CSV strings
    // Excel usually expects semicolon (;) in Italy. 
    // Double quotes are used to escape text containing delimiters.
    const escape = (text: string | undefined) => {
       if (!text) return '""';
       // Replace existing quotes with double quotes
       const safeText = text.toString().replace(/"/g, '""').replace(/\n/g, ' '); 
       return `"${safeText}"`;
    };

    // Map tasks to rows
    const rows = historicalTasks.map(t => {
       const assigneeName = users.find(u => u.id === t.assignedTo)?.name || 'Non assegnato';
       const dateStr = new Date(t.createdAt).toLocaleDateString() + ' ' + new Date(t.createdAt).toLocaleTimeString();
       const notes = t.notes ? t.notes.join(' | ') : '';

       return [
          escape(t.id),
          escape(dateStr),
          escape(t.title),
          escape(t.description),
          escape(t.status),
          escape(t.priority),
          escape(t.sector),
          escape(t.origin),
          escape(assigneeName),
          escape(notes)
       ].join(';'); // Separator changed to semicolon for Excel IT compatibility
    });

    // Combine Header and Rows
    const csvContent = [headers.join(';'), ...rows].join('\n');

    // Add BOM (\uFEFF) so Excel opens it with UTF-8 correctly
    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `follonica_report_${isEmergencyMode ? 'EMERGENZA' : 'ORDINARIO'}_${new Date().toISOString().split('T')[0]}.csv`); 
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- IMPORT FUNCTION (JSON) ---
  const handleImportClick = () => {
     fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
     const file = event.target.files?.[0];
     if (!file) return;

     const reader = new FileReader();
     reader.onload = (e) => {
        try {
           const importedTasks = JSON.parse(e.target?.result as string);
           
           if (!Array.isArray(importedTasks)) {
              alert("Il file non contiene un elenco valido di lavori.");
              return;
           }

           // Basic structure validation check on first item
           if (importedTasks.length > 0 && !importedTasks[0].title) {
              alert("Formato dati non riconosciuto.");
              return;
           }
           
           // Merge Strategy: Add only tasks that don't exist by ID to avoid duplicates
           const currentIds = new Set(tasks.map(t => t.id));
           const newTasks = importedTasks.filter((t: Task) => !currentIds.has(t.id));
           
           // Re-hydrate dates because JSON parses them as strings
           const hydratedTasks = newTasks.map((t: any) => ({
              ...t,
              createdAt: new Date(t.createdAt)
           }));

           if (hydratedTasks.length === 0) {
              alert("Nessun nuovo lavoro da importare (tutti i duplicati sono stati ignorati).");
           } else {
              setTasks([...tasks, ...hydratedTasks]);
              alert(`${hydratedTasks.length} lavori importati con successo.`);
           }

        } catch (err) {
           console.error(err);
           alert("Errore durante la lettura del file JSON.");
        }
     };
     reader.readAsText(file);
     event.target.value = '';
  };

  // --- DELETE HANDLERS ---
  const requestDelete = (e: React.MouseEvent, taskId: string) => {
     e.stopPropagation();
     setDeleteModal({isOpen: true, taskId});
     setDeletePassword('');
     setDeleteError('');
  };

  const confirmDelete = () => {
     if (deletePassword !== 'admin') { 
        setDeleteError('Password errata');
        return;
     }
     
     if (deleteModal.taskId && onDeleteTask) {
        onDeleteTask(deleteModal.taskId);
        setDeleteModal({isOpen: false, taskId: null});
        if (selectedTask && selectedTask.id === deleteModal.taskId) {
           setSelectedTask(null);
        }
     }
  };

  // PRINT HANDLER - Print only the selected task detail
  const handlePrintTask = () => {
     if (!selectedTask) return;
     // The CSS media query in index.css handles showing only the modal
     window.print();
  };

  // EXPORT SINGLE TASK TO EXCEL
  const handleExportTaskExcel = () => {
     if (!selectedTask) return;

     const personnel = getAssignedPersonnel(selectedTask);
     const gpsCoords = projectToLatLng(selectedTask.location.x, selectedTask.location.y);
     const taskMessages = getTaskMessages(selectedTask.id);
     const responsibleUser = users.find(u => u.id === (selectedTask.responsibleUserId || selectedTask.assignedTo));

     // Crea un nuovo workbook
     const wb = XLSX.utils.book_new();

     // SHEET 1: REPORT COMPLETO - tutte le info in una scheda
     const reportData: any[] = [
        ['═══════════════════════════════════════════════════════════', '═════════════════════════════════════════'],
        ['RAPPORTO COMPLETO INTERVENTO', ''],
        ['═══════════════════════════════════════════════════════════', '═════════════════════════════════════════'],
        ['', ''],
        
        // SEZIONE 1: IDENTIFICAZIONE
        ['IDENTIFICAZIONE INTERVENTO', ''],
        ['─────────────────────────────', '─────────────────────────────'],
        ['ID Intervento', selectedTask.id],
        ['Titolo', selectedTask.title],
        ['Stato', selectedTask.isArchived ? 'ARCHIVIATO' : 'COMPLETATO'],
        ['Priorità', selectedTask.priority || 'STANDARD'],
        ['Settore', selectedTask.sector],
        ['', ''],

        // SEZIONE 2: DATE E ORARI
        ['DATA E ORARI', ''],
        ['─────────────────────────────', '─────────────────────────────'],
        ['Data Apertura', `${new Date(selectedTask.createdAt).toLocaleDateString()} ${new Date(selectedTask.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`],
        ['Data Chiusura', selectedTask.completedAt ? `${new Date(selectedTask.completedAt).toLocaleDateString()} ${new Date(selectedTask.completedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}` : 'In corso'],
        ['Durata Intervento', selectedTask.completedAt ? `${Math.floor((new Date(selectedTask.completedAt).getTime() - new Date(selectedTask.createdAt).getTime()) / (1000 * 60))} minuti` : 'N/A'],
        ['', ''],

        // SEZIONE 3: UBICAZIONE
        ['UBICAZIONE', ''],
        ['─────────────────────────────', '─────────────────────────────'],
        ['Indirizzo', selectedTask.location.label],
        ['Coordinate GPS', `${gpsCoords.lat.toFixed(8)}° N, ${gpsCoords.lng.toFixed(8)}° E`],
        ['Latitudine', gpsCoords.lat.toFixed(8)],
        ['Longitudine', gpsCoords.lng.toFixed(8)],
        ['', ''],

        // SEZIONE 4: RESPONSABILE
        ['RESPONSABILE INTERVENTO', ''],
        ['─────────────────────────────', '─────────────────────────────'],
        ['Nome', responsibleUser?.name || 'N/A'],
        ['Ruolo', responsibleUser?.role || 'N/A'],
        ['', ''],

        // SEZIONE 5: RICHIESTA INIZIALE
        ['RICHIESTA INIZIALE', ''],
        ['─────────────────────────────', '─────────────────────────────'],
        [selectedTask.description, ''],
        ['', ''],

        // SEZIONE 6: PERSONALE INTERVENUTO - VOLONTARI
        ['PERSONALE INTERVENUTO - VOLONTARI', `TOTALE: ${personnel.volunteers.length}`],
        ['─────────────────────────────', '─────────────────────────────'],
        ...(personnel.volunteers.length > 0 
           ? personnel.volunteers.map((v, idx) => [`${idx + 1}. ${v.name}`, v.type])
           : [['Nessun volontario assegnato', '']]),
        ['', ''],

        // SEZIONE 7: OPERATORI COMUNALI
        ['PERSONALE INTERVENUTO - OPERATORI COMUNALI', `TOTALE: ${personnel.operators.length}`],
        ['─────────────────────────────', '─────────────────────────────'],
        ...(personnel.operators.length > 0 
           ? personnel.operators.map((o, idx) => [`${idx + 1}. ${o.name}`, o.type])
           : [['Nessun operatore assegnato', '']]),
        ['', ''],

        // SEZIONE 8: POLIZIA
        ['PERSONALE INTERVENUTO - POLIZIA', `TOTALE: ${personnel.police.length}`],
        ['─────────────────────────────', '─────────────────────────────'],
        ...(personnel.police.length > 0 
           ? personnel.police.map((p, idx) => [`${idx + 1}. ${p.name}`, p.type])
           : [['Nessuna pattuglia assegnata', '']]),
        ['', ''],

        // SEZIONE 9: REPORT ESECUZIONE
        ['REPORT ESECUZIONE / NOTE', ''],
        ['─────────────────────────────', '─────────────────────────────'],
        ...(selectedTask.notes && selectedTask.notes.length > 0 
           ? selectedTask.notes.map((note, idx) => [`[${idx + 1}] ${new Date().toLocaleDateString()}`, note])
           : [['Nessuna nota registrata', '']]),
        ['', ''],

        // SEZIONE 10: STORICO COMUNICAZIONI
        ['STORICO COMUNICAZIONI', `TOTALE: ${taskMessages.length} messaggi`],
        ['─────────────────────────────', '─────────────────────────────'],
        ...(taskMessages.length > 0 
           ? taskMessages.map((msg, idx) => {
              const sender = users.find(u => u.id === msg.senderId);
              const date = new Date(msg.timestamp);
              return [
                 `[${date.toLocaleDateString()} ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}] ${sender?.name || 'Sistema'}`,
                 msg.text
              ];
           })
           : [['Nessun messaggio registrato', '']]),
        ['', ''],

        // SEZIONE 11: DOCUMENTAZIONE FOTOGRAFICA
        ['DOCUMENTAZIONE FOTOGRAFICA', `TOTALE: ${selectedTask.photos?.length || 0} foto`],
        ['─────────────────────────────', '─────────────────────────────'],
        ...(selectedTask.photos && selectedTask.photos.length > 0 
           ? selectedTask.photos.map((photo, idx) => [`Foto ${idx + 1}`, photo])
           : [['Nessuna foto allegata', '']]),
        ['', ''],

        // RIEPILOGO FINALE
        ['═══════════════════════════════════════════════════════════', '═════════════════════════════════════════'],
        ['FINE RAPPORTO', `Generato: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`],
        ['═══════════════════════════════════════════════════════════', '═════════════════════════════════════════'],
     ];

     const wsReport = XLSX.utils.aoa_to_sheet(reportData);
     wsReport['!cols'] = [{ wch: 40 }, { wch: 60 }];
     
     // Styling per le righe di intestazione
     Object.keys(wsReport).forEach(cell => {
        if (wsReport[cell].v && typeof wsReport[cell].v === 'string') {
           if (wsReport[cell].v.includes('═══')) {
              wsReport[cell].s = { font: { bold: true }, fill: { fgColor: { rgb: 'FF2E3440' } }, alignment: { horizontal: 'center' } };
           }
        }
     });
     
     XLSX.utils.book_append_sheet(wb, wsReport, 'Rapporto Completo');

     // Salva il file
     XLSX.writeFile(wb, `Intervento_${selectedTask.id.slice(0, 8)}_REPORT_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // EXPORT ALL TASKS TO EXCEL
  const handleExportAllExcel = () => {
     const wb = XLSX.utils.book_new();

     // SHEET 1: LISTA GENERALE
     const allTasksData = [
        ['ID', 'Data', 'Titolo', 'Descrizione', 'Settore', 'Operatore', 'Stato', 'Priorità', 'Chiusura'],
        ...historicalTasks.map(t => [
           t.id.slice(0, 8),
           new Date(t.createdAt).toLocaleDateString(),
           t.title,
           t.description,
           t.sector,
           users.find(u => u.id === t.assignedTo)?.name || 'Non assegnato',
           t.isArchived ? 'ARCHIVIATO' : 'COMPLETATO',
           t.priority || 'N/A',
           t.completedAt ? new Date(t.completedAt).toLocaleDateString() : 'N/A'
        ])
     ];

     const wsAll = XLSX.utils.aoa_to_sheet(allTasksData);
     wsAll['!cols'] = [{ wch: 12 }, { wch: 12 }, { wch: 20 }, { wch: 30 }, { wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 10 }, { wch: 12 }];
     XLSX.utils.book_append_sheet(wb, wsAll, 'Riepilogo');

     // SHEET 2: DETTAGLI COMPLETI DI OGNI INTERVENTO
     const dettagliData: any[] = [
        ['', '', '', '', '', '', ''],
        ...historicalTasks.flatMap((task, idx) => {
           const personnel = getAssignedPersonnel(task);
           const gpsCoords = projectToLatLng(task.location.x, task.location.y);
           const responsibleUser = users.find(u => u.id === (task.responsibleUserId || task.assignedTo));
           const taskMessages = getTaskMessages(task.id);
           
           return [
              ['═══════════════════════════════════════════════════════════', '═════════════════════════════════════════'],
              ['INTERVENTO #' + (idx + 1), ''],
              ['', ''],
              ['ID', task.id],
              ['Titolo', task.title],
              ['Descrizione', task.description],
              ['', ''],
              ['Settore', task.sector],
              ['Priorità', task.priority || 'STANDARD'],
              ['Stato', task.isArchived ? 'ARCHIVIATO' : 'COMPLETATO'],
              ['', ''],
              ['Data Apertura', `${new Date(task.createdAt).toLocaleDateString()} ${new Date(task.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`],
              ['Data Chiusura', task.completedAt ? `${new Date(task.completedAt).toLocaleDateString()} ${new Date(task.completedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}` : 'In corso'],
              ['', ''],
              ['Luogo', task.location.label],
              ['Coordinate', `${gpsCoords.lat.toFixed(8)}° N, ${gpsCoords.lng.toFixed(8)}° E`],
              ['', ''],
              ['Responsabile', responsibleUser?.name || 'N/A'],
              ['', ''],
              ['VOLONTARI', `(${personnel.volunteers.length})`],
              ...personnel.volunteers.map(v => ['  - ' + v.name, v.type]),
              ['OPERATORI', `(${personnel.operators.length})`],
              ...personnel.operators.map(o => ['  - ' + o.name, o.type]),
              ['POLIZIA', `(${personnel.police.length})`],
              ...personnel.police.map(p => ['  - ' + p.name, p.type]),
              ['', ''],
              ['NOTE', `(${task.notes?.length || 0})`],
              ...(task.notes && task.notes.length > 0 ? task.notes.map((note, nIdx) => [`  [${nIdx + 1}]`, note]) : [['  Nessuna nota', '']]),
              ['', ''],
              ['COMUNICAZIONI', `(${taskMessages.length})`],
              ...(taskMessages.length > 0
                 ? taskMessages.slice(0, 5).map(msg => {
                    const sender = users.find(u => u.id === msg.senderId);
                    const date = new Date(msg.timestamp);
                    return [`  ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`, `${sender?.name}: ${msg.text.substring(0, 50)}...`];
                 })
                 : [['  Nessun messaggio', '']]),
              ...(taskMessages.length > 5 ? [['  ... e altri ' + (taskMessages.length - 5) + ' messaggi', '']] : []),
              ['', ''],
           ];
        })
     ];

     const wsDettagli = XLSX.utils.aoa_to_sheet(dettagliData);
     wsDettagli['!cols'] = [{ wch: 40 }, { wch: 60 }];
     XLSX.utils.book_append_sheet(wb, wsDettagli, 'Dettagli Completi');

     // SHEET 3: STATISTICHE
     const completedCount = historicalTasks.filter(t => !t.isArchived).length;
     const archivedCount = historicalTasks.filter(t => t.isArchived).length;
     const stats = [
        ['STATISTICHE INTERVENTI', ''],
        ['', ''],
        ['Total Interventi', historicalTasks.length],
        ['Completati', completedCount],
        ['Archiviati', archivedCount],
        ['', ''],
        ['INTERVENTI PER SETTORE', ''],
        ...Array.from(new Set(historicalTasks.map(t => t.sector))).map(sector => [
           sector,
           historicalTasks.filter(t => t.sector === sector).length
        ])
     ];

     const wsStats = XLSX.utils.aoa_to_sheet(stats);
     wsStats['!cols'] = [{ wch: 25 }, { wch: 15 }];
     XLSX.utils.book_append_sheet(wb, wsStats, 'Statistiche');

     // Salva il file
     XLSX.writeFile(wb, `Archivio_Interventi_COMPLETO_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20 md:pb-0 h-full flex flex-col">
      
      {/* DELETE MODAL */}
      {deleteModal.isOpen && (
         <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border-2 border-red-500 animate-in zoom-in-95">
               <div className="flex flex-col items-center text-center mb-4">
                  <div className="p-3 bg-red-100 text-red-600 rounded-full mb-3">
                     <Trash2 size={24} />
                  </div>
                  <h3 className="text-xl font-black text-slate-800">Eliminazione Sicura</h3>
                  <p className="text-sm text-slate-500 mt-1">Questa azione è irreversibile.</p>
               </div>
               
               <div className="space-y-3">
                  <div className="relative">
                     <input 
                        type="password" 
                        className="w-full p-3 pl-10 border-2 border-slate-200 rounded-xl outline-none focus:border-red-500 font-bold text-center text-slate-800"
                        placeholder="Password Amministratore"
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        autoFocus
                     />
                     <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                  </div>
                  {deleteError && <p className="text-red-500 text-xs font-bold text-center">{deleteError}</p>}
               </div>

               <div className="grid grid-cols-2 gap-3 mt-6">
                  <button onClick={() => setDeleteModal({isOpen:false, taskId:null})} className="py-3 font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors">Annulla</button>
                  <button onClick={confirmDelete} className="py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 shadow-lg shadow-red-500/30 transition-colors">Elimina</button>
               </div>
            </div>
         </div>
      )}

      {/* HEADER WITH ACTIONS */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0 print:shadow-none print:border-0">
          <div className="flex items-center gap-4">
             <div className={`p-3 rounded-xl ${isEmergencyMode ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                <ArchiveIcon size={24} />
             </div>
             <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Storico {isEmergencyMode ? 'Emergenze' : 'Manutenzioni'}</h2>
                <p className="text-sm text-slate-500 font-medium">
                   {historicalTasks.length} interventi conclusi in questa modalità
                </p>
             </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 justify-center md:justify-end print:hidden">
             {/* Hidden File Input */}
             <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept=".json" 
                className="hidden" 
             />

             <button 
                onClick={handleImportClick}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 hover:text-blue-600 transition-all shadow-sm"
             >
                <Upload size={18} />
                <span className="hidden lg:inline">Importa Dati</span>
             </button>

             <button 
                onClick={handleExportAllExcel}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-green-600 text-white font-bold text-sm hover:bg-green-700 hover:shadow-lg transition-all shadow-md"
             >
                <FileSpreadsheet size={18} />
                <span>Esporta Excel</span>
             </button>

             <button 
                onClick={() => window.print()}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-white font-bold text-sm hover:bg-slate-900 transition-all shadow-md"
             >
                <Printer size={18} />
                <span className="hidden lg:inline">Stampa</span>
             </button>
          </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 flex-1 overflow-hidden flex flex-col print:shadow-none print:border-0">
         <div className="flex-1 overflow-y-auto custom-scrollbar print:overflow-visible">
            <table className="w-full text-left text-sm text-slate-600">
               <thead className="bg-slate-50 text-xs uppercase font-bold text-slate-400 border-b border-slate-100 sticky top-0 z-10 shadow-sm print:shadow-none">
                  <tr>
                     <th className="px-6 py-4">Data</th>
                     <th className="px-6 py-4">Titolo / Dettagli</th>
                     <th className="px-6 py-4">Settore</th>
                     <th className="px-6 py-4 hidden md:table-cell">Operatore</th>
                     <th className="px-6 py-4">Esito</th>
                     <th className="px-6 py-4 text-right print:hidden">Azioni</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-100">
                  {historicalTasks.map(t => (
                  <tr key={t.id} onClick={() => setSelectedTask(t)} className="hover:bg-blue-50/30 transition-colors group cursor-pointer print:break-inside-avoid">
                     <td className="px-6 py-4 font-mono text-xs whitespace-nowrap">
                        {new Date(t.createdAt).toLocaleDateString()}
                        <span className="block text-[10px] text-slate-400">{new Date(t.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                     </td>
                     <td className="px-6 py-4">
                        <span className="font-bold text-slate-800 block group-hover:text-blue-600 transition-colors">{t.title}</span>
                        <span className="text-xs text-slate-400 truncate max-w-[200px] block">{t.description}</span>
                     </td>
                     <td className="px-6 py-4">
                        <span className="inline-block px-2 py-1 rounded bg-slate-100 text-slate-500 text-[10px] font-bold uppercase border border-slate-200">
                           {t.sector}
                        </span>
                     </td>
                     <td className="px-6 py-4 font-medium text-slate-700 hidden md:table-cell">
                        {users.find(u => u.id === t.assignedTo)?.name || '-'}
                     </td>
                     <td className="px-6 py-4">
                        {t.isArchived ? (
                           <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700 border border-orange-200">
                              <AlertTriangle size={12}/> Archiviato
                           </span>
                        ) : (
                           <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 border border-green-200">
                              <CheckCircle size={12}/> Completato
                           </span>
                        )}
                     </td>
                     <td className="px-6 py-4 text-right print:hidden flex items-center justify-end gap-2">
                        <button 
                           onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTask(t);
                              setTimeout(() => handlePrintTask(), 100);
                           }}
                           className="p-2 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                           title="Stampa intervento"
                        >
                           <Printer size={18} />
                        </button>
                        <button 
                           onClick={(e) => requestDelete(e, t.id)}
                           className="p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                           title="Elimina definitivamente"
                        >
                           <Trash2 size={18} />
                        </button>
                     </td>
                  </tr>
                  ))}
                  {historicalTasks.length === 0 && (
                  <tr>
                     <td colSpan={6} className="p-12 text-center text-slate-400 flex flex-col items-center justify-center">
                        <ArchiveIcon size={48} className="mb-4 opacity-20"/>
                        <p className="font-medium text-lg">Nessun intervento nello storico {isEmergencyMode ? 'emergenze' : 'ordinario'}.</p>
                        <p className="text-xs mt-1">Gli interventi completati appariranno qui automaticamente.</p>
                     </td>
                  </tr>
                  )}
               </tbody>
            </table>
         </div>
      </div>

      {/* DETAIL MODAL */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in print:hidden" data-print-modal="true">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden" ref={modalContentRef} data-print-modal="true">
            {/* Modal Header */}
            <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-start">
               <div>
                  <div className="flex items-center gap-3 mb-2">
                     <span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider border ${selectedTask.isArchived ? 'bg-orange-100 text-orange-700 border-orange-200' : 'bg-green-100 text-green-700 border-green-200'}`}>
                        {selectedTask.isArchived ? 'ARCHIVIATO' : 'COMPLETATO'}
                     </span>
                     <span className="text-slate-400 text-xs font-mono">#{selectedTask.id.slice(0, 8)}</span>
                  </div>
                  <h2 className="text-xl font-black text-slate-800 leading-tight">{selectedTask.title}</h2>
               </div>
               <button onClick={() => setSelectedTask(null)} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
                  <X size={24} />
               </button>
            </div>

            {/* Modal Content - Scrollable */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
               
               {/* 1. Info Generali */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                     <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Luogo Dettagliato</label>
                     <div className="space-y-2">
                        <div className="flex items-start gap-2 text-sm font-medium text-slate-700">
                           <MapPin size={16} className="text-blue-500 shrink-0 mt-0.5"/>
                           <span>{selectedTask.location.label}</span>
                        </div>
                        {(() => {
                           const gpsCoords = projectToLatLng(selectedTask.location.x, selectedTask.location.y);
                           return (
                              <div className="text-xs text-slate-500 font-mono bg-slate-50 p-2 rounded border border-slate-200 space-y-1">
                                 <div>📍 Latitudine: {gpsCoords.lat.toFixed(6)}°</div>
                                 <div>📍 Longitudine: {gpsCoords.lng.toFixed(6)}°</div>
                              </div>
                           );
                        })()}
                     </div>
                  </div>
                  <div>
                     <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Date e Orari</label>
                     <div className="space-y-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-600">
                           <Clock size={14} className="text-green-600"/>
                           <span><strong>Apertura:</strong> {new Date(selectedTask.createdAt).toLocaleDateString()} {new Date(selectedTask.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-600">
                           <Calendar size={14} className="text-red-600"/>
                           <span><strong>Chiusura:</strong> {selectedTask.completedAt ? `${new Date(selectedTask.completedAt).toLocaleDateString()} ${new Date(selectedTask.completedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}` : 'Non specificato'}</span>
                        </div>
                     </div>
                  </div>
                  <div>
                     <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Responsabile</label>
                     <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                        <UserIcon size={16} className="text-slate-400"/>
                        {users.find(u => u.id === (selectedTask.responsibleUserId || selectedTask.assignedTo))?.name || 'N/A'}
                     </div>
                  </div>
                  <div>
                     <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Settore</label>
                     <span className="inline-block px-2 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded">
                        {selectedTask.sector}
                     </span>
                  </div>
               </div>

               {/* 2. Mappa Strategica */}
               <div>
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2 mb-3">
                     <MapPin size={16} className="text-red-500"/> Localizzazione Strategica
                  </label>
                  {(() => {
                     const gps = projectToLatLng(selectedTask.location.x, selectedTask.location.y);
                     const bboxStr = `${(gps.lng - 0.01).toFixed(6)},${(gps.lat - 0.01).toFixed(6)},${(gps.lng + 0.01).toFixed(6)},${(gps.lat + 0.01).toFixed(6)}`;
                     const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bboxStr}&layer=mapnik&marker=${gps.lat.toFixed(6)},${gps.lng.toFixed(6)}`;
                     
                     return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div className="h-48 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                              <iframe
                                 width="100%"
                                 height="100%"
                                 frameBorder="0"
                                 style={{ border: 0 }}
                                 src={mapUrl}
                                 title="Mappa intervento"
                                 allowFullScreen={true}
                              ></iframe>
                           </div>
                           <div className="space-y-3">
                              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                                 <h4 className="text-xs font-bold text-blue-900 mb-2">Coordinate Precise GPS</h4>
                                 <div className="text-xs text-blue-700 font-mono space-y-1">
                                    <div><strong>Latitudine:</strong> {gps.lat.toFixed(8)}°</div>
                                    <div><strong>Longitudine:</strong> {gps.lng.toFixed(8)}°</div>
                                 </div>
                              </div>
                              <a 
                                 href={`https://www.google.com/maps/?q=${gps.lat.toFixed(8)},${gps.lng.toFixed(8)}`}
                                 target="_blank"
                                 rel="noreferrer"
                                 className="block px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors text-center"
                              >
                                 Apri in Google Maps →
                              </a>
                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                 <p className="text-[10px] text-slate-600"><strong>Indirizzo:</strong> {selectedTask.location.label}</p>
                              </div>
                           </div>
                        </div>
                     );
                  })()}
               </div>

               {/* 2. Personale Intervenuto */}
               {(() => {
                  const personnel = getAssignedPersonnel(selectedTask);
                  const hasPersonnel = personnel.volunteers.length > 0 || personnel.operators.length > 0 || personnel.police.length > 0;
                  
                  if (!hasPersonnel) return null;
                  
                  return (
                     <div>
                        <label className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2 mb-3">
                           <Users size={16} className="text-purple-500"/> Personale Intervenuto
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                           {personnel.volunteers.length > 0 && (
                              <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg">
                                 <h4 className="text-xs font-bold text-blue-900 mb-2 flex items-center gap-1">
                                    <Users size={12}/> Volontari ({personnel.volunteers.length})
                                 </h4>
                                 <ul className="space-y-1">
                                    {personnel.volunteers.map((v, idx) => (
                                       <li key={idx} className="text-xs text-blue-700 flex items-center gap-2">
                                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                                          {v.name} <span className="text-[10px] text-blue-500 font-mono">({v.type})</span>
                                       </li>
                                    ))}
                                 </ul>
                              </div>
                           )}
                           {personnel.operators.length > 0 && (
                              <div className="bg-orange-50 border border-orange-200 p-3 rounded-lg">
                                 <h4 className="text-xs font-bold text-orange-900 mb-2 flex items-center gap-1">
                                    <Users size={12}/> Operatori ({personnel.operators.length})
                                 </h4>
                                 <ul className="space-y-1">
                                    {personnel.operators.map((o, idx) => (
                                       <li key={idx} className="text-xs text-orange-700 flex items-center gap-2">
                                          <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                                          {o.name}
                                       </li>
                                    ))}
                                 </ul>
                              </div>
                           )}
                           {personnel.police.length > 0 && (
                              <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg">
                                 <h4 className="text-xs font-bold text-purple-900 mb-2 flex items-center gap-1">
                                    <Users size={12}/> Polizia ({personnel.police.length})
                                 </h4>
                                 <ul className="space-y-1">
                                    {personnel.police.map((p, idx) => (
                                       <li key={idx} className="text-xs text-purple-700 flex items-center gap-2">
                                          <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                                          {p.name}
                                       </li>
                                    ))}
                                 </ul>
                              </div>
                           )}
                        </div>
                     </div>
                  );
               })()}

               {/* 3. Descrizione Iniziale */}
               <div>
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2 mb-2">
                     <FileText size={16} className="text-blue-500"/> Richiesta Iniziale
                  </label>
                  <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-600 leading-relaxed border border-slate-100">
                     {selectedTask.description}
                  </div>
               </div>

               {/* 3. Report Esecuzione (Notes) */}
               {selectedTask.notes && selectedTask.notes.length > 0 && (
                  <div>
                     <label className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2 mb-2">
                        <CheckCircle size={16} className="text-green-500"/> Report Esecuzione
                     </label>
                     <div className="space-y-3">
                        {selectedTask.notes.map((note, idx) => {
                           const isLast = idx === selectedTask.notes!.length - 1;
                           // Highlight last note as final outcome if task is completed
                           const isOutcome = isLast && selectedTask.status === TaskStatus.COMPLETED;
                           
                           return (
                              <div key={idx} className={`p-4 rounded-xl border relative ${isOutcome ? 'bg-green-50 border-green-200 shadow-sm' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
                                 {isOutcome && (
                                    <div className="absolute -top-2.5 left-4 bg-green-100 text-green-700 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border border-green-200 flex items-center gap-1">
                                       <CheckCircle size={10}/> Esito Finale
                                    </div>
                                 )}
                                 <p className={`text-sm ${isOutcome ? 'font-medium text-green-900' : 'text-slate-600'}`}>{note}</p>
                              </div>
                           );
                        })}
                     </div>
                  </div>
               )}

               {/* 4. Galleria Fotografica */}
               {selectedTask.photos && selectedTask.photos.length > 0 && (
                  <div>
                     <label className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2 mb-3">
                        <Camera size={16} className="text-purple-500"/> Documentazione Fotografica ({selectedTask.photos.length})
                     </label>
                     <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {selectedTask.photos.map((photo, idx) => (
                           <div key={idx} className="aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100 relative group">
                              <img src={photo} alt={`Foto ${idx+1}`} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                 <a 
                                    href={photo} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="opacity-0 group-hover:opacity-100 bg-white/90 text-slate-800 p-2 rounded-full shadow-lg transform scale-90 group-hover:scale-100 transition-all"
                                    title="Apri immagine originale"
                                 >
                                    <ChevronRight size={20} className="rotate-[-45deg]"/>
                                 </a>
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
               )}

               {/* 5. Storico Comunicazioni */}
               {(() => {
                  const taskMessages = getTaskMessages(selectedTask.id);
                  if (taskMessages.length === 0) return null;
                  
                  return (
                     <div>
                        <label className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2 mb-3">
                           <MessageSquare size={16} className="text-cyan-500"/> Storico Comunicazioni ({taskMessages.length})
                        </label>
                        <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
                           {taskMessages.map((msg, idx) => {
                              const sender = users.find(u => u.id === msg.senderId);
                              return (
                                 <div key={idx} className={`p-3 rounded-lg ${msg.isSystem ? 'bg-blue-50 border border-blue-200' : 'bg-white border border-slate-200'}`}>
                                    <div className="flex items-start justify-between mb-1">
                                       <span className={`text-[11px] font-bold ${msg.isSystem ? 'text-blue-700' : 'text-slate-700'}`}>
                                          {msg.isSystem ? '🔔 Sistema' : (sender?.name || 'Sconosciuto')}
                                       </span>
                                       <span className="text-[10px] text-slate-500 font-mono">
                                          {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                       </span>
                                    </div>
                                    <p className={`text-xs ${msg.isSystem ? 'text-blue-600' : 'text-slate-600'}`}>
                                       {msg.text}
                                    </p>
                                 </div>
                              );
                           })}
                        </div>
                     </div>
                  );
               })()}

               {/* 6. Police Info if available */}
               {selectedTask.policeNotification && (
                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex gap-3">
                     <div className="p-2 bg-blue-100 text-blue-600 rounded-lg h-fit">
                        <AlertTriangle size={20}/>
                     </div>
                     <div>
                        <h4 className="text-sm font-bold text-blue-900">Notifica Polizia Locale Inviata</h4>
                        <p className="text-xs text-blue-700 mt-1">
                           Dichiarazione inviata a: <span className="font-mono">{selectedTask.policeNotification.recipient}</span><br/>
                           Data Esecuzione: {new Date(selectedTask.policeNotification.declaredExecutionDate).toLocaleString()}
                        </p>
                     </div>
                  </div>
               )}

            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center gap-3" data-print-modal="true">
               <div className="flex gap-2">
                  <button 
                     onClick={() => handlePrintTask()} 
                     className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-colors"
                  >
                     <Printer size={16}/>
                     Stampa
                  </button>
                  <button 
                     onClick={() => handleExportTaskExcel()} 
                     className="flex items-center gap-2 px-4 py-2.5 bg-green-600 text-white font-bold rounded-xl text-sm hover:bg-green-700 transition-colors"
                  >
                     <Download size={16}/>
                     Excel
                  </button>
               </div>
               <button onClick={() => setSelectedTask(null)} className="px-6 py-2.5 bg-slate-800 text-white font-bold rounded-xl text-sm hover:bg-slate-700 transition-colors">
                  Chiudi Scheda
               </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Archive;
