
import { useState, useMemo } from 'react';
import { Task, TaskStatus, Role, TaskOrigin, User } from '../types';

export const useTaskFilters = (tasks: Task[], currentUser: User, isEmergencyMode: boolean) => {
  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterSector, setFilterSector] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterPriority, setFilterPriority] = useState<string>('ALL');
  const [filterOperator, setFilterOperator] = useState<string>('ALL');
  const [filterOrigin, setFilterOrigin] = useState<string>('ALL');
  const [showClosed, setShowClosed] = useState(false);

  const isManager = currentUser.role === Role.MANAGER;

  // Stats Calculation
  const stats = useMemo(() => {
     const modeTasks = tasks.filter(t => t.isEmergency === isEmergencyMode && !t.isArchived);
     return {
        pending: modeTasks.filter(t => t.status === TaskStatus.PENDING).length,
        inProgress: modeTasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length,
        completed: modeTasks.filter(t => t.status === TaskStatus.COMPLETED).length,
        emergencies: modeTasks.filter(t => t.isEmergency).length,
        total: modeTasks.length
     };
  }, [tasks, isEmergencyMode]);

  // Recent Activity Calculation
  const recentActivity = useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    return tasks.filter(t => {
       if (t.status !== TaskStatus.COMPLETED) return false;
       if (t.origin !== TaskOrigin.AUTONOMOUS) return false;
       const tDate = new Date(t.createdAt);
       return tDate >= today;
    }).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [tasks]);

  // Filtering Logic
  const visibleTasks = useMemo(() => {
    return tasks.filter(t => {
        if (t.isArchived) return false;
        if (t.isEmergency !== isEmergencyMode) return false;
        if (!isManager && t.assignedTo && t.assignedTo !== currentUser.id) return false;
        if (!showClosed && filterStatus === 'ALL' && t.status === TaskStatus.COMPLETED) return false;
        
        if (filterStatus !== 'ALL' && t.status !== filterStatus) return false;
        if (filterSector !== 'ALL') {
           if (!t.sector || t.sector.trim().toLowerCase() !== filterSector.trim().toLowerCase()) return false;
        }
        if (filterType !== 'ALL' && t.type !== filterType && !(filterType === 'Altro' && !t.type)) return false;
        if (filterPriority !== 'ALL' && t.priority !== filterPriority) return false;
        
        if (filterOperator !== 'ALL') {
           if (filterOperator === 'UNASSIGNED') { if (t.assignedTo) return false; } 
           else { if (t.assignedTo !== filterOperator) return false; }
        }

        if (filterOrigin !== 'ALL') {
           if (filterOrigin === 'CENTRAL' && t.origin !== TaskOrigin.CENTRAL) return false;
           if (filterOrigin === 'OPERATOR' && t.origin !== TaskOrigin.AUTONOMOUS) return false;
           if (filterOrigin === 'CITIZEN' && t.origin !== TaskOrigin.CITIZEN) return false;
        }

        const searchLower = searchTerm.toLowerCase();
        const matchesSearch = t.title.toLowerCase().includes(searchLower) || 
                              t.description.toLowerCase().includes(searchLower) ||
                              t.location.label.toLowerCase().includes(searchLower) ||
                              t.id.toLowerCase().includes(searchLower);
        
        if (!matchesSearch) return false;
        
        return true;
    });
  }, [tasks, isEmergencyMode, isManager, currentUser.id, showClosed, filterStatus, filterSector, filterType, filterPriority, filterOperator, filterOrigin, searchTerm]);

  const clearFilters = () => {
    setSearchTerm('');
    setFilterStatus('ALL');
    setFilterSector('ALL');
    setFilterType('ALL');
    setFilterPriority('ALL');
    setFilterOperator('ALL');
    setFilterOrigin('ALL');
  };

  const isFilterActive = searchTerm || filterStatus !== 'ALL' || filterSector !== 'ALL' || filterType !== 'ALL' || filterPriority !== 'ALL' || filterOperator !== 'ALL' || filterOrigin !== 'ALL';

  return {
    searchTerm, setSearchTerm,
    filterStatus, setFilterStatus,
    filterSector, setFilterSector,
    filterType, setFilterType,
    filterPriority, setFilterPriority,
    filterOperator, setFilterOperator,
    filterOrigin, setFilterOrigin,
    showClosed, setShowClosed,
    stats,
    recentActivity,
    visibleTasks,
    clearFilters,
    isFilterActive
  };
};
