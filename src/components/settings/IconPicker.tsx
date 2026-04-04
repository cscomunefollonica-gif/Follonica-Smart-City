
import React from 'react';
import { 
  Siren, Flame, ShieldAlert, HeartPulse, Stethoscope, FireExtinguisher, Megaphone, Radio, Octagon, Triangle, AlertTriangle, ShieldCheck,
  Building2, Factory, Warehouse, Landmark, UtilityPole, Fence, BrickWall, Container, Construction,
  Hammer, Wrench, PaintBucket, Cone, HardHat, Shovel, Ruler, Scissors, PenTool, Gauge, Briefcase, Zap, Droplet, Lightbulb, Trash2,
  CarFront, Truck, Bus, Train, Bike, Ship, Anchor, Plane, Navigation, MapPin, Signpost,
  TreeDeciduous, Leaf, Sprout, Flower, Mountain, Waves, Snowflake, CloudRain, CloudSun, Wind, BatteryCharging
} from 'lucide-react';

// --- ICON LIBRARY MAPPING ---
export const ICON_CATEGORIES = {
   "Emergenza & Soccorso": { Siren, Flame, ShieldAlert, HeartPulse, Stethoscope, FireExtinguisher, Megaphone, Radio, Octagon, Triangle, AlertTriangle, ShieldCheck },
   "Infrastrutture & Edifici": { Building2, Factory, Warehouse, Landmark, UtilityPole, Fence, BrickWall, Container, Construction, Home: Building2 },
   "Manutenzione & Lavori": { Hammer, Wrench, PaintBucket, Cone, HardHat, Shovel, Ruler, Scissors, PenTool, Gauge, Briefcase, Zap, Droplet, Lightbulb, Trash2 },
   "Veicoli & Trasporti": { CarFront, Truck, Bus, Train, Bike, Ship, Anchor, Plane, Navigation, MapPin, Signpost },
   "Natura & Ambiente": { TreeDeciduous, Leaf, Sprout, Flower, Mountain, Waves, Snowflake, CloudRain, CloudSun, Wind, BatteryCharging }
};

// Flatten for lookup
export const ALL_ICONS = Object.values(ICON_CATEGORIES).reduce((acc, cat) => ({...acc, ...cat}), {}) as any;

interface IconPickerProps {
  currentIcon: string;
  onSelect: (icon: string) => void;
  onClose: () => void;
}

const IconPicker: React.FC<IconPickerProps> = ({ currentIcon, onSelect, onClose }) => {
  return (
     <div className="absolute top-12 left-0 right-0 z-50 bg-white shadow-2xl rounded-2xl border border-slate-200 p-4 animate-in zoom-in-95 max-h-[400px] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center mb-3 border-b pb-2 shrink-0">
           <span className="text-xs font-bold uppercase text-slate-500">Libreria Icone</span>
           <button onClick={onClose} className="text-slate-400 hover:text-red-500"><Trash2 size={14}/></button>
        </div>
        <div className="overflow-y-auto custom-scrollbar flex-1 space-y-4 pr-1">
           {Object.entries(ICON_CATEGORIES).map(([catName, icons]) => (
              <div key={catName}>
                 <h5 className="text-[10px] font-black text-blue-600 uppercase tracking-wider mb-2 sticky top-0 bg-white/95 backdrop-blur py-1 border-b border-slate-100">{catName}</h5>
                 <div className="grid grid-cols-8 gap-2">
                    {Object.keys(icons).map(iconName => {
                       const IconComp = icons[iconName as keyof typeof icons] as React.ElementType;
                       return (
                          <button 
                             key={iconName}
                             onClick={() => { onSelect(iconName); onClose(); }}
                             className={`p-2 rounded-lg flex items-center justify-center transition-all aspect-square ${currentIcon === iconName ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-50 text-slate-500 hover:bg-blue-100 hover:text-blue-600'}`}
                             title={iconName}
                          >
                             <IconComp size={18} />
                          </button>
                       )
                    })}
                 </div>
              </div>
           ))}
        </div>
     </div>
  );
};

export default IconPicker;
