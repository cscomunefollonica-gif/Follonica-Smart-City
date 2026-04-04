
import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { MonitorPlay, Minimize2, Maximize2, Crosshair, Siren, Plus, MapPin, Trash2, Lock, Cone, Ban, CheckCircle, CarFront, Footprints, ListChecks, Users, ClipboardList, Brain, X } from 'lucide-react';
import { Task, TaskStatus, Priority, VolunteerTeam, TeamStatus, RoadBlock, RoadBlockType, Personnel, User, TacticalDeployment, TaskOrigin } from '../types';
import MapBoard from './MapBoard';
import { buildUnifiedOperatorRoster } from '../utils/operatorRoster';

type QuickAssignmentCategory = 'VOLUNTEERS' | 'OPERATORS' | 'POLICE';
type CountFlashDirection = 'up' | 'down';
type MobilePanelTab = 'TASKS' | 'FORCES' | 'DETAIL' | 'REPORT';
const FLASH_DURATION_MS = 700;

const getFlashClasses = (direction: CountFlashDirection | undefined, withRing = false) => {
  if (direction === 'up') {
    return withRing
      ? 'border-blue-700/80 text-blue-300 bg-blue-900/20 ring-1 ring-blue-400/50'
      : 'border-blue-700/80 text-blue-300 bg-blue-900/20';
  }
  if (direction === 'down') {
    return withRing
      ? 'border-amber-700/80 text-amber-300 bg-amber-900/20 ring-1 ring-amber-400/50'
      : 'border-amber-700/80 text-amber-300 bg-amber-900/20';
  }
  return withRing
    ? 'border-slate-700 text-slate-400 bg-slate-900'
    : 'border-slate-800 text-slate-500';
};

interface QuickAssignmentItem {
  id: string;
  name: string;
  aliasIds: string[];
  category: QuickAssignmentCategory;
  isAvailable: boolean;
}

interface QuickAssignmentSection {
  id: QuickAssignmentCategory;
  label: string;
  compactLabel: string;
  baseOrder: number;
  items: QuickAssignmentItem[];
}

type ForceSummary = {
  id: string;
  name: string;
  type: 'VOLUNTEER' | 'OPERATOR' | 'POLICE';
  status?: TeamStatus;
  color?: string;
  assignmentCount: number;
  person?: Personnel | User;
};

interface WarRoomViewProps {
  tasks: Task[];
  onTaskSelect: (task: Task) => void;
  volunteerTeams: VolunteerTeam[];
  municipalWorkers?: Personnel[];
  policeOfficers?: Personnel[];
  users?: User[];
  currentUser?: User;
  aiReport: string;
  generateReport: (taskId?: string) => void;
  loadingAi: boolean;
  onNewTaskClick: () => void;
  roadBlocks: RoadBlock[];
  setRoadBlocks: (blocks: RoadBlock[]) => void;
  onToggleEmergency?: () => void;
  onDeleteTask?: (taskId: string) => void;
  onUpdateTask?: (task: Task) => void;
}

const WarRoomView: React.FC<WarRoomViewProps> = ({
  tasks, onTaskSelect, volunteerTeams, municipalWorkers = [], policeOfficers = [], users = [], currentUser, aiReport, generateReport, loadingAi, onNewTaskClick,
  roadBlocks, setRoadBlocks, onToggleEmergency, onDeleteTask, onUpdateTask
}) => {
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null);
  const [selectedTaskInternal, setSelectedTaskInternal] = useState<Task | null>(null);
  const [selectedForceId, setSelectedForceId] = useState<string | null>(null);
  const [selectedForceType, setSelectedForceType] = useState<'VOLUNTEER' | 'OPERATOR' | 'POLICE' | null>(null);
  const [isMapFullScreen, setIsMapFullScreen] = useState(false);
  const [countFlashByTask, setCountFlashByTask] = useState<Record<string, CountFlashDirection>>({});
  const [sectionCountFlashByTask, setSectionCountFlashByTask] = useState<Record<string, Partial<Record<QuickAssignmentCategory, CountFlashDirection>>>>({});
  const previousActiveCountRef = useRef<Record<string, number>>({});
  const previousSectionCountRef = useRef<Record<string, Partial<Record<QuickAssignmentCategory, number>>>>({});

  // ROAD BLOCK DRAWING STATE
  const [isDrawingBlock, setIsDrawingBlock] = useState(false);
  const [drawnPointsBuffer, setDrawnPointsBuffer] = useState<{x:number, y:number}[]>([]);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [blockType, setBlockType] = useState<RoadBlockType>(RoadBlockType.TOTAL);

  // DELETE MODAL STATE
  const [deleteModal, setDeleteModal] = useState<{isOpen: boolean, taskId: string | null}>({isOpen: false, taskId: null});
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDirectTaskModalOpen, setIsDirectTaskModalOpen] = useState(false);
  const [directTaskContextId, setDirectTaskContextId] = useState('');
  const [directTaskTitle, setDirectTaskTitle] = useState('');
  const [directTaskDescription, setDirectTaskDescription] = useState('');
  const [isMobilePanelOpen, setIsMobilePanelOpen] = useState(false);
  const [mobilePanelTab, setMobilePanelTab] = useState<MobilePanelTab>('TASKS');

  const visibleTasks = useMemo(() => tasks.filter(t => t.status !== TaskStatus.COMPLETED && t.isEmergency), [tasks]);
  const criticalCount = tasks.filter(t => t.priority === Priority.CRITICAL && t.status !== TaskStatus.COMPLETED && t.isEmergency).length;
  const activeCount = tasks.filter(t => t.status !== TaskStatus.COMPLETED && t.isEmergency).length;
  const operatorRoster = useMemo(() => {
    return buildUnifiedOperatorRoster(users, municipalWorkers).map(({ id, name, aliasIds }) => ({
      id,
      name,
      aliasIds
    }));
  }, [users, municipalWorkers]);

  const quickAssignmentCatalog = useMemo(() => {
    const catalog: QuickAssignmentItem[] = [];
    const usedIds = new Set<string>();
    const pushUnique = (item: QuickAssignmentItem) => {
      if (!item.id || usedIds.has(item.id)) return;
      usedIds.add(item.id);
      catalog.push(item);
    };

    volunteerTeams.forEach(team => {
      pushUnique({
        id: team.id,
        name: team.name,
        aliasIds: [team.id],
        category: 'VOLUNTEERS',
        isAvailable: team.status === TeamStatus.AVAILABLE
      });
    });
    operatorRoster.forEach(operator => {
      pushUnique({
        id: operator.id,
        name: operator.name,
        aliasIds: operator.aliasIds.length > 0 ? operator.aliasIds : [operator.id],
        category: 'OPERATORS',
        isAvailable: true
      });
    });
    policeOfficers.forEach(officer => {
      pushUnique({
        id: officer.id,
        name: officer.name,
        aliasIds: [officer.id],
        category: 'POLICE',
        isAvailable: true
      });
    });

    return catalog;
  }, [volunteerTeams, operatorRoster, policeOfficers]);

  const quickAssignmentSections = useMemo<QuickAssignmentSection[]>(() => {
    const grouped: Record<QuickAssignmentCategory, QuickAssignmentItem[]> = {
      VOLUNTEERS: [],
      OPERATORS: [],
      POLICE: []
    };
    quickAssignmentCatalog.forEach(item => {
      grouped[item.category].push(item);
    });

    return [
      { id: 'VOLUNTEERS', label: 'Squadre volontari', compactLabel: 'Volontari', baseOrder: 0, items: grouped.VOLUNTEERS },
      { id: 'OPERATORS', label: 'Operatori comunali', compactLabel: 'Operatori', baseOrder: 1, items: grouped.OPERATORS },
      { id: 'POLICE', label: 'Polizia locale', compactLabel: 'PL', baseOrder: 2, items: grouped.POLICE }
    ];
  }, [quickAssignmentCatalog]);

  const quickAssignmentNameById = useMemo(() => {
    const map = new Map<string, string>();
    quickAssignmentCatalog.forEach(item => {
      item.aliasIds.forEach(aliasId => {
        map.set(aliasId, item.name);
      });
    });
    return map;
  }, [quickAssignmentCatalog]);

  const quickAssignmentCanonicalById = useMemo(() => {
    const map = new Map<string, string>();
    quickAssignmentCatalog.forEach(item => {
      item.aliasIds.forEach(aliasId => {
        map.set(aliasId, item.id);
      });
    });
    return map;
  }, [quickAssignmentCatalog]);

  const getIdsFromDeployments = useCallback((list: TacticalDeployment[] = []) => {
    const ids = list.flatMap(dep => [
      ...(dep.teamAssignments
        ?.map(assignment => assignment.teamId) || []),
      ...(dep.assignedResources?.personnelIds || [])
    ]);
    return Array.from(new Set(ids.filter(Boolean)));
  }, []);

  const pickAssignedTo = useCallback((ids: string[], currentAssignedTo?: string) => {
    if (currentAssignedTo && ids.includes(currentAssignedTo)) return currentAssignedTo;
    return ids.find(id => users.some(user => user.id === id));
  }, [users]);

  const resolveAssignmentName = useCallback((id?: string) => {
    if (!id) return null;
    return quickAssignmentNameById.get(id) || users.find(user => user.id === id)?.name || id;
  }, [quickAssignmentNameById, users]);

  const normalizeAssignedIds = useCallback((ids: string[] = []) => {
    return Array.from(new Set(
      ids
        .filter(Boolean)
        .map(id => quickAssignmentCanonicalById.get(id) || id)
    ));
  }, [quickAssignmentCanonicalById]);

  const getEffectiveAssignedIds = useCallback((task: Task) => {
    const tacticalAssignedIds = getIdsFromDeployments(task.tacticalDeployments || []);
    const isTacticalLocked = tacticalAssignedIds.length > 0;
    const assignedIds = isTacticalLocked ? tacticalAssignedIds : (task.assignedTeamIds || []);
    return normalizeAssignedIds(assignedIds);
  }, [getIdsFromDeployments, normalizeAssignedIds]);

  useEffect(() => {
    const nextCounts: Record<string, number> = {};
    const nextSectionCounts: Record<string, Partial<Record<QuickAssignmentCategory, number>>> = {};
    const changedTaskIds: string[] = [];
    const changedSectionPairs: Array<{ taskId: string; sectionId: QuickAssignmentCategory }> = [];
    const flashUpdates: Record<string, CountFlashDirection> = {};
    const sectionFlashUpdates: Record<string, Partial<Record<QuickAssignmentCategory, CountFlashDirection>>> = {};

    visibleTasks.forEach(task => {
      const effectiveAssignedIds = getEffectiveAssignedIds(task);
      const count = effectiveAssignedIds.length;
      nextCounts[task.id] = count;

      const previousCount = previousActiveCountRef.current[task.id];
      if (typeof previousCount === 'number' && previousCount !== count) {
        flashUpdates[task.id] = count > previousCount ? 'up' : 'down';
        changedTaskIds.push(task.id);
      }

      const sectionCounts: Partial<Record<QuickAssignmentCategory, number>> = {};
      quickAssignmentSections.forEach(section => {
        if (section.items.length === 0) return;
        const sectionCount = section.items.filter(item => effectiveAssignedIds.includes(item.id)).length;
        sectionCounts[section.id] = sectionCount;

        const previousSectionCount = previousSectionCountRef.current[task.id]?.[section.id];
        if (typeof previousSectionCount === 'number' && previousSectionCount !== sectionCount) {
          if (!sectionFlashUpdates[task.id]) sectionFlashUpdates[task.id] = {};
          sectionFlashUpdates[task.id][section.id] = sectionCount > previousSectionCount ? 'up' : 'down';
          changedSectionPairs.push({ taskId: task.id, sectionId: section.id });
        }
      });
      nextSectionCounts[task.id] = sectionCounts;
    });

    previousActiveCountRef.current = nextCounts;
    previousSectionCountRef.current = nextSectionCounts;
    const hasTaskChanges = changedTaskIds.length > 0;
    const hasSectionChanges = changedSectionPairs.length > 0;
    if (!hasTaskChanges && !hasSectionChanges) return;

    if (hasTaskChanges) {
      setCountFlashByTask(prev => ({ ...prev, ...flashUpdates }));
    }
    if (hasSectionChanges) {
      setSectionCountFlashByTask(prev => {
        const next = { ...prev };
        Object.entries(sectionFlashUpdates).forEach(([taskId, sections]) => {
          next[taskId] = {
            ...(next[taskId] || {}),
            ...sections
          };
        });
        return next;
      });
    }

    const timer = window.setTimeout(() => {
      if (hasTaskChanges) {
        setCountFlashByTask(prev => {
          const next = { ...prev };
          changedTaskIds.forEach(taskId => {
            delete next[taskId];
          });
          return next;
        });
      }
      if (hasSectionChanges) {
        setSectionCountFlashByTask(prev => {
          const next = { ...prev };
          changedSectionPairs.forEach(({ taskId, sectionId }) => {
            const currentTaskSectionMap = next[taskId];
            if (!currentTaskSectionMap) return;
            const updatedTaskSectionMap = { ...currentTaskSectionMap };
            delete updatedTaskSectionMap[sectionId];
            if (Object.keys(updatedTaskSectionMap).length === 0) {
              delete next[taskId];
            } else {
              next[taskId] = updatedTaskSectionMap;
            }
          });
          return next;
        });
      }
    }, FLASH_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [visibleTasks, getEffectiveAssignedIds, quickAssignmentSections]);
  
  const removeBlock = (id: string) => {
     if(window.confirm('Rimuovere questo blocco stradale?')) {
        setRoadBlocks(roadBlocks.filter(b => b.id !== id));
     }
  };

  const getTeamStatusColor = (status: TeamStatus) => {
     switch (status) {
        case TeamStatus.AVAILABLE: return 'bg-green-500 text-white';
        case TeamStatus.TRAVELING: return 'bg-yellow-500 text-black';
        case TeamStatus.OPERATIONAL: return 'bg-red-600 text-white animate-pulse';
        case TeamStatus.OFF_DUTY: return 'bg-slate-600 text-slate-300';
        default: return 'bg-slate-500';
     }
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((e) => console.error(e));
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const requestDelete = (e: React.MouseEvent, taskId: string) => {
     e.stopPropagation();
     setDeleteModal({isOpen: true, taskId});
     setDeletePassword('');
     setDeleteError('');
  };

  const handleCompleteTask = (e: React.MouseEvent, task: Task) => {
     e.stopPropagation();
     const completedTask: Task = {
        ...task,
        status: TaskStatus.COMPLETED,
        completedAt: new Date(),
        responsibleUserId: currentUser?.id
     };
     if (onUpdateTask) {
        onUpdateTask(completedTask);
     }
     if (selectedTaskInternal?.id === task.id) {
        setSelectedTaskInternal(null);
     }
  };

  const confirmDelete = () => {
     if (deletePassword !== 'admin') { 
        setDeleteError('Password errata');
        return;
     }
     if (deleteModal.taskId && onDeleteTask) {
        onDeleteTask(deleteModal.taskId);
        setDeleteModal({isOpen: false, taskId: null});
        if (selectedTaskInternal?.id === deleteModal.taskId) setSelectedTaskInternal(null);
     }
  };

  const handleBlockDrawUpdate = useCallback((points: { x: number, y: number }[]) => {
     setDrawnPointsBuffer(points);
  }, []);

  const finishDrawing = () => {
     if (drawnPointsBuffer.length < 2) return;
     setIsDrawingBlock(false);
     setShowBlockModal(true);
  };

  const cancelDrawing = () => {
     setIsDrawingBlock(false);
     setDrawnPointsBuffer([]);
  };

  const saveBlock = () => {
     if (drawnPointsBuffer.length < 2 || !blockReason.trim()) return;
     const newBlock: RoadBlock = {
        id: Math.random().toString(36).substr(2, 9),
        points: drawnPointsBuffer,
        type: blockType,
        reason: blockReason,
        createdAt: new Date()
     };
     setRoadBlocks([...roadBlocks, newBlock]);
     setShowBlockModal(false);
     setDrawnPointsBuffer([]);
     setBlockReason('');
  };

  const handleTaskClick = (task: Task) => {
     setIsMobilePanelOpen(false);
     setSelectedTaskInternal(task);
     onTaskSelect(task);
  };

  // Calcola il numero di assegnazioni per una forza
  const getForceAssignmentCount = useCallback((forceId: string): number => {
    return visibleTasks.filter(task => {
      const assignedIds = getEffectiveAssignedIds(task);
      return assignedIds.includes(forceId);
    }).length;
  }, [visibleTasks, getEffectiveAssignedIds]);

  // Costruisci una lista dinamica di tutte le forze impegnate
  const allForces = useMemo<ForceSummary[]>(() => {
    const forces: ForceSummary[] = [];
    
    // Traccia gli ID già aggiunti per evitare duplicati
    const addedIds = new Set<string>();

    // Aggiungi team volontari
    volunteerTeams.forEach(team => {
      if (!addedIds.has(team.id)) {
        forces.push({
          id: team.id,
          name: team.name,
          type: 'VOLUNTEER',
          status: team.status,
          color: team.color,
          assignmentCount: getForceAssignmentCount(team.id)
        });
        addedIds.add(team.id);
      }
    });

    // Aggiungi operatori (deduplicati tra anagrafica utenti e personale comunale)
    operatorRoster.forEach(operator => {
      if (!addedIds.has(operator.id)) {
        forces.push({
          id: operator.id,
          name: operator.name,
          type: 'OPERATOR',
          assignmentCount: getForceAssignmentCount(operator.id),
        });
        addedIds.add(operator.id);
      }
    });

    // Aggiungi ufficiali di polizia
    policeOfficers.forEach(officer => {
      if (!addedIds.has(officer.id)) {
        forces.push({
          id: officer.id,
          name: officer.name,
          type: 'POLICE',
          assignmentCount: getForceAssignmentCount(officer.id),
        });
        addedIds.add(officer.id);
      }
    });

    return forces.sort((a, b) => {
      // Ordina per: tipo, poi per assegnamenti (descending), poi per nome
      if (a.type !== b.type) {
        const typeOrder = { VOLUNTEER: 0, OPERATOR: 1, POLICE: 2 };
        return typeOrder[a.type] - typeOrder[b.type];
      }
      if (a.assignmentCount !== b.assignmentCount) return b.assignmentCount - a.assignmentCount;
      return a.name.localeCompare(b.name);
    });
  }, [volunteerTeams, operatorRoster, policeOfficers, getForceAssignmentCount]);

  const getForceTypeLabel = (type: 'VOLUNTEER' | 'OPERATOR' | 'POLICE'): string => {
    switch (type) {
      case 'VOLUNTEER': return 'Squadre Volontari';
      case 'OPERATOR': return 'Operatori';
      case 'POLICE': return 'Polizia Locale';
      default: return 'Forza';
    }
  };

  const getForceTypeColor = (type: 'VOLUNTEER' | 'OPERATOR' | 'POLICE') => {
    switch (type) {
      case 'VOLUNTEER': return 'border-blue-600 bg-blue-900/30';
      case 'OPERATOR': return 'border-orange-600 bg-orange-900/30';
      case 'POLICE': return 'border-purple-600 bg-purple-900/30';
      default: return 'border-slate-600 bg-slate-900/30';
    }
  };

  const handleQuickAssignmentToggle = (e: React.MouseEvent, task: Task, item: QuickAssignmentItem, isAssigned: boolean, isTacticalLocked: boolean) => {
     e.stopPropagation();
     if (!onUpdateTask) return;
     if (isTacticalLocked) return;
     if (!item.isAvailable && !isAssigned) return;

     const currentAssignedIds = task.assignedTeamIds || [];
     const aliasIdSet = new Set(item.aliasIds.length > 0 ? item.aliasIds : [item.id]);
     const normalizedCurrent = currentAssignedIds.filter(id => !aliasIdSet.has(id));
     const nextAssignedIds = isAssigned
        ? normalizedCurrent
        : Array.from(new Set([...normalizedCurrent, item.id]));

     onUpdateTask({
       ...task,
       assignedTeamIds: nextAssignedIds,
       assignedTo: pickAssignedTo(nextAssignedIds, task.assignedTo),
       status: nextAssignedIds.length === 0
         ? TaskStatus.PENDING
         : (task.status === TaskStatus.PENDING ? TaskStatus.IN_PROGRESS : task.status)
     });
  };

  const selectedForce = useMemo(() => {
    if (!selectedForceId) return null;
    return allForces.find(force => force.id === selectedForceId) || null;
  }, [allForces, selectedForceId]);

  const selectedForceAssignments = useMemo(() => {
    if (!selectedForceId) return [];
    return visibleTasks.filter(task => {
      const assignedIds = getEffectiveAssignedIds(task);
      return assignedIds.includes(selectedForceId);
    });
  }, [getEffectiveAssignedIds, selectedForceId, visibleTasks]);

  const openMobilePanel = useCallback((tab: MobilePanelTab) => {
    setMobilePanelTab(tab);
    setIsMobilePanelOpen(true);
  }, []);

  const openDirectTaskModal = useCallback(() => {
    if (!selectedForce) return;
    const defaultContextId =
      selectedTaskInternal?.id ||
      selectedForceAssignments[0]?.id ||
      visibleTasks[0]?.id ||
      '';
    setDirectTaskContextId(defaultContextId);
    setDirectTaskTitle(`Task diretto: ${selectedForce.name}`);
    setDirectTaskDescription('');
    setIsDirectTaskModalOpen(true);
  }, [selectedForce, selectedForceAssignments, selectedTaskInternal, visibleTasks]);

  const closeDirectTaskModal = useCallback(() => {
    setIsDirectTaskModalOpen(false);
    setDirectTaskTitle('');
    setDirectTaskDescription('');
    setDirectTaskContextId('');
  }, []);

  const createTaskId = () =>
    globalThis.crypto?.randomUUID?.() ||
    `em-task-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const submitDirectTask = () => {
    if (!onUpdateTask || !selectedForce) return;

    const contextTask =
      visibleTasks.find(task => task.id === directTaskContextId) ||
      selectedTaskInternal ||
      selectedForceAssignments[0] ||
      visibleTasks[0];

    if (!contextTask) {
      alert('Seleziona prima un intervento di riferimento.');
      return;
    }

    const title = directTaskTitle.trim();
    if (!title) return;

    const description = directTaskDescription.trim();
    const assignedToSelectedForce = users.some(user => user.id === selectedForce.id);
    const newDirectTask: Task = {
      id: createTaskId(),
      title,
      description: description || `Task diretto assegnato a ${selectedForce.name}.`,
      location: contextTask.location,
      status: TaskStatus.PENDING,
      priority: contextTask.priority === Priority.CRITICAL ? Priority.HIGH : contextTask.priority,
      sector: contextTask.sector,
      origin: TaskOrigin.CENTRAL,
      assignedTo: assignedToSelectedForce ? selectedForce.id : contextTask.assignedTo,
      assignedTeamIds: [selectedForce.id],
      createdAt: new Date(),
      createdBy: currentUser?.id,
      isEmergency: true,
      emergencyData: contextTask.emergencyData,
      notes: [
        `Task diretto creato da War Room per ${selectedForce.name}`,
        `Intervento di riferimento: ${contextTask.title}`
      ]
    };

    onUpdateTask(newDirectTask);
    closeDirectTaskModal();
  };

  // Seleziona il report da mostrare: quello del task corrente o quello generale appena generato
  const displayAiReport = selectedTaskInternal?.aiReport || aiReport;

  return (
        <div className="fixed inset-0 z-10 flex bg-[#111] overflow-hidden">
           
           {deleteModal.isOpen && (
              <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                 <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl border-2 border-red-500">
                    <div className="flex flex-col items-center text-center mb-4">
                       <div className="p-3 bg-red-100 text-red-600 rounded-full mb-3"><Trash2 size={24} /></div>
                       <h3 className="text-xl font-black text-slate-800">Eliminazione</h3>
                       <p className="text-sm text-slate-500 mt-1">Questa azione è irreversibile.</p>
                    </div>
                    <div className="space-y-3">
                       <input type="password" className="w-full p-3 border-2 border-slate-200 rounded-xl text-center font-bold" placeholder="Password Admin" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} autoFocus />
                       {deleteError && <p className="text-red-500 text-xs font-bold text-center">{deleteError}</p>}
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-6">
                       <button onClick={() => setDeleteModal({isOpen:false, taskId:null})} className="py-3 font-bold text-slate-500">Annulla</button>
                       <button onClick={confirmDelete} className="py-3 bg-red-600 text-white font-bold rounded-xl">Elimina</button>
                    </div>
                 </div>
              </div>
           )}

           {showBlockModal && (
              <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
                 <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
                    <div className="flex items-center gap-3 mb-4"><div className="p-2 bg-red-100 text-red-600 rounded-lg"><Ban size={24}/></div><h3 className="font-bold text-lg">Definisci Blocco</h3></div>
                    <div className="space-y-4">
                       <div className="grid grid-cols-3 gap-2">
                          <button onClick={() => setBlockType(RoadBlockType.TOTAL)} className={`p-2 rounded-xl border-2 ${blockType === RoadBlockType.TOTAL ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-200 text-slate-400'}`}><Ban size={20}/><span className="text-[9px] font-black uppercase">Totale</span></button>
                          <button onClick={() => setBlockType(RoadBlockType.ACCIDENT)} className={`p-2 rounded-xl border-2 ${blockType === RoadBlockType.ACCIDENT ? 'border-red-600 bg-red-100 text-red-800' : 'border-slate-200 text-slate-400'}`}><CarFront size={20}/><span className="text-[9px] font-black uppercase">Incidente</span></button>
                          <button onClick={() => setBlockType(RoadBlockType.PEDESTRIAN_ALLOWED)} className={`p-2 rounded-xl border-2 ${blockType === RoadBlockType.PEDESTRIAN_ALLOWED ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-slate-200 text-slate-400'}`}><Footprints size={20}/><span className="text-[9px] font-black uppercase">Pedonale</span></button>
                       </div>
                       <input className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" placeholder="Motivazione..." value={blockReason} onChange={e => setBlockReason(e.target.value)} />
                       <div className="flex gap-3 pt-2">
                          <button onClick={() => { setShowBlockModal(false); cancelDrawing(); }} className="flex-1 py-3 text-slate-500">Annulla</button>
                          <button onClick={saveBlock} disabled={!blockReason.trim()} className="flex-1 py-3 bg-slate-800 text-white rounded-xl">Conferma</button>
                       </div>
                    </div>
                 </div>
              </div>
           )}

           {isDirectTaskModalOpen && selectedForce && (
             <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
               <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
                 <div className="px-4 py-3 border-b border-slate-700 bg-slate-950/80">
                   <h3 className="text-sm font-black text-white uppercase">Task Diretto Operatore</h3>
                   <p className="text-[10px] text-slate-400 mt-1">Assegna un nuovo task a {selectedForce.name} con chat dedicata sul task.</p>
                 </div>
                 <div className="p-4 space-y-3">
                   <div>
                     <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Operatore Selezionato</label>
                     <div className="text-sm font-bold text-white bg-slate-800 border border-slate-700 rounded-lg px-3 py-2">
                       {selectedForce.name}
                     </div>
                   </div>
                   <div>
                     <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Intervento Di Riferimento</label>
                     <select
                       value={directTaskContextId}
                       onChange={(e) => setDirectTaskContextId(e.target.value)}
                       className="w-full text-sm bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
                     >
                       <option value="">Seleziona intervento...</option>
                       {visibleTasks.map(task => (
                         <option key={task.id} value={task.id}>{task.title}</option>
                       ))}
                     </select>
                   </div>
                   <div>
                     <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Titolo Task</label>
                     <input
                       value={directTaskTitle}
                       onChange={(e) => setDirectTaskTitle(e.target.value)}
                       className="w-full text-sm bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
                       placeholder="Es. Verifica incendio in Via Buonarroti"
                     />
                   </div>
                   <div>
                     <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Istruzioni Operative</label>
                     <textarea
                       rows={4}
                       value={directTaskDescription}
                       onChange={(e) => setDirectTaskDescription(e.target.value)}
                       className="w-full text-sm bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 resize-none"
                       placeholder="Es. Raggiungi il punto, valuta la situazione e aggiorna subito in chat task."
                     />
                   </div>
                 </div>
                 <div className="px-4 py-3 border-t border-slate-700 flex gap-2 bg-slate-950/70">
                   <button
                     onClick={closeDirectTaskModal}
                     className="flex-1 text-xs font-bold text-slate-300 py-2 rounded border border-slate-700 hover:border-slate-600"
                   >
                     Annulla
                   </button>
                   <button
                     onClick={submitDirectTask}
                     disabled={!onUpdateTask || !directTaskTitle.trim() || !directTaskContextId}
                     className="flex-1 text-xs font-bold text-white py-2 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                   >
                     Invia Task Diretto
                   </button>
                 </div>
               </div>
             </div>
           )}

           {isMobilePanelOpen && (
             <div
               className="fixed inset-0 z-[1100] bg-black/70 backdrop-blur-sm lg:hidden"
               onClick={() => setIsMobilePanelOpen(false)}
             >
               <div
                 className="absolute inset-x-0 bottom-0 max-h-[78dvh] bg-slate-900 border-t border-slate-700 rounded-t-2xl shadow-2xl flex flex-col"
                 onClick={(e) => e.stopPropagation()}
               >
                 <div className="px-3 py-2 border-b border-slate-700 bg-slate-950/90 flex items-center justify-between">
                   <div className="flex items-center gap-1">
                     {([
                       { id: 'TASKS', label: 'Attivita' },
                       { id: 'FORCES', label: 'Forze' },
                       { id: 'DETAIL', label: 'Dettaglio' },
                       { id: 'REPORT', label: 'Report IA' }
                     ] as Array<{ id: MobilePanelTab; label: string }>).map(tab => (
                       <button
                         key={tab.id}
                         onClick={() => setMobilePanelTab(tab.id)}
                         className={`px-2 py-1 rounded text-[10px] font-black uppercase border ${
                           mobilePanelTab === tab.id
                             ? 'bg-white text-slate-900 border-white'
                             : 'bg-slate-800 text-slate-300 border-slate-700'
                         }`}
                       >
                         {tab.label}
                       </button>
                     ))}
                   </div>
                   <button onClick={() => setIsMobilePanelOpen(false)} className="p-1.5 rounded bg-slate-800 text-slate-300">
                     <X size={14} />
                   </button>
                 </div>

                 <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                   {mobilePanelTab === 'TASKS' && (
                     <>
                       {visibleTasks.length === 0 && (
                         <div className="text-center p-6 text-slate-500 text-xs font-mono italic">Nessun intervento attivo</div>
                       )}
                       {visibleTasks.map(task => (
                         <button
                           key={`mobile-task-${task.id}`}
                           onClick={() => handleTaskClick(task)}
                           className="w-full text-left p-3 rounded-lg border-l-4 border-red-600 bg-slate-800/70"
                         >
                           <div className="flex items-center justify-between">
                             <span className="text-xs font-black text-white truncate">{task.title}</span>
                             <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-red-600 text-white ml-2">{task.priority}</span>
                           </div>
                           <div className="text-[10px] text-slate-400 mt-1 truncate">{task.location.label}</div>
                         </button>
                       ))}
                     </>
                   )}

                   {mobilePanelTab === 'FORCES' && (
                     <>
                       {allForces.length === 0 && (
                         <div className="text-center p-6 text-slate-500 text-xs font-mono italic">Nessuna forza disponibile</div>
                       )}
                       {allForces.map(force => (
                         <button
                           key={`mobile-force-${force.id}`}
                           onClick={() => {
                             setSelectedForceId(force.id);
                             setSelectedForceType(force.type);
                             setMobilePanelTab('DETAIL');
                           }}
                           className={`w-full text-left p-3 rounded-lg border-l-4 ${force.assignmentCount > 0 ? 'border-red-600' : 'border-green-600'} bg-slate-800/70`}
                         >
                           <div className="flex items-center justify-between">
                             <span className="text-xs font-black text-white truncate">{force.name}</span>
                             <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ml-2 ${force.assignmentCount > 0 ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
                               {force.assignmentCount > 0 ? 'OP' : 'LIB'}
                             </span>
                           </div>
                           <div className="text-[10px] text-slate-400 mt-1">
                             {getForceTypeLabel(force.type)} - {force.assignmentCount} incarichi
                           </div>
                         </button>
                       ))}
                     </>
                   )}

                   {mobilePanelTab === 'DETAIL' && (
                     <>
                       {selectedForce ? (
                         <div className="space-y-2">
                           <div className={`rounded-lg border-l-4 p-3 ${getForceTypeColor(selectedForce.type)} border-l-2`}>
                             <div className="text-xs font-black text-white uppercase">{selectedForce.name}</div>
                             <div className="text-[10px] text-slate-300 mt-1">{getForceTypeLabel(selectedForce.type)}</div>
                             <div className="text-[10px] text-slate-300 mt-1">Incarichi attivi: {selectedForceAssignments.length}</div>
                             <button
                               onClick={() => {
                                 setIsMobilePanelOpen(false);
                                 openDirectTaskModal();
                               }}
                               disabled={!onUpdateTask || visibleTasks.length === 0}
                               className="w-full mt-3 text-[10px] font-black uppercase py-2 rounded bg-red-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                             >
                               Invia Task Diretto
                             </button>
                           </div>
                           {selectedForceAssignments.length > 0 && selectedForceAssignments.map(task => (
                             <button
                               key={`mobile-force-task-${task.id}`}
                               onClick={() => handleTaskClick(task)}
                               className="w-full text-left p-2 rounded-lg border-l-2 border-blue-500 bg-slate-800/70"
                             >
                               <div className="text-xs font-bold text-slate-200 truncate">{task.title}</div>
                               <div className="text-[10px] text-slate-500 mt-1 truncate">{task.location.label}</div>
                             </button>
                           ))}
                         </div>
                       ) : (
                         <div className="text-center p-6 text-slate-500 text-xs font-mono italic">
                           Seleziona prima una forza per vedere i dettagli operativi.
                         </div>
                       )}
                     </>
                   )}

                   {mobilePanelTab === 'REPORT' && (
                     <div className="space-y-2">
                       <button
                         onClick={() => generateReport(selectedTaskInternal?.id)}
                         className="w-full text-xs font-black uppercase py-2 rounded bg-slate-800 text-slate-200 border border-slate-700"
                       >
                         {loadingAi ? 'Generazione...' : 'Genera Report IA'}
                       </button>
                       {displayAiReport ? (
                         <div className="text-[11px] text-slate-200 whitespace-pre-wrap leading-relaxed bg-slate-800 border border-slate-700 rounded-lg p-3">
                           {displayAiReport}
                         </div>
                       ) : (
                         <div className="text-center p-6 text-slate-500 text-xs font-mono italic">
                           Nessun report IA disponibile.
                         </div>
                       )}
                     </div>
                   )}
                 </div>
               </div>
             </div>
           )}

           {/* SIDEBAR SINISTRA: STATO FORZE */}
           <div className={`${isMapFullScreen ? '!hidden' : ''} w-64 hidden lg:flex flex-col bg-slate-900/95 border-r border-slate-800 backdrop-blur-md shrink-0 z-20`}>
               <div className="p-4 border-b border-slate-800 flex justify-between items-center"><h3 className="text-slate-200 font-black uppercase tracking-wider text-sm">Stato Forze</h3></div>
               <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
                  {allForces.length === 0 && (
                    <div className="text-center p-8 text-slate-600 text-xs font-mono italic">NESSUNA FORZA</div>
                  )}
                  {allForces.map((force, idx) => {
                    const isSelected = selectedForceId === force.id;
                    const groupedByType = [
                      { type: 'VOLUNTEER' as const, forces: allForces.filter(f => f.type === 'VOLUNTEER') },
                      { type: 'OPERATOR' as const, forces: allForces.filter(f => f.type === 'OPERATOR') },
                      { type: 'POLICE' as const, forces: allForces.filter(f => f.type === 'POLICE') }
                    ];
                    const currentGroupIndex = groupedByType.findIndex(g => g.forces.some(f => f.id === force.id));
                    const isFirstInGroup = idx === 0 || allForces[idx - 1]?.type !== force.type;
                    
                    return (
                      <div key={force.id}>
                        {isFirstInGroup && (
                          <div className="px-2 py-1 text-[9px] text-slate-500 font-black uppercase tracking-widest mb-2 mt-2">
                            {getForceTypeLabel(force.type)}
                          </div>
                        )}
                        <button
                          onClick={() => {
                            setSelectedForceId(force.id);
                            setSelectedForceType(force.type);
                          }}
                          className={`w-full rounded-lg border-l-4 p-3 text-left transition-all ${
                            isSelected
                              ? `${getForceTypeColor(force.type)} ring-1 ring-white/30`
                              : `bg-slate-800/50 hover:bg-slate-800/70 ${
                                  force.assignmentCount > 0
                                    ? 'border-l-red-600'
                                    : 'border-l-green-600'
                                }`
                          }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <span className="font-bold text-slate-200 text-sm truncate">{force.name}</span>
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ml-2 flex-shrink-0 ${
                              force.assignmentCount > 0
                                ? 'bg-red-600 text-white animate-pulse'
                                : 'bg-green-600 text-white'
                            }`}>
                              {force.assignmentCount > 0 ? 'OP' : 'LIB'}
                            </span>
                          </div>
                          {force.assignmentCount > 0 && (
                            <div className="mt-2 pt-2 border-t border-slate-700/50 text-xs text-cyan-300 font-bold">
                              <Crosshair size={12} className="inline mr-1"/>
                              {force.assignmentCount} {force.assignmentCount === 1 ? 'incarico' : 'incarichi'}
                            </div>
                          )}
                        </button>
                      </div>
                    );
                  })}
               </div>
           </div>

           {/* CENTRO: MAPPA */}
           <div className="flex-1 relative bg-black flex flex-col min-w-0">
              <div className="absolute top-0 left-0 right-0 z-[500] p-2 flex justify-center pointer-events-none">
                 <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-b-2xl px-3 md:px-6 py-2 flex items-center gap-3 md:gap-8 shadow-2xl pointer-events-auto max-w-[calc(100vw-1rem)] overflow-x-auto">
                    <div className="flex flex-col items-center"><span className="text-[9px] text-red-500 font-black uppercase">Critici</span><span className="text-xl md:text-2xl font-mono font-bold text-red-500 leading-none animate-pulse">{criticalCount}</span></div>
                    <div className="w-px h-6 bg-slate-700"></div>
                    <div className="flex flex-col items-center"><span className="text-[9px] text-blue-400 font-black uppercase">Attivi</span><span className="text-xl md:text-2xl font-mono font-bold text-white leading-none">{activeCount}</span></div>
                    <div className="w-px h-6 bg-slate-700 mx-2"></div>
                    <button onClick={() => isDrawingBlock ? cancelDrawing() : setIsDrawingBlock(true)} className={`flex flex-col items-center gap-1 ${isDrawingBlock ? 'text-red-500 animate-pulse' : 'text-slate-400 hover:text-white'}`}><Cone size={20}/><span className="text-[9px] font-black uppercase">Blocco</span></button>
                    {onToggleEmergency && (
                      <button
                        onClick={onToggleEmergency}
                        className="ml-2 md:ml-4 inline-flex items-center gap-2 rounded-full border border-red-500/60 bg-red-950/60 px-2 py-1 text-[9px] md:text-[10px] font-black uppercase tracking-wide text-red-100 hover:text-white"
                      >
                        <span className="whitespace-nowrap">Passa a Ordinario</span>
                        <span className="relative inline-flex h-5 w-9 items-center rounded-full bg-red-600">
                          <span className="translate-x-4 inline-block h-3 w-3 transform rounded-full bg-white shadow-sm" />
                        </span>
                      </button>
                    )}
                    <div className="flex items-center gap-1 ml-4">
                       <button onClick={toggleFullScreen} className="p-2 bg-slate-800 text-slate-300 rounded"><MonitorPlay size={18} /></button>
                       <button onClick={() => setIsMapFullScreen(!isMapFullScreen)} className="p-2 bg-slate-800 text-slate-300 rounded">{isMapFullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}</button>
                    </div>
                 </div>
              </div>

              {isDrawingBlock && (
                 <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[450] flex flex-col items-center gap-2 pointer-events-none">
                    <div className="bg-red-600 text-white px-6 py-2 rounded-full shadow-xl font-bold text-xs uppercase tracking-widest border-2 border-white">Disegno Blocco Attivo</div>
                    {drawnPointsBuffer.length > 1 && <button onClick={finishDrawing} className="mt-2 bg-green-600 text-white px-6 py-3 rounded-xl shadow-2xl font-black text-xs animate-bounce pointer-events-auto">TERMINA</button>}
                 </div>
              )}

              {!isMapFullScreen && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[520] lg:hidden">
                  <div className="bg-slate-900/90 border border-slate-700 rounded-2xl px-2 py-2 backdrop-blur-md shadow-2xl flex items-center gap-2">
                    <button onClick={() => openMobilePanel('TASKS')} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-black uppercase flex items-center gap-1">
                      <ListChecks size={12} /> Attivita
                    </button>
                    <button onClick={() => openMobilePanel('FORCES')} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-black uppercase flex items-center gap-1">
                      <Users size={12} /> Forze
                    </button>
                    <button onClick={() => openMobilePanel('DETAIL')} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-black uppercase flex items-center gap-1">
                      <ClipboardList size={12} /> Dettaglio
                    </button>
                    <button onClick={() => openMobilePanel('REPORT')} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-black uppercase flex items-center gap-1">
                      <Brain size={12} /> IA
                    </button>
                  </div>
                </div>
              )}

              <div className="flex-1 relative z-0">
                 <MapBoard tasks={visibleTasks} onTaskClick={handleTaskClick} isEmergencyMode={true} highlightedTaskId={highlightedTaskId} roadBlocks={roadBlocks} onBlockRemove={removeBlock} interactionMode={isDrawingBlock ? 'draw_block' : 'default'} onBlockDraw={handleBlockDrawUpdate} />
              </div>
           </div>

           {/* SIDEBAR DESTRA: EVENTI & AI */}
           <div className={`${isMapFullScreen ? '!hidden' : ''} w-80 hidden lg:flex flex-col bg-slate-900/95 border-l border-slate-800 backdrop-blur-md z-20 shrink-0`}>
              <div className="p-4 border-b border-red-900/50 bg-red-950/20">
                 <div className="flex items-center gap-3"><div className="p-2 bg-red-600 rounded animate-pulse"><Siren size={20} className="text-white"/></div><h2 className="text-white font-black uppercase text-sm leading-none">War Room</h2></div>
                 <div className="grid grid-cols-2 gap-2 mt-4">
                     <button onClick={onNewTaskClick} className="bg-red-700 text-white text-xs font-bold py-2 rounded flex items-center justify-center gap-2 uppercase"><Plus size={14} /> Nuova</button>
                     <button onClick={() => generateReport(selectedTaskInternal?.id)} className="bg-slate-800 text-slate-300 text-xs font-bold py-2 rounded border border-slate-700 uppercase">{loadingAi ? '...' : 'AI Report'}</button>
                 </div>
              </div>

              {/* SEZIONE FORZA SELEZIONATA */}
              {selectedForceId && !selectedTaskInternal && (
                <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3 bg-slate-950/30">
                  {selectedForce && (
                      <div className="space-y-3">
                        <div className={`rounded-lg border-l-4 p-4 ${getForceTypeColor(selectedForce.type)} border-l-2`}>
                          <h3 className="text-sm font-black text-white uppercase mb-1">{selectedForce.name}</h3>
                          <p className="text-xs text-slate-300 mb-3">{getForceTypeLabel(selectedForce.type)}</p>
                          
                          <div className="grid grid-cols-3 gap-2 mb-3">
                            <div className="text-center">
                              <span className="block text-lg font-black text-white">{selectedForceAssignments.length}</span>
                              <span className="text-[9px] text-slate-400 uppercase font-bold">Incarichi</span>
                            </div>
                            <div className="text-center">
                              <span className={`block text-lg font-black ${selectedForce.assignmentCount > 0 ? 'text-red-400' : 'text-green-400'}`}>{selectedForce.assignmentCount > 0 ? 'OP' : 'LIB'}</span>
                              <span className="text-[9px] text-slate-400 uppercase font-bold">Stato</span>
                            </div>
                            <div className="text-center">
                              <span className="block text-lg font-black text-slate-300">{selectedForce.type === 'VOLUNTEER' ? '—' : '1'}</span>
                              <span className="text-[9px] text-slate-400 uppercase font-bold">Pers.</span>
                            </div>
                          </div>

                          <button
                            onClick={openDirectTaskModal}
                            disabled={!onUpdateTask || visibleTasks.length === 0}
                            className="w-full mb-2 text-xs font-black text-white py-2 rounded bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed uppercase"
                          >
                            Invia Task Diretto
                          </button>
                          {visibleTasks.length === 0 && (
                            <p className="text-[10px] text-amber-300 mb-2">Nessun intervento attivo da usare come riferimento.</p>
                          )}

                          <button
                            onClick={() => {
                              setSelectedForceId(null);
                              setSelectedForceType(null);
                            }}
                            className="w-full text-xs font-bold text-slate-300 hover:text-white py-2 rounded border border-slate-700 hover:border-slate-600 transition-all"
                          >
                            Chiudi
                          </button>
                        </div>

                        {selectedForceAssignments.length > 0 && (
                          <div className="space-y-2">
                            <span className="text-[9px] text-slate-500 font-black uppercase block px-1">Incarichi Assegnati</span>
                            {selectedForceAssignments.map(task => (
                              <div
                                key={task.id}
                                onClick={() => handleTaskClick(task)}
                                className={`p-2 rounded-lg border-l-2 cursor-pointer transition-all text-xs ${
                                  selectedTaskInternal?.id === task.id
                                    ? 'bg-white/10 ring-1 ring-white/30 border-l-blue-400'
                                    : 'bg-slate-800/50 border-l-slate-700 hover:bg-slate-800/70'
                                }`}
                              >
                                <div className="font-bold text-slate-200 truncate">{task.title}</div>
                                <div className="text-[9px] text-slate-500 truncate mt-1">{task.location.label}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                  )}
                </div>
              )}

              {/* SEZIONE TASK SELEZIONATO (originale) */}
              {selectedTaskInternal && (
                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
                  {visibleTasks.map(task => (
                    <div key={task.id} onClick={() => handleTaskClick(task)} onMouseEnter={() => setHighlightedTaskId(task.id)} onMouseLeave={() => setHighlightedTaskId(null)} className={`relative p-3 rounded-lg border-l-4 cursor-pointer transition-all hover:bg-white/5 ${selectedTaskInternal?.id === task.id ? 'bg-white/10 ring-1 ring-white/50' : 'bg-slate-800/50'} ${task.priority === Priority.CRITICAL ? 'border-purple-500' : 'border-red-600'}`}>
                       <div className="flex justify-between items-start">
                          <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${task.priority === Priority.CRITICAL ? 'bg-purple-600' : 'bg-red-600'} text-white`}>{task.priority}</span>
                          <div className="flex items-center gap-1.5">
                             <button
                               onClick={(e) => handleCompleteTask(e, task)}
                               title="Chiudi intervento"
                               className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-green-400/80 bg-green-600 text-white shadow-lg shadow-green-900/35 transition-all hover:scale-105 hover:bg-green-500"
                             >
                               <CheckCircle size={17} strokeWidth={2.75} />
                             </button>
                             <button
                               onClick={(e) => requestDelete(e, task.id)}
                               title="Elimina intervento"
                               className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-400/80 bg-red-600 text-white shadow-lg shadow-red-900/35 transition-all hover:scale-105 hover:bg-red-500"
                             >
                               <Trash2 size={17} strokeWidth={2.75} />
                             </button>
                          </div>
                       </div>
                       <h4 className="font-bold text-sm text-slate-200 mt-1">{task.title}</h4>
                       <div className="text-[10px] text-slate-500 font-mono mt-2 truncate"><MapPin size={10} className="inline mr-1"/>{task.location.label}</div>

                       {/* DETTAGLI OPERATIVI & ASSEGNAZIONE */}
                       {selectedTaskInternal?.id === task.id && (
                          <div className="mt-3 pt-3 border-t border-slate-700/50 animate-in slide-in-from-top-1">
                             <div className="flex items-center gap-2 mb-2">
                                <div className="w-1 h-1 rounded-full bg-blue-500"></div>
                                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Dettagli Operativi</span>
                             </div>
                             
                             <div className="bg-slate-900/50 rounded p-2 border border-slate-800">
                                <span className="text-[9px] text-slate-500 block mb-1.5 font-bold">ASSEGNATO A:</span>
                                {(() => {
                                  const tacticalDeployments = task.tacticalDeployments || [];
                                  const tacticalAssignedIds = getIdsFromDeployments(tacticalDeployments);
                                  const hasTacticalPlanning = tacticalDeployments.length > 0;
                                  const isTacticalLocked = tacticalAssignedIds.length > 0;
                                  const uniqueAssignedIds = getEffectiveAssignedIds(task);
                                  const hasAnyResource = quickAssignmentSections.some(section => section.items.length > 0);
                                  const assignedToName = resolveAssignmentName(task.assignedTo);
                                  const normalizedAssignedTo = task.assignedTo
                                    ? (quickAssignmentCanonicalById.get(task.assignedTo) || task.assignedTo)
                                    : undefined;
                                  const isAssignedToAligned = !!normalizedAssignedTo && uniqueAssignedIds.includes(normalizedAssignedTo);
                                  const countFlash = countFlashByTask[task.id];
                                  const orderedSections = [...quickAssignmentSections]
                                    .filter(section => section.items.length > 0)
                                    .sort((a, b) => {
                                      const assignedA = a.items.filter(item => uniqueAssignedIds.includes(item.id)).length;
                                      const assignedB = b.items.filter(item => uniqueAssignedIds.includes(item.id)).length;
                                      if (assignedA !== assignedB) return assignedB - assignedA;
                                      return a.baseOrder - b.baseOrder;
                                    });

                                  return (
                                    <div className="space-y-2">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span
                                          className={`text-[8px] px-1.5 py-0.5 rounded border transition-all duration-200 ${getFlashClasses(countFlash, true)}`}
                                        >
                                          Attivi: {uniqueAssignedIds.length}
                                          {countFlash === 'up' ? ' ↑' : countFlash === 'down' ? ' ↓' : ''}
                                        </span>
                                        {assignedToName && (
                                          <span
                                            className={`text-[8px] px-1.5 py-0.5 rounded border ${
                                              isAssignedToAligned
                                                ? 'border-blue-700/80 text-blue-300 bg-blue-900/20'
                                                : 'border-amber-700/80 text-amber-300 bg-amber-900/20'
                                            }`}
                                          >
                                            Referente: {assignedToName}
                                          </span>
                                        )}
                                      </div>
                                      {orderedSections.map(section => (
                                          <div key={section.id}>
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="text-[8px] font-black uppercase tracking-wide text-slate-500">
                                                <span className="hidden 2xl:inline">{section.label}</span>
                                                <span className="2xl:hidden">{section.compactLabel}</span>
                                              </span>
                                              <span
                                                className={`text-[8px] px-1 py-0.5 rounded border transition-all duration-200 ${getFlashClasses(sectionCountFlashByTask[task.id]?.[section.id])}`}
                                              >
                                                {section.items.filter(item => uniqueAssignedIds.includes(item.id)).length}/{section.items.length}
                                                {sectionCountFlashByTask[task.id]?.[section.id] === 'up'
                                                  ? ' ↑'
                                                  : sectionCountFlashByTask[task.id]?.[section.id] === 'down'
                                                    ? ' ↓'
                                                    : ''}
                                              </span>
                                            </div>
                                            <div className="flex flex-wrap gap-1.5 mt-1">
                                              {section.items.map(item => {
                                                const isAssigned = uniqueAssignedIds.includes(item.id);
                                                const isPrimaryAssigned = task.assignedTo === item.id;
                                                const isDisabledByAvailability = !item.isAvailable && !isAssigned;
                                                const isDisabled = !onUpdateTask || isTacticalLocked || isDisabledByAvailability;
                                                const buttonHint = !onUpdateTask
                                                  ? 'Aggiornamento non disponibile'
                                                  : isTacticalLocked
                                                    ? 'Assegnazioni gestite dal quadro tattico'
                                                    : isDisabledByAvailability
                                                      ? 'Risorsa non disponibile'
                                                      : isAssigned
                                                        ? 'Rimuovi assegnazione'
                                                        : 'Assegna risorsa';
                                                return (
                                                  <button
                                                    key={item.id}
                                                    onClick={(e) => handleQuickAssignmentToggle(e, task, item, isAssigned, isTacticalLocked)}
                                                    disabled={isDisabled}
                                                    title={buttonHint}
                                                    className={`text-[9px] font-bold px-2 py-1 rounded border transition-all ${
                                                      isAssigned
                                                        ? `bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/20 ${isPrimaryAssigned ? 'ring-1 ring-amber-300' : ''}`
                                                        : isDisabled
                                                          ? 'bg-slate-900 text-slate-600 border-slate-800 opacity-50 cursor-not-allowed'
                                                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:border-slate-600'
                                                    }`}
                                                  >
                                                    {item.name}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>
                                      ))}
                                      {!hasAnyResource && <span className="text-[9px] text-slate-600 italic">Nessuna risorsa configurata</span>}
                                      {hasTacticalPlanning && !isTacticalLocked && (
                                        <div className="flex items-center gap-1 text-[9px] text-amber-300 font-semibold mt-1">
                                          <Lock size={10} />
                                          <span>
                                            <span className="hidden 2xl:inline">Dispiegamento tattico presente, ma senza compiti confermati: assegnazioni rapide ancora modificabili.</span>
                                            <span className="2xl:hidden">Tattico senza compiti confermati: modifiche rapide attive.</span>
                                          </span>
                                        </div>
                                      )}
                                      {isTacticalLocked && (
                                        <div className="flex items-center gap-1 text-[9px] text-amber-300 font-semibold mt-1">
                                          <Lock size={10} />
                                          <span>
                                            <span className="hidden 2xl:inline">Assegnazioni bloccate: gestite da Schieramento tattico ({tacticalAssignedIds.length} attive).</span>
                                            <span className="2xl:hidden">Bloccate dal tattico ({tacticalAssignedIds.length}).</span>
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                             </div>
                          </div>
                       )}
                    </div>
                 ))}
              </div>
              )}

              {/* SEZIONE LISTA TASK (fallback) */}
              {!selectedTaskInternal && !selectedForceId && (
                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
                 {visibleTasks.length === 0 && <div className="text-center p-8 text-slate-600 text-xs font-mono italic">NESSUNA ATTIVITÀ</div>}
                 {visibleTasks.map(task => (
                    <div key={task.id} onClick={() => handleTaskClick(task)} onMouseEnter={() => setHighlightedTaskId(task.id)} onMouseLeave={() => setHighlightedTaskId(null)} className={`relative p-3 rounded-lg border-l-4 cursor-pointer transition-all hover:bg-white/5 ${selectedTaskInternal?.id === task.id ? 'bg-white/10 ring-1 ring-white/50' : 'bg-slate-800/50'} ${task.priority === Priority.CRITICAL ? 'border-purple-500' : 'border-red-600'}`}>
                       <div className="flex justify-between items-start">
                          <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${task.priority === Priority.CRITICAL ? 'bg-purple-600' : 'bg-red-600'} text-white`}>{task.priority}</span>
                          <div className="flex items-center gap-1.5">
                             <button
                               onClick={(e) => handleCompleteTask(e, task)}
                               title="Chiudi intervento"
                               className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-green-400/80 bg-green-600 text-white shadow-lg shadow-green-900/35 transition-all hover:scale-105 hover:bg-green-500"
                             >
                               <CheckCircle size={17} strokeWidth={2.75} />
                             </button>
                             <button
                               onClick={(e) => requestDelete(e, task.id)}
                               title="Elimina intervento"
                               className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-400/80 bg-red-600 text-white shadow-lg shadow-red-900/35 transition-all hover:scale-105 hover:bg-red-500"
                             >
                               <Trash2 size={17} strokeWidth={2.75} />
                             </button>
                          </div>
                       </div>
                       <h4 className="font-bold text-sm text-slate-200 mt-1">{task.title}</h4>
                       <div className="text-[10px] text-slate-500 font-mono mt-2 truncate"><MapPin size={10} className="inline mr-1"/>{task.location.label}</div>
                    </div>
                 ))}
                </div>
              )}

              {/* SEZIONE AI REPORT */}
              {displayAiReport && (
                 <div className="p-4 bg-slate-950 border-t border-red-900/50 max-h-48 overflow-y-auto">
                    <span className="text-blue-400 font-black text-[10px] uppercase block mb-1">Strategia Operativa IA:</span>
                    <p className="text-[11px] font-mono text-slate-300 leading-relaxed whitespace-pre-wrap">{displayAiReport}</p>
                 </div>
              )}
           </div>
        </div>
  );
};

export default WarRoomView;
