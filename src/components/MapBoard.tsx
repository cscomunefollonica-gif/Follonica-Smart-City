
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Task, Priority, TaskStatus, RoadBlock, RoadBlockType, User } from '../types';
import L from 'leaflet';
import { Map as MapIcon, Satellite, Crosshair, Navigation, UploadCloud } from 'lucide-react';

interface MapBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  isEmergencyMode: boolean;
  filterUser?: string;
  enableClickToPick?: boolean;
  onLocationSelect?: (coords: { x: number, y: number, lat: number, lng: number }) => void;
  selectedLocation?: { x: number, y: number } | null;
  highlightedTaskId?: string | null;
  // Road Blocks & Drawing
  roadBlocks?: RoadBlock[];
  interactionMode?: 'default' | 'draw_block';
  onBlockDraw?: (points: { x: number, y: number }[]) => void;
  onBlockRemove?: (id: string) => void;
  // Tracking & Navigation
  trackingUsers?: User[];
  flyToPoint?: { lat: number, lng: number } | null;
}

const METERS_PER_LAT_DEGREE = 111_320;
const MARKER_CLUSTER_DISTANCE_METERS = 8;
const MARKER_RING_BASE_RADIUS_METERS = 7;
const MARKER_RING_STEP_RADIUS_METERS = 4;
const MARKER_RING_SIZE_STEP = 6;

const toRadians = (value: number) => (value * Math.PI) / 180;

const distanceMeters = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const dLat = toRadians(bLat - aLat);
  const dLng = toRadians(bLng - aLng);
  const lat1 = toRadians(aLat);
  const lat2 = toRadians(bLat);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * 6371000 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

const metersToLatDelta = (meters: number) => meters / METERS_PER_LAT_DEGREE;

const metersToLngDelta = (meters: number, atLat: number) => {
  const cosLat = Math.cos(toRadians(atLat));
  const safeCos = Math.max(Math.abs(cosLat), 0.2);
  return meters / (METERS_PER_LAT_DEGREE * safeCos);
};

const FOLLONICA_BOUNDS = {
  minLat: 42.9180, 
  maxLat: 42.9550, 
  minLng: 10.7300, 
  maxLng: 10.7900  
};

const MapBoard: React.FC<MapBoardProps> = ({ 
  tasks, 
  onTaskClick, 
  isEmergencyMode, 
  filterUser,
  enableClickToPick = false,
  onLocationSelect,
  selectedLocation,
  highlightedTaskId,
  roadBlocks = [],
  interactionMode = 'default',
  onBlockDraw,
  onBlockRemove,
  trackingUsers = [],
  flyToPoint
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  
  // Refs to keep track of Leaflet layers without re-rendering React component
  const markersRef = useRef<{ [key: string]: L.Layer[] }>({}); 
  const blocksRef = useRef<{ [key: string]: L.Layer[] }>({});
  const userMarkersRef = useRef<{ [key: string]: L.Marker }>({});
  
  const pickMarkerRef = useRef<L.Marker | null>(null);
  
  // Drawing Refs
  const drawLayerRef = useRef<L.LayerGroup | null>(null);
  const previewLineRef = useRef<L.Polyline | null>(null);

  // State for Multi-point Drawing
  const [drawPoints, setDrawPoints] = useState<{x:number, y:number}[]>([]);
  
  const [mapType, setMapType] = useState<'street' | 'satellite'>('street');
  const [userPos, setUserPos] = useState<[number, number] | null>(null);

  // Callback Refs to access latest props inside Leaflet events and Effects without triggering re-renders
  const propsRef = useRef({ enableClickToPick, onLocationSelect, interactionMode, onBlockDraw, drawPoints });
  useEffect(() => {
    propsRef.current = { enableClickToPick, onLocationSelect, interactionMode, onBlockDraw, drawPoints };
  }, [enableClickToPick, onLocationSelect, interactionMode, onBlockDraw, drawPoints]);

  // Handle "Finish Drawing" external trigger via prop change (resetting points)
  useEffect(() => {
     if (interactionMode === 'default') {
        setDrawPoints([]);
        if (drawLayerRef.current) drawLayerRef.current.clearLayers();
        if (previewLineRef.current) { previewLineRef.current.remove(); previewLineRef.current = null; }
     }
     
     // Force resize when switching modes to prevent gray areas
     setTimeout(() => {
        mapInstance.current?.invalidateSize();
     }, 100);
  }, [interactionMode]);

  // Forward current points to parent whenever they change (optional, but good for UI sync)
  useEffect(() => {
     // Use ref to call callback to avoid infinite loop if parent callback is not memoized
     const cb = propsRef.current.onBlockDraw;
     if (cb && interactionMode === 'draw_block') {
        cb(drawPoints);
     }
  }, [drawPoints, interactionMode]); 


  // Coordinate Projections
  const projectToLatLng = (x: number, y: number): [number, number] => {
    const latRange = FOLLONICA_BOUNDS.maxLat - FOLLONICA_BOUNDS.minLat;
    const lngRange = FOLLONICA_BOUNDS.maxLng - FOLLONICA_BOUNDS.minLng;
    const lat = FOLLONICA_BOUNDS.maxLat - (y / 100) * latRange;
    const lng = FOLLONICA_BOUNDS.minLng + (x / 100) * lngRange;
    return [lat, lng];
  };

  const projectFromLatLng = (lat: number, lng: number): { x: number, y: number } => {
    const latRange = FOLLONICA_BOUNDS.maxLat - FOLLONICA_BOUNDS.minLat;
    const lngRange = FOLLONICA_BOUNDS.maxLng - FOLLONICA_BOUNDS.minLng;
    const y = ((FOLLONICA_BOUNDS.maxLat - lat) / latRange) * 100;
    const x = ((lng - FOLLONICA_BOUNDS.minLng) / lngRange) * 100;
    return { x, y };
  };

  const visibleTasks = useMemo(() => tasks.filter(t => !filterUser || t.assignedTo === filterUser), [tasks, filterUser]);

  // Spread markers for exact and near-overlapping interventions.
  // Clustering by real distance avoids edge cases caused by coordinate rounding.
  const taskDisplayCoords = useMemo(() => {
    const coords = new Map<string, { lat: number; lng: number }>();
    const positionedTasks = visibleTasks
      .map(task => {
        const rawX = Number(task.location?.x);
        const rawY = Number(task.location?.y);
        if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) return null;
        const [lat, lng] = projectToLatLng(rawX, rawY);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        return { task, lat, lng };
      })
      .filter((entry): entry is { task: Task; lat: number; lng: number } => entry !== null);

    const visited = new Set<number>();
    for (let i = 0; i < positionedTasks.length; i += 1) {
      if (visited.has(i)) continue;

      const queue: number[] = [i];
      const cluster: Array<{ task: Task; lat: number; lng: number }> = [];

      while (queue.length > 0) {
        const currentIdx = queue.pop() as number;
        if (visited.has(currentIdx)) continue;
        visited.add(currentIdx);
        cluster.push(positionedTasks[currentIdx]);

        for (let j = 0; j < positionedTasks.length; j += 1) {
          if (visited.has(j) || queue.includes(j)) continue;
          const current = positionedTasks[currentIdx];
          const candidate = positionedTasks[j];
          if (
            distanceMeters(current.lat, current.lng, candidate.lat, candidate.lng) <=
            MARKER_CLUSTER_DISTANCE_METERS
          ) {
            queue.push(j);
          }
        }
      }

      if (cluster.length === 1) {
        const single = cluster[0];
        coords.set(single.task.id, { lat: single.lat, lng: single.lng });
        continue;
      }

      const centerLat = cluster.reduce((sum, entry) => sum + entry.lat, 0) / cluster.length;
      const centerLng = cluster.reduce((sum, entry) => sum + entry.lng, 0) / cluster.length;
      const ringStep = Math.max(0, Math.ceil(cluster.length / MARKER_RING_SIZE_STEP) - 1);
      const ringRadiusMeters = MARKER_RING_BASE_RADIUS_METERS + ringStep * MARKER_RING_STEP_RADIUS_METERS;
      const latRadius = metersToLatDelta(ringRadiusMeters);
      const lngRadius = metersToLngDelta(ringRadiusMeters, centerLat);
      const stableOrder = [...cluster].sort((a, b) => a.task.id.localeCompare(b.task.id));

      stableOrder.forEach((entry, index) => {
        const angle = (2 * Math.PI * index) / stableOrder.length;
        coords.set(entry.task.id, {
          lat: centerLat + latRadius * Math.sin(angle),
          lng: centerLng + lngRadius * Math.cos(angle)
        });
      });
    }

    return coords;
  }, [visibleTasks]);

  // --- 1. INITIALIZE MAP (Run once) ---
  useEffect(() => {
    if (!mapContainer.current) return;
    
    // Prevent double initialization
    if (mapInstance.current) {
        mapInstance.current.invalidateSize();
        return;
    }

    const initialCenter: [number, number] = [42.9300, 10.7600];
    const map = L.map(mapContainer.current, {
        zoomControl: false, attributionControl: false, center: initialCenter, zoom: 17, minZoom: 13,
        // Increased max zoom to allow seeing house numbers clearly
        maxBounds: [[FOLLONICA_BOUNDS.minLat - 0.05, FOLLONICA_BOUNDS.minLng - 0.05], [FOLLONICA_BOUNDS.maxLat + 0.05, FOLLONICA_BOUNDS.maxLng + 0.05]],
        maxBoundsViscosity: 0.8
    });
    
    mapInstance.current = map;
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    
    // Initialize Drawing Layer Group
    const dl = L.layerGroup().addTo(map);
    drawLayerRef.current = dl;

    map.on('click', (e: L.LeafletMouseEvent) => {
        const { enableClickToPick, onLocationSelect, interactionMode } = propsRef.current;
        const { lat, lng } = e.latlng;
        const { x, y } = projectFromLatLng(lat, lng);

        if (interactionMode === 'draw_block') {
            // Append point
            setDrawPoints(prev => [...prev, { x, y }]);
        } else if (enableClickToPick && onLocationSelect) {
            onLocationSelect({ x, y, lat, lng });
        }
    });

    // Setup Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
       requestAnimationFrame(() => {
          if (mapInstance.current && entries[0].contentRect.width > 0) {
             mapInstance.current.invalidateSize();
          }
       });
    });
    resizeObserver.observe(mapContainer.current);

    // Initial tile layer (default street)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 21, maxNativeZoom: 19 }).addTo(map);

    // Force resize calculation shortly after mount to handle modal animations
    setTimeout(() => {
       map.invalidateSize();
    }, 200);
    
    setTimeout(() => {
       map.invalidateSize();
    }, 500);

    // Cleanup on unmount
    return () => {
       resizeObserver.disconnect();
       if (mapInstance.current) {
          mapInstance.current.remove();
          mapInstance.current = null;
          markersRef.current = {};
          blocksRef.current = {};
          userMarkersRef.current = {};
          drawLayerRef.current = null;
          previewLineRef.current = null;
          pickMarkerRef.current = null;
       }
    };
  }, []); 

  // --- 2. TILE LAYER UPDATES (NEW MAPS) ---
  useEffect(() => {
     const map = mapInstance.current;
     if (!map) return;

     // Remove all tile layers first
     map.eachLayer((layer) => { 
        if (layer instanceof L.TileLayer) map.removeLayer(layer); 
     });
     
     if (mapType === 'street') {
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { 
           maxZoom: 21, 
           maxNativeZoom: 19,
           attribution: '&copy; OpenStreetMap contributors' 
        }).addTo(map);
     } else {
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { 
           maxZoom: 21, 
           maxNativeZoom: 19,
           attribution: 'Esri' 
        }).addTo(map);
        
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png', { 
           maxZoom: 21,
           maxNativeZoom: 20,
           zIndex: 100 
        }).addTo(map);
     }
  }, [mapType]);

  // --- RENDER ACTIVE DRAWING ---
  useEffect(() => {
     if (!mapInstance.current || !drawLayerRef.current) return;
     drawLayerRef.current.clearLayers();

     if (interactionMode === 'draw_block' && drawPoints.length > 0) {
        const latLngs = drawPoints.map(p => projectToLatLng(p.x, p.y));
        latLngs.forEach((ll, idx) => {
           L.circleMarker(ll, { radius: 5, color: idx === 0 ? 'green' : 'white', fillColor: 'red', fillOpacity: 1, weight: 2 }).addTo(drawLayerRef.current!);
        });
        if (latLngs.length > 1) {
           L.polyline(latLngs, { color: 'red', weight: 4, opacity: 0.7, dashArray: '10, 10' }).addTo(drawLayerRef.current!);
        }
     } else {
        if (previewLineRef.current) { previewLineRef.current.remove(); previewLineRef.current = null; }
     }
  }, [drawPoints, interactionMode]);

  // --- MOUSE MOVE PREVIEW ---
  useEffect(() => {
     const map = mapInstance.current;
     if (!map) return;

     const handler = (e: L.LeafletMouseEvent) => {
        if (interactionMode === 'draw_block' && propsRef.current.drawPoints.length > 0) {
           const lastPoint = propsRef.current.drawPoints[propsRef.current.drawPoints.length - 1];
           const startLatLng = projectToLatLng(lastPoint.x, lastPoint.y);
           
           if (!previewLineRef.current) {
              previewLineRef.current = L.polyline([startLatLng, e.latlng], { color: 'red', weight: 2, dashArray: '5, 10', opacity: 0.5 }).addTo(map);
           } else {
              previewLineRef.current.setLatLngs([startLatLng, e.latlng]);
           }
        } else {
           if (previewLineRef.current) { previewLineRef.current.remove(); previewLineRef.current = null; }
        }
     };

     map.on('mousemove', handler);
     return () => { map.off('mousemove', handler); };
  }, [interactionMode]);


  // --- MARKER DIFFING ENGINE (Tasks) ---
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;

    const currentTaskIds = new Set<string>();

    visibleTasks.forEach(task => {
       if (enableClickToPick && task.id === 'preview') return;
       currentTaskIds.add(task.id);

       const displayCoords = taskDisplayCoords.get(task.id);
       if (!displayCoords) return;
       const { lat, lng } = displayCoords;
       const isHighlighted = highlightedTaskId === task.id;

       // 1. Generate Icon HTML based on state
       let markerHtml = '';
       let markerSize: [number, number] = [30, 42];
       let iconAnchor: [number, number] = [15, 42];

       let color = '#10b981'; // Green (Low)
       if (task.priority === Priority.MEDIUM) color = '#eab308'; // Yellow
       if (task.priority === Priority.HIGH) color = '#dc2626';   // Red

       if (isEmergencyMode) {
          markerHtml = `
            <div class="radar-marker">
              <div class="radar-core" style="background-color: ${color}; box-shadow: 0 0 15px ${color}; transform: ${isHighlighted ? 'scale(1.5)' : 'scale(1)'}; transition: transform 0.2s;"></div>
              <div class="radar-ring" style="border-color: ${color}; animation-duration: ${isHighlighted ? '1s' : '2s'};"></div>
              ${isHighlighted ? `<div class="radar-ring" style="border-color: ${color}; animation-duration: 1s; animation-delay: 0.5s;"></div>` : ''}
            </div>
          `;
          markerSize = [40, 40];
          iconAnchor = [20, 20];
       } else {
          let markerColor = color;
          if (task.status === TaskStatus.COMPLETED) markerColor = '#10b981'; // Completed always green
          
          markerHtml = `
            <div style="position: relative; width: 30px; height: 30px;">
               ${(task.priority === Priority.HIGH || isHighlighted) ? '<div class="marker-pulse" style="background-color: '+markerColor+'40"></div>' : ''}
               <div style="background-color: ${markerColor}; transform: ${isHighlighted ? 'scale(1.3) rotate(-45deg)' : 'scale(1) rotate(-45deg)'}; transition: transform 0.2s;" class="custom-marker-pin"></div>
            </div>
          `;
       }

       const icon = L.divIcon({ className: 'custom-div-icon', html: markerHtml, iconSize: markerSize, iconAnchor: iconAnchor });

       // 2. Diffing: Update existing or Create new
       if (markersRef.current[task.id]) {
          const layers = markersRef.current[task.id];
          const mainMarker = layers[0] as L.Marker;
          
          if (mainMarker && mainMarker.setLatLng) {
             const curLatLng = mainMarker.getLatLng();
             if (curLatLng.lat !== lat || curLatLng.lng !== lng) {
                mainMarker.setLatLng([lat, lng]);
             }
             mainMarker.setIcon(icon);
             mainMarker.setZIndexOffset(isHighlighted ? 1000 : 0);
             mainMarker.off('click');
             mainMarker.on('click', () => onTaskClick(task));
             const tooltip = mainMarker.getTooltip();
             if (tooltip) {
                tooltip.setContent(task.title);
             } else {
                mainMarker.bindTooltip(task.title, { direction: 'top', className: 'bg-slate-800 text-white px-2 py-1 rounded border-0 font-bold text-xs' });
             }
          }
       } else {
          const newLayers: L.Layer[] = [];
          const marker = L.marker([lat, lng], { icon, zIndexOffset: isHighlighted ? 1000 : 0 })
             .addTo(map)
             .on('click', () => onTaskClick(task));
          marker.bindTooltip(task.title, { direction: 'top', className: 'bg-slate-800 text-white px-2 py-1 rounded border-0 font-bold text-xs' });
          newLayers.push(marker);
          markersRef.current[task.id] = newLayers;
       }

       // 3. Handle Satellites (Tactical Deployments)
       const layers = markersRef.current[task.id];
       // Remove old satellites (index 1 onwards) - Assuming index 0 is always main marker
       for(let i=1; i<layers.length; i++) {
          layers[i].remove();
       }
       // Truncate array to remove old references
       layers.length = 1; 

       if (task.tacticalDeployments && task.tacticalDeployments.length > 0) {
          task.tacticalDeployments.forEach(dep => {
             const depX = Number(dep.location?.x);
             const depY = Number(dep.location?.y);
             if (!Number.isFinite(depX) || !Number.isFinite(depY)) return;
             const [dLat, dLng] = projectToLatLng(depX, depY);
             if (!Number.isFinite(dLat) || !Number.isFinite(dLng)) return;
             const personnelCount = dep.assignedResources?.personnelIds?.length || 0;
             
             // Draw connection line
             const line = L.polyline([[lat, lng], [dLat, dLng]], {
                color: isEmergencyMode ? '#ef4444' : '#3b82f6', weight: 2, opacity: 0.6, dashArray: '5, 10'
             }).addTo(map);
             
             // Draw satellite marker
             const sIcon = L.divIcon({
                className: 'satellite-marker',
                html: `
                  <div class="flex items-center justify-center w-6 h-6 bg-white border-2 ${isEmergencyMode ? 'border-red-500' : 'border-blue-500'} rounded-full shadow-md">
                     <span class="text-[10px] font-bold text-slate-800">${personnelCount}</span>
                  </div>
                `,
                iconSize: [24, 24], iconAnchor: [12, 12]
             });
             
             const sMarker = L.marker([dLat, dLng], { icon: sIcon }).addTo(map);
             sMarker.bindTooltip(dep.label || 'Dispiegamento tattico', { direction: 'bottom', className: 'bg-white text-slate-800 px-2 py-0.5 rounded text-[10px] font-bold uppercase shadow-sm border border-slate-200' });
             
             layers.push(line, sMarker);
          });
       }
    });

    Object.keys(markersRef.current).forEach(id => {
       if (!currentTaskIds.has(id)) {
          markersRef.current[id].forEach(l => l.remove());
          delete markersRef.current[id];
       }
    });

  }, [visibleTasks, taskDisplayCoords, isEmergencyMode, highlightedTaskId, onTaskClick, enableClickToPick]); 

  // --- ROAD BLOCKS (Diffing with Multi-Point Support) ---
  useEffect(() => {
     const map = mapInstance.current;
     if (!map) return;

     const currentBlockIds = new Set(roadBlocks.map(b => b.id));
     
     // Cleanup
     Object.keys(blocksRef.current).forEach(id => {
        if (!currentBlockIds.has(id)) {
           blocksRef.current[id].forEach(l => l.remove());
           delete blocksRef.current[id];
        }
     });

     // Add/Update
     roadBlocks.forEach(block => {
        if (blocksRef.current[block.id]) return;

        let latLngs: L.LatLngExpression[] = [];
        
        if (block.points && block.points.length > 0) {
           latLngs = block.points.map(p => projectToLatLng(p.x, p.y));
        } else if ((block as any).start && (block as any).end) {
           latLngs = [
              projectToLatLng((block as any).start.x, (block as any).start.y),
              projectToLatLng((block as any).end.x, (block as any).end.y)
           ];
        }

        if (latLngs.length === 0) return;

        const isTotal = block.type === RoadBlockType.TOTAL;
        const isAccident = block.type === RoadBlockType.ACCIDENT;
        const color = (isTotal || isAccident) ? '#ef4444' : '#f59e0b';
        
        const line = L.polyline(latLngs, { color, weight: 6, opacity: 0.9, dashArray: (isTotal || isAccident) ? undefined : '10, 10', lineJoin: 'round' }).addTo(map);
        
        const layers: L.Layer[] = [line];
        
        const startPt = latLngs[0];
        const endPt = latLngs[latLngs.length - 1];

        [startPt, endPt].forEach(p => {
           let html = isAccident ? '<div class="w-6 h-6 bg-red-600 border-2 border-white rounded shadow text-white flex items-center justify-center font-bold">!</div>' : 
                      isTotal ? '<div class="w-6 h-6 bg-red-600 rounded-full border-2 border-white shadow flex items-center justify-center text-white text-[10px]">⛔</div>' :
                      '<div class="w-6 h-6 bg-orange-500 rounded-full border-2 border-white shadow flex items-center justify-center text-white text-[10px]">🚶</div>';
           const m = L.marker(p as L.LatLngExpression, { icon: L.divIcon({ className: '', html, iconSize: [24,24], iconAnchor: [12,12] }) }).addTo(map);
           layers.push(m);
        });
        
        line.bindPopup(`
           <div class="p-1 text-center">
             <strong class="uppercase text-xs ${color === '#ef4444' ? 'text-red-600' : 'text-orange-600'} block mb-1">${isAccident ? 'INCIDENTE' : isTotal ? 'CHIUSURA TOTALE' : 'SOLO PEDONI'}</strong>
             <p class="text-sm font-bold mb-2">${block.reason}</p>
             <button onclick="document.dispatchEvent(new CustomEvent('follonica:removeBlock', {detail: '${block.id}'}))" class="px-3 py-1 bg-red-50 text-red-600 rounded text-[10px] font-bold border border-red-200">Rimuovi</button>
           </div>
        `);

        blocksRef.current[block.id] = layers;
     });
  }, [roadBlocks]);

  // --- PICKING MARKER ---
  useEffect(() => {
     const map = mapInstance.current;
     if (!map) return;

     if (selectedLocation) { // Show selection if provided, regardless of mode (supports WarRoom view selection)
        // Always project from 0-100 system to LatLng
        // This fixes the issue where coordinates with x > 40 were incorrectly treated as raw Lat/Lng
        const [lat, lng] = projectToLatLng(selectedLocation.x, selectedLocation.y);
        
        const pickIcon = L.divIcon({
           className: 'pick-marker',
           html: `
             <div class="relative flex h-6 w-6">
               <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
               <span class="relative inline-flex rounded-full h-6 w-6 bg-blue-600 border-2 border-white shadow-lg"></span>
             </div>
           `,
           iconSize: [24, 24],
           iconAnchor: [12, 12]
        });
        
        if (pickMarkerRef.current) {
           pickMarkerRef.current.setLatLng([lat, lng]);
           if (!map.hasLayer(pickMarkerRef.current)) {
               pickMarkerRef.current.addTo(map);
           }
        } else {
           pickMarkerRef.current = L.marker([lat, lng], { icon: pickIcon, zIndexOffset: 2000 }).addTo(map);
        }
     } else {
        if (pickMarkerRef.current) {
           pickMarkerRef.current.remove();
           pickMarkerRef.current = null;
        }
     }
  }, [selectedLocation]);

  // --- TRACKING USERS ---
  useEffect(() => {
     const map = mapInstance.current;
     if (!map) return;
     const activeIds = new Set(trackingUsers.map(u => u.id));
     Object.keys(userMarkersRef.current).forEach(id => {
        if (!activeIds.has(id)) {
           userMarkersRef.current[id].remove();
           delete userMarkersRef.current[id];
        }
     });
     trackingUsers.forEach(user => {
        if (!user.lastLocation) return;
        const [lat, lng] = projectToLatLng(user.lastLocation.x, user.lastLocation.y);
        if (userMarkersRef.current[user.id]) {
           userMarkersRef.current[user.id].setLatLng([lat, lng]);
        } else {
           const icon = L.divIcon({
              className: 'user-marker',
              html: `<div class="relative w-8 h-8"><img src="${user.avatar}" class="w-full h-full rounded-full border-2 border-white shadow-lg object-cover"/><div class="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border border-white"></div></div>`,
              iconSize: [32, 32], iconAnchor: [16, 16]
           });
           const m = L.marker([lat, lng], { icon, zIndexOffset: 2000 }).addTo(map);
           m.bindTooltip(user.name, { direction: 'top', offset: [0, -10], className: 'font-bold text-xs bg-slate-800 text-white px-2 py-1 rounded border-0' });
           userMarkersRef.current[user.id] = m;
        }
     });
  }, [trackingUsers]);

  // --- CURSOR LOGIC ---
  useEffect(() => {
     if (mapContainer.current) {
        if (interactionMode === 'draw_block') mapContainer.current.classList.add('cursor-crosshair');
        else mapContainer.current.classList.remove('cursor-crosshair');
     }
  }, [interactionMode]);

  // --- EVENTS & UTILS ---
  useEffect(() => {
     const h = (e: any) => { if (onBlockRemove) onBlockRemove(e.detail); };
     document.addEventListener('follonica:removeBlock', h);
     return () => document.removeEventListener('follonica:removeBlock', h);
  }, [onBlockRemove]);

  // --- FLY TO HANDLER ---
  useEffect(() => {
     if (flyToPoint && mapInstance.current) {
        try {
           mapInstance.current.invalidateSize(); 
           mapInstance.current.flyTo([flyToPoint.lat, flyToPoint.lng], 18, { animate: true, duration: 1.5 });
           
           // Removed the onLocationSelect call here as it was causing the "gray map" issues
           // by triggering state updates with raw LatLng instead of projected coords.
           // The parent handles coordinate state update explicitly when searching.
        } catch (e) {
           console.warn("Map not ready for flyTo", e);
        }
     }
  }, [flyToPoint]);

  const handleGPS = () => {
     if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(p => {
           setUserPos([p.coords.latitude, p.coords.longitude]);
           mapInstance.current?.flyTo([p.coords.latitude, p.coords.longitude], 17);
           if (enableClickToPick && onLocationSelect) {
              const { x, y } = projectFromLatLng(p.coords.latitude, p.coords.longitude);
              onLocationSelect({ x, y, lat: p.coords.latitude, lng: p.coords.longitude });
           }
        }, (err) => console.error(err), { enableHighAccuracy: true });
     }
  };

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-inner bg-slate-100 group">
      <div ref={mapContainer} className="w-full h-full z-0" />
      <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
         <div className="bg-white rounded-lg shadow-md border border-slate-200 overflow-hidden flex flex-col">
            <button onClick={() => setMapType('street')} className={`p-2 transition-colors ${mapType === 'street' ? 'bg-blue-50 text-blue-600' : 'bg-white text-slate-500 hover:bg-slate-50'}`} title="Mappa Stradale (OpenStreetMap Dettagliata)">
               <MapIcon size={20} />
            </button>
            <div className="h-[1px] bg-slate-100 w-full"></div>
            <button onClick={() => setMapType('satellite')} className={`p-2 transition-colors ${mapType === 'satellite' ? 'bg-blue-50 text-blue-600' : 'bg-white text-slate-500 hover:bg-slate-50'}`} title="Satellite Ibrido">
               <Satellite size={20} />
            </button>
         </div>
         <button onClick={handleGPS} className="bg-white p-2 rounded-lg shadow-md border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-slate-50 transition-colors"><Crosshair size={20} /></button>
      </div>
    </div>
  );
};

export default MapBoard;
