import React, { useMemo, useState } from 'react';
import {
  Siren, Flame, ShieldAlert, HeartPulse, Stethoscope, FireExtinguisher, Megaphone, Radio, Octagon, Triangle, AlertTriangle, ShieldCheck,
  Building2, Factory, Warehouse, Landmark, UtilityPole, Fence, BrickWall, Container, Construction,
  Hammer, Wrench, PaintBucket, Cone, HardHat, Shovel, Ruler, Scissors, PenTool, Gauge, Briefcase, Zap, Droplet, Lightbulb, Trash2,
  CarFront, Truck, Bus, Train, Bike, Ship, Anchor, Plane, Navigation, MapPin, Signpost,
  TreeDeciduous, Leaf, Sprout, Flower, Mountain, Waves, Snowflake, CloudRain, CloudSun, Wind, BatteryCharging,
  Search
} from 'lucide-react';

type TokenIconProps = Omit<React.HTMLAttributes<HTMLSpanElement>, 'color'> & {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
};

type EmojiEntry = {
  emoji: string;
  label: string;
  category: string;
  keywords: string[];
};

const toCssSize = (value?: number | string): string | undefined => {
  if (value === undefined || value === null) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
};

const createEmojiIconComponent = (emoji: string): React.FC<TokenIconProps> => {
  const EmojiIcon: React.FC<TokenIconProps> = ({
    size,
    color,
    strokeWidth: _strokeWidth,
    absoluteStrokeWidth: _absoluteStrokeWidth,
    className,
    style,
    ...rest
  }) => (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        fontSize: toCssSize(size),
        color,
        ...style,
      }}
      aria-hidden="true"
      {...rest}
    >
      {emoji}
    </span>
  );

  EmojiIcon.displayName = `EmojiIcon(${emoji})`;
  return EmojiIcon;
};

const EMOJI_ICON_CACHE = new Map<string, React.ElementType>();

// --- ICON LIBRARY MAPPING (compatibility) ---
export const ICON_CATEGORIES: Record<string, Record<string, React.ElementType>> = {
  'Emergenza & Soccorso': { Siren, Flame, ShieldAlert, HeartPulse, Stethoscope, FireExtinguisher, Megaphone, Radio, Octagon, Triangle, AlertTriangle, ShieldCheck },
  'Infrastrutture & Edifici': { Building2, Factory, Warehouse, Landmark, UtilityPole, Fence, BrickWall, Container, Construction, Home: Building2 },
  'Manutenzione & Lavori': { Hammer, Wrench, PaintBucket, Cone, HardHat, Shovel, Ruler, Scissors, PenTool, Gauge, Briefcase, Zap, Droplet, Lightbulb, Trash2 },
  'Veicoli & Trasporti': { CarFront, Truck, Bus, Train, Bike, Ship, Anchor, Plane, Navigation, MapPin, Signpost },
  'Natura & Ambiente': { TreeDeciduous, Leaf, Sprout, Flower, Mountain, Waves, Snowflake, CloudRain, CloudSun, Wind, BatteryCharging }
};

// Flatten for lookup
export const ALL_ICONS: Record<string, React.ElementType> = Object.values(ICON_CATEGORIES).reduce(
  (acc, cat) => ({ ...acc, ...cat }),
  {} as Record<string, React.ElementType>
);

export const isEmojiIconToken = (value: string) => /[\p{Extended_Pictographic}\uFE0F]/u.test(value);

export const getIconComponentByToken = (iconToken: string | undefined, fallback: React.ElementType): React.ElementType => {
  if (!iconToken) return fallback;

  const mapped = ALL_ICONS[iconToken];
  if (mapped) return mapped;

  if (isEmojiIconToken(iconToken)) {
    const cached = EMOJI_ICON_CACHE.get(iconToken);
    if (cached) return cached;
    const created = createEmojiIconComponent(iconToken);
    EMOJI_ICON_CACHE.set(iconToken, created);
    return created;
  }

  return fallback;
};

const EMOJI_LIBRARY: EmojiEntry[] = [
  { emoji: '🚨', label: 'Sirena', category: 'Emergenza & Sicurezza', keywords: ['allarme', 'sos', 'sirena', 'emergenza', 'sicurezza'] },
  { emoji: '🆘', label: 'SOS', category: 'Emergenza & Sicurezza', keywords: ['sos', 'aiuto', 'emergenza', 'soccorso'] },
  { emoji: '⚠️', label: 'Pericolo', category: 'Emergenza & Sicurezza', keywords: ['warning', 'attenzione', 'pericolo', 'rischio'] },
  { emoji: '🚧', label: 'Cantiere', category: 'Emergenza & Sicurezza', keywords: ['cantiere', 'strada', 'lavori', 'barriera'] },
  { emoji: '🚫', label: 'Divieto', category: 'Emergenza & Sicurezza', keywords: ['stop', 'divieto', 'chiuso', 'blocco'] },
  { emoji: '🛑', label: 'Stop', category: 'Emergenza & Sicurezza', keywords: ['stop', 'blocco', 'strada'] },
  { emoji: '📛', label: 'Alert', category: 'Emergenza & Sicurezza', keywords: ['alert', 'allerta', 'attenzione'] },
  { emoji: '🧯', label: 'Estintore', category: 'Emergenza & Sicurezza', keywords: ['fuoco', 'incendio', 'estintore'] },
  { emoji: '🔥', label: 'Fuoco', category: 'Emergenza & Sicurezza', keywords: ['incendio', 'fiamme', 'emergenza'] },
  { emoji: '🌋', label: 'Disastro', category: 'Emergenza & Sicurezza', keywords: ['disastro', 'evento', 'grave'] },
  { emoji: '💥', label: 'Esplosione', category: 'Emergenza & Sicurezza', keywords: ['esplosione', 'urto', 'incidente'] },
  { emoji: '🩺', label: 'Sanitario', category: 'Emergenza & Sicurezza', keywords: ['medico', 'sanitario', 'soccorso'] },
  { emoji: '❤️', label: 'Cuore', category: 'Emergenza & Sicurezza', keywords: ['salute', 'cuore', 'soccorso'] },
  { emoji: '🏥', label: 'Ospedale', category: 'Emergenza & Sicurezza', keywords: ['ospedale', 'pronto soccorso', 'sanita'] },
  { emoji: '🚑', label: 'Ambulanza', category: 'Emergenza & Sicurezza', keywords: ['ambulanza', 'soccorso', '118'] },
  { emoji: '🚒', label: 'Vigili del Fuoco', category: 'Emergenza & Sicurezza', keywords: ['vigili', 'fuoco', 'camion'] },
  { emoji: '🚓', label: 'Polizia', category: 'Emergenza & Sicurezza', keywords: ['polizia', 'sicurezza', 'forze ordine'] },
  { emoji: '🛡️', label: 'Protezione', category: 'Emergenza & Sicurezza', keywords: ['protezione', 'scudo', 'sicurezza'] },
  { emoji: '🔒', label: 'Bloccato', category: 'Emergenza & Sicurezza', keywords: ['chiuso', 'lock', 'sicuro'] },
  { emoji: '📢', label: 'Avviso', category: 'Emergenza & Sicurezza', keywords: ['notifica', 'avviso', 'comunicazione'] },

  { emoji: '🏗️', label: 'Costruzione', category: 'Infrastrutture', keywords: ['costruzione', 'edilizia', 'lavori'] },
  { emoji: '🏢', label: 'Edificio', category: 'Infrastrutture', keywords: ['edificio', 'palazzo', 'struttura'] },
  { emoji: '🏭', label: 'Fabbrica', category: 'Infrastrutture', keywords: ['fabbrica', 'industria'] },
  { emoji: '🏫', label: 'Scuola', category: 'Infrastrutture', keywords: ['scuola', 'edificio scolastico'] },
  { emoji: '🏛️', label: 'Istituzione', category: 'Infrastrutture', keywords: ['comune', 'edificio pubblico', 'istituzione'] },
  { emoji: '🧱', label: 'Muro', category: 'Infrastrutture', keywords: ['muro', 'mattoni', 'edilizia'] },
  { emoji: '🪨', label: 'Materiale', category: 'Infrastrutture', keywords: ['materiale', 'rocce', 'strada'] },
  { emoji: '🛣️', label: 'Viabilità', category: 'Infrastrutture', keywords: ['strada', 'viabilita', 'asfalto'] },
  { emoji: '🛤️', label: 'Binari', category: 'Infrastrutture', keywords: ['binari', 'ferrovia'] },
  { emoji: '🌉', label: 'Ponte', category: 'Infrastrutture', keywords: ['ponte', 'attraversamento'] },
  { emoji: '🚦', label: 'Semaforo', category: 'Infrastrutture', keywords: ['semaforo', 'traffico'] },
  { emoji: '🚥', label: 'Segnalazione', category: 'Infrastrutture', keywords: ['segnali', 'traffico'] },
  { emoji: '🗼', label: 'Palo', category: 'Infrastrutture', keywords: ['palo', 'rete', 'impianto'] },
  { emoji: '🏚️', label: 'Danno Edile', category: 'Infrastrutture', keywords: ['cedimento', 'danno', 'edificio'] },
  { emoji: '🏠', label: 'Casa', category: 'Infrastrutture', keywords: ['abitazione', 'casa'] },
  { emoji: '🏘️', label: 'Quartiere', category: 'Infrastrutture', keywords: ['quartiere', 'residenziale'] },
  { emoji: '📍', label: 'Posizione', category: 'Infrastrutture', keywords: ['mappa', 'pin', 'posizione'] },
  { emoji: '🗺️', label: 'Mappa', category: 'Infrastrutture', keywords: ['mappa', 'territorio', 'area'] },
  { emoji: '🧭', label: 'Navigazione', category: 'Infrastrutture', keywords: ['navigazione', 'direzione'] },
  { emoji: '🏙️', label: 'Citta', category: 'Infrastrutture', keywords: ['citta', 'urbano'] },

  { emoji: '🔧', label: 'Riparazione', category: 'Manutenzione', keywords: ['riparare', 'manutenzione', 'tecnico'] },
  { emoji: '🔨', label: 'Intervento', category: 'Manutenzione', keywords: ['martello', 'lavori', 'manutenzione'] },
  { emoji: '🪛', label: 'Cacciavite', category: 'Manutenzione', keywords: ['utensile', 'intervento'] },
  { emoji: '⚙️', label: 'Impianti', category: 'Manutenzione', keywords: ['impianto', 'configurazione', 'tecnico'] },
  { emoji: '🧰', label: 'Attrezzi', category: 'Manutenzione', keywords: ['attrezzi', 'kit', 'manutenzione'] },
  { emoji: '🛠️', label: 'Lavori', category: 'Manutenzione', keywords: ['lavori', 'attivita', 'operativo'] },
  { emoji: '🪚', label: 'Taglio', category: 'Manutenzione', keywords: ['taglio', 'legno', 'intervento'] },
  { emoji: '✂️', label: 'Forbici', category: 'Manutenzione', keywords: ['taglio', 'potatura'] },
  { emoji: '🖌️', label: 'Verniciatura', category: 'Manutenzione', keywords: ['vernice', 'pittura'] },
  { emoji: '🪣', label: 'Pulizia', category: 'Manutenzione', keywords: ['pulizia', 'secchio', 'lavaggio'] },
  { emoji: '🧹', label: 'Spazzamento', category: 'Manutenzione', keywords: ['spazzare', 'pulizia', 'strada'] },
  { emoji: '🧽', label: 'Sanificazione', category: 'Manutenzione', keywords: ['pulizia', 'igiene'] },
  { emoji: '💡', label: 'Luce', category: 'Manutenzione', keywords: ['lampada', 'illuminazione', 'luce'] },
  { emoji: '🔌', label: 'Elettrico', category: 'Manutenzione', keywords: ['corrente', 'elettrico', 'presa'] },
  { emoji: '⚡', label: 'Energia', category: 'Manutenzione', keywords: ['energia', 'guasto', 'corrente'] },
  { emoji: '💧', label: 'Acqua', category: 'Manutenzione', keywords: ['idrico', 'acqua', 'perdita'] },
  { emoji: '🧪', label: 'Controllo', category: 'Manutenzione', keywords: ['test', 'controllo'] },
  { emoji: '🧯', label: 'Sicurezza Cantiere', category: 'Manutenzione', keywords: ['cantiere', 'sicurezza'] },
  { emoji: '🏷️', label: 'Etichetta', category: 'Manutenzione', keywords: ['tag', 'categoria'] },
  { emoji: '📋', label: 'Checklist', category: 'Manutenzione', keywords: ['checklist', 'controlli', 'attivita'] },

  { emoji: '🚗', label: 'Auto', category: 'Mezzi & Mobilita', keywords: ['auto', 'veicolo', 'intervento'] },
  { emoji: '🚕', label: 'Taxi', category: 'Mezzi & Mobilita', keywords: ['mobilita', 'traffico'] },
  { emoji: '🚙', label: 'Fuoristrada', category: 'Mezzi & Mobilita', keywords: ['4x4', 'fuoristrada', 'emergenza'] },
  { emoji: '🛻', label: 'Pickup', category: 'Mezzi & Mobilita', keywords: ['pickup', 'mezzo'] },
  { emoji: '🚚', label: 'Camion', category: 'Mezzi & Mobilita', keywords: ['camion', 'trasporto'] },
  { emoji: '🚛', label: 'Autocarro', category: 'Mezzi & Mobilita', keywords: ['autocarro', 'mezzo'] },
  { emoji: '🚜', label: 'Trattore', category: 'Mezzi & Mobilita', keywords: ['trattore', 'mezzo', 'rurale'] },
  { emoji: '🚌', label: 'Bus', category: 'Mezzi & Mobilita', keywords: ['bus', 'trasporto pubblico'] },
  { emoji: '🚐', label: 'Furgone', category: 'Mezzi & Mobilita', keywords: ['furgone', 'trasporto'] },
  { emoji: '🚲', label: 'Bicicletta', category: 'Mezzi & Mobilita', keywords: ['bici', 'mobilita'] },
  { emoji: '🏍️', label: 'Moto', category: 'Mezzi & Mobilita', keywords: ['moto', 'mobilita'] },
  { emoji: '🚆', label: 'Treno', category: 'Mezzi & Mobilita', keywords: ['treno', 'ferrovia'] },
  { emoji: '✈️', label: 'Aereo', category: 'Mezzi & Mobilita', keywords: ['aereo', 'volo'] },
  { emoji: '🚁', label: 'Elicottero', category: 'Mezzi & Mobilita', keywords: ['elicottero', 'soccorso'] },
  { emoji: '🚤', label: 'Motoscafo', category: 'Mezzi & Mobilita', keywords: ['barca', 'acqua', 'soccorso'] },
  { emoji: '⛵', label: 'Barca', category: 'Mezzi & Mobilita', keywords: ['nave', 'barca', 'mare'] },
  { emoji: '🚢', label: 'Nave', category: 'Mezzi & Mobilita', keywords: ['nave', 'porto'] },
  { emoji: '⚓', label: 'Ancora', category: 'Mezzi & Mobilita', keywords: ['ancora', 'porto'] },
  { emoji: '⛽', label: 'Carburante', category: 'Mezzi & Mobilita', keywords: ['benzina', 'rifornimento'] },
  { emoji: '🛞', label: 'Ruota', category: 'Mezzi & Mobilita', keywords: ['gomma', 'ruota', 'mezzo'] },

  { emoji: '🌳', label: 'Albero', category: 'Natura & Ambiente', keywords: ['verde', 'albero', 'pubblico'] },
  { emoji: '🌲', label: 'Bosco', category: 'Natura & Ambiente', keywords: ['bosco', 'alberi', 'verde'] },
  { emoji: '🌿', label: 'Vegetazione', category: 'Natura & Ambiente', keywords: ['erba', 'vegetazione', 'ambiente'] },
  { emoji: '🍃', label: 'Foglia', category: 'Natura & Ambiente', keywords: ['foglia', 'verde'] },
  { emoji: '🌱', label: 'Germoglio', category: 'Natura & Ambiente', keywords: ['pianta', 'crescita', 'verde'] },
  { emoji: '🌷', label: 'Fiore', category: 'Natura & Ambiente', keywords: ['fiore', 'aiuola'] },
  { emoji: '🌻', label: 'Giardino', category: 'Natura & Ambiente', keywords: ['giardino', 'fiori'] },
  { emoji: '🌾', label: 'Campo', category: 'Natura & Ambiente', keywords: ['campo', 'agricolo'] },
  { emoji: '🌊', label: 'Onde', category: 'Natura & Ambiente', keywords: ['mare', 'acqua', 'onde'] },
  { emoji: '💦', label: 'Spruzzi', category: 'Natura & Ambiente', keywords: ['acqua', 'perdita', 'idrico'] },
  { emoji: '🌧️', label: 'Pioggia', category: 'Natura & Ambiente', keywords: ['pioggia', 'meteo'] },
  { emoji: '⛈️', label: 'Temporale', category: 'Natura & Ambiente', keywords: ['temporale', 'allerta meteo'] },
  { emoji: '🌩️', label: 'Fulmine', category: 'Natura & Ambiente', keywords: ['fulmine', 'meteo'] },
  { emoji: '🌪️', label: 'Vento Forte', category: 'Natura & Ambiente', keywords: ['vento', 'tromba', 'meteo'] },
  { emoji: '🌫️', label: 'Nebbia', category: 'Natura & Ambiente', keywords: ['nebbia', 'visibilita'] },
  { emoji: '❄️', label: 'Neve', category: 'Natura & Ambiente', keywords: ['neve', 'ghiaccio', 'inverno'] },
  { emoji: '🧊', label: 'Ghiaccio', category: 'Natura & Ambiente', keywords: ['ghiaccio', 'freddo'] },
  { emoji: '☀️', label: 'Sole', category: 'Natura & Ambiente', keywords: ['sole', 'meteo'] },
  { emoji: '🌙', label: 'Notte', category: 'Natura & Ambiente', keywords: ['notte', 'buio'] },
  { emoji: '⛰️', label: 'Montagna', category: 'Natura & Ambiente', keywords: ['montagna', 'territorio'] },

  { emoji: '👤', label: 'Persona', category: 'Persone & Squadre', keywords: ['persona', 'utente', 'operatore'] },
  { emoji: '👥', label: 'Squadra', category: 'Persone & Squadre', keywords: ['team', 'gruppo', 'squadra'] },
  { emoji: '🧑‍🔧', label: 'Tecnico', category: 'Persone & Squadre', keywords: ['tecnico', 'manutentore'] },
  { emoji: '👮', label: 'Agente', category: 'Persone & Squadre', keywords: ['agente', 'polizia'] },
  { emoji: '🧑‍🚒', label: 'Pompiere', category: 'Persone & Squadre', keywords: ['pompiere', 'vigili fuoco'] },
  { emoji: '🧑‍⚕️', label: 'Sanitario', category: 'Persone & Squadre', keywords: ['medico', 'sanitario'] },
  { emoji: '🧑‍💼', label: 'Ufficio', category: 'Persone & Squadre', keywords: ['ufficio', 'amministrazione'] },
  { emoji: '🦺', label: 'Alta Visibilita', category: 'Persone & Squadre', keywords: ['gilet', 'sicurezza', 'cantiere'] },
  { emoji: '⛑️', label: 'Casco', category: 'Persone & Squadre', keywords: ['casco', 'cantiere', 'operaio'] },
  { emoji: '🫡', label: 'Coordinamento', category: 'Persone & Squadre', keywords: ['coordinamento', 'ok'] },
  { emoji: '📞', label: 'Telefono', category: 'Persone & Squadre', keywords: ['chiamata', 'contatto'] },
  { emoji: '📲', label: 'Contatto Rapido', category: 'Persone & Squadre', keywords: ['telefono', 'chat'] },
  { emoji: '💬', label: 'Messaggi', category: 'Persone & Squadre', keywords: ['chat', 'messaggi', 'comunicazioni'] },
  { emoji: '📣', label: 'Comunicazione', category: 'Persone & Squadre', keywords: ['annuncio', 'comunicazione'] },
  { emoji: '📨', label: 'Invio', category: 'Persone & Squadre', keywords: ['invia', 'messaggio'] },
  { emoji: '✉️', label: 'Mail', category: 'Persone & Squadre', keywords: ['email', 'mail'] },
  { emoji: '📡', label: 'Radio', category: 'Persone & Squadre', keywords: ['radio', 'segnale'] },
  { emoji: '📶', label: 'Segnale', category: 'Persone & Squadre', keywords: ['segnale', 'rete'] },
  { emoji: '📵', label: 'Senza Segnale', category: 'Persone & Squadre', keywords: ['offline', 'rete assente'] },
  { emoji: '🤝', label: 'Cooperazione', category: 'Persone & Squadre', keywords: ['collaborazione', 'team'] },

  { emoji: '📄', label: 'Documento', category: 'Organizzazione', keywords: ['documento', 'file'] },
  { emoji: '🗂️', label: 'Archivio', category: 'Organizzazione', keywords: ['archivio', 'cartella'] },
  { emoji: '🗃️', label: 'Schedario', category: 'Organizzazione', keywords: ['database', 'archivio'] },
  { emoji: '📊', label: 'Report', category: 'Organizzazione', keywords: ['report', 'analisi', 'dati'] },
  { emoji: '📈', label: 'Trend', category: 'Organizzazione', keywords: ['grafico', 'trend'] },
  { emoji: '📝', label: 'Nota', category: 'Organizzazione', keywords: ['nota', 'task', 'todo'] },
  { emoji: '📌', label: 'Pin', category: 'Organizzazione', keywords: ['pin', 'evidenza'] },
  { emoji: '📎', label: 'Allegato', category: 'Organizzazione', keywords: ['allegato', 'clip'] },
  { emoji: '🔍', label: 'Ricerca', category: 'Organizzazione', keywords: ['cerca', 'filtro'] },
  { emoji: '🔄', label: 'Aggiorna', category: 'Organizzazione', keywords: ['refresh', 'aggiorna'] },
  { emoji: '💾', label: 'Salva', category: 'Organizzazione', keywords: ['salva', 'backup'] },
  { emoji: '⬇️', label: 'Download', category: 'Organizzazione', keywords: ['download', 'scarica'] },
  { emoji: '⬆️', label: 'Upload', category: 'Organizzazione', keywords: ['upload', 'carica'] },
  { emoji: '🖨️', label: 'Stampa', category: 'Organizzazione', keywords: ['stampa', 'printer'] },
  { emoji: '🧠', label: 'Analisi', category: 'Organizzazione', keywords: ['analisi', 'intelligenza'] },
  { emoji: '🤖', label: 'Automazione', category: 'Organizzazione', keywords: ['bot', 'automazione', 'ai'] },
  { emoji: '🖥️', label: 'Sistema', category: 'Organizzazione', keywords: ['sistema', 'monitor'] },
  { emoji: '💻', label: 'Terminale', category: 'Organizzazione', keywords: ['terminale', 'codice'] },
  { emoji: '🔑', label: 'Accesso', category: 'Organizzazione', keywords: ['chiave', 'accesso', 'password'] },
  { emoji: '✅', label: 'Completato', category: 'Organizzazione', keywords: ['ok', 'completo', 'fatto'] }
];

const FREQUENT_EMOJI = ['🚨', '🚧', '🌳', '🛣️', '🚦', '💧', '⚡', '🔧', '🧱', '👥', '🧯', '📍'];
const RECENT_ICONS_KEY = 'follonica_icon_picker_recent';
const MAX_RECENT_ICONS = 24;

const readRecentIconTokens = (): string[] => {
  try {
    const raw = localStorage.getItem(RECENT_ICONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
};

const saveRecentIconTokens = (tokens: string[]) => {
  try {
    localStorage.setItem(RECENT_ICONS_KEY, JSON.stringify(tokens));
  } catch {
    // Ignore storage errors: picker still works without persistence.
  }
};

interface IconPickerProps {
  currentIcon: string;
  onSelect: (icon: string) => void;
  onClose: () => void;
}

const IconPicker: React.FC<IconPickerProps> = ({ currentIcon, onSelect, onClose }) => {
  const [query, setQuery] = useState('');
  const [recentTokens, setRecentTokens] = useState<string[]>(() => readRecentIconTokens());

  const normalizedQuery = query.trim().toLowerCase();

  const filteredEmoji = useMemo(() => {
    if (!normalizedQuery) return EMOJI_LIBRARY;

    return EMOJI_LIBRARY.filter((entry) => {
      const haystack = `${entry.label} ${entry.category} ${entry.keywords.join(' ')}`.toLowerCase();
      return haystack.includes(normalizedQuery) || entry.emoji.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const groupedEmoji = useMemo(() => {
    return filteredEmoji.reduce<Record<string, EmojiEntry[]>>((acc, entry) => {
      if (!acc[entry.category]) acc[entry.category] = [];
      acc[entry.category].push(entry);
      return acc;
    }, {});
  }, [filteredEmoji]);

  const frequentEntries = useMemo(() => {
    const set = new Set(FREQUENT_EMOJI);
    return EMOJI_LIBRARY.filter((entry) => set.has(entry.emoji));
  }, []);

  const legacyIconEntries = useMemo(() => {
    const allLegacy = Object.entries(ALL_ICONS);
    if (!normalizedQuery) return allLegacy;
    return allLegacy.filter(([name]) => name.toLowerCase().includes(normalizedQuery));
  }, [normalizedQuery]);

  const selectAndClose = (token: string) => {
    setRecentTokens((prev) => {
      const next = [token, ...prev.filter((item) => item !== token)].slice(0, MAX_RECENT_ICONS);
      saveRecentIconTokens(next);
      return next;
    });
    onSelect(token);
    onClose();
  };

  return (
    <div className="absolute top-12 left-0 right-0 z-50 bg-white shadow-2xl rounded-2xl border border-slate-200 p-4 animate-in zoom-in-95 max-h-[430px] overflow-hidden flex flex-col">
      <div className="flex justify-between items-center mb-3 border-b pb-2 shrink-0">
        <span className="text-xs font-bold uppercase text-slate-500">Emoji & Icone</span>
        <button onClick={onClose} className="text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
      </div>

      <div className="relative mb-3 shrink-0">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cerca emoji (es. strada, verde, incendio...)"
          className="w-full pl-8 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
        />
      </div>

      <div className="overflow-y-auto custom-scrollbar flex-1 space-y-4 pr-1">
        {!normalizedQuery && recentTokens.length > 0 && (
          <div>
            <h5 className="text-[10px] font-black text-fuchsia-600 uppercase tracking-wider mb-2">Preferite Recenti</h5>
            <div className="grid grid-cols-10 gap-1.5">
              {recentTokens.map((token) => {
                const IconComp = getIconComponentByToken(token, Briefcase);
                return (
                  <button
                    key={`recent-${token}`}
                    onClick={() => selectAndClose(token)}
                    className={`h-8 rounded-md flex items-center justify-center transition-all ${currentIcon === token ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700'}`}
                    title={token}
                  >
                    <IconComp size={18} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!normalizedQuery && (
          <div>
            <h5 className="text-[10px] font-black text-blue-600 uppercase tracking-wider mb-2">Frequenti</h5>
            <div className="grid grid-cols-10 gap-1.5">
              {frequentEntries.map((entry) => (
                <button
                  key={`fav-${entry.emoji}`}
                  onClick={() => selectAndClose(entry.emoji)}
                  className={`h-8 rounded-md flex items-center justify-center text-lg transition-all ${currentIcon === entry.emoji ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-50 hover:bg-blue-50'}`}
                  title={entry.label}
                >
                  {entry.emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {Object.entries(groupedEmoji).map(([category, entries]) => (
          <div key={category}>
            <h5 className="text-[10px] font-black text-emerald-600 uppercase tracking-wider mb-2 sticky top-0 bg-white/95 backdrop-blur py-1 border-b border-slate-100">
              {category}
            </h5>
            <div className="grid grid-cols-10 gap-1.5">
              {entries.map((entry) => (
                <button
                  key={`${category}-${entry.emoji}-${entry.label}`}
                  onClick={() => selectAndClose(entry.emoji)}
                  className={`h-8 rounded-md flex items-center justify-center text-lg transition-all ${currentIcon === entry.emoji ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-50 hover:bg-blue-50'}`}
                  title={`${entry.label} (${entry.emoji})`}
                >
                  {entry.emoji}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div>
          <h5 className="text-[10px] font-black text-violet-600 uppercase tracking-wider mb-2 sticky top-0 bg-white/95 backdrop-blur py-1 border-b border-slate-100">
            Icone Classiche
          </h5>
          {legacyIconEntries.length > 0 ? (
            <div className="grid grid-cols-8 gap-2">
              {legacyIconEntries.map(([iconName, IconComp]) => (
                <button
                  key={`legacy-${iconName}`}
                  onClick={() => selectAndClose(iconName)}
                  className={`p-2 rounded-lg flex items-center justify-center transition-all aspect-square ${currentIcon === iconName ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-50 text-slate-500 hover:bg-blue-100 hover:text-blue-600'}`}
                  title={iconName}
                >
                  <IconComp size={18} />
                </button>
              ))}
            </div>
          ) : (
            <div className="text-[11px] text-slate-400 italic p-2">Nessuna icona classica trovata.</div>
          )}
        </div>

        {filteredEmoji.length === 0 && (
          <div className="text-[11px] text-slate-400 italic p-2">Nessuna emoji trovata per questa ricerca.</div>
        )}
      </div>
    </div>
  );
};

export default IconPicker;
