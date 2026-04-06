import React from 'react';

type EmojiIconProps = Omit<React.HTMLAttributes<HTMLSpanElement>, 'color'> & {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
};

const toCssSize = (value?: number | string): string | undefined => {
  if (value === undefined || value === null) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
};

const createEmojiIcon = (emoji: string) => {
  const EmojiIcon = React.forwardRef<HTMLSpanElement, EmojiIconProps>(function EmojiIcon(
    { size, color, strokeWidth: _strokeWidth, absoluteStrokeWidth: _absoluteStrokeWidth, style, className, ...rest },
    ref,
  ) {
    return (
      <span
        ref={ref}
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
  });

  return EmojiIcon;
};

const EMOJI_BY_ICON: Record<string, string> = {
  "Activity": "📊",
  "AlertCircle": "⚠️",
  "AlertTriangle": "⚠️",
  "Anchor": "⚓",
  "Archive": "🗄️",
  "ArrowLeft": "⬅️",
  "ArrowRight": "➡️",
  "Ban": "🚫",
  "Battery": "🔋",
  "BatteryCharging": "⚡",
  "Bell": "🔔",
  "Bike": "🚲",
  "Bot": "🤖",
  "Brain": "🧠",
  "BrickWall": "🧱",
  "Briefcase": "💼",
  "Building2": "🏢",
  "Bus": "🚌",
  "Calendar": "📅",
  "Camera": "📷",
  "CarFront": "🚗",
  "Check": "✅",
  "CheckCircle": "✅",
  "ChevronDown": "⬇️",
  "ChevronLeft": "◀️",
  "ChevronRight": "▶️",
  "ClipboardList": "📋",
  "Clock": "🕒",
  "CloudRain": "🌧️",
  "CloudSun": "🌤️",
  "Code": "💻",
  "Cone": "🚧",
  "Construction": "🚧",
  "Container": "📦",
  "Cpu": "🧩",
  "Crosshair": "🎯",
  "Database": "🗄️",
  "Download": "⬇️",
  "Droplet": "💧",
  "Edit": "✏️",
  "Eye": "👁️",
  "EyeOff": "🙈",
  "Factory": "🏭",
  "Fence": "🚧",
  "FileSpreadsheet": "📊",
  "FileText": "📄",
  "Filter": "🔍",
  "FireExtinguisher": "🧯",
  "Flame": "🔥",
  "Flower": "🌸",
  "Footprints": "👣",
  "Gauge": "🎛️",
  "Hammer": "🔨",
  "HardHat": "⛑️",
  "HeartPulse": "❤️",
  "History": "🕘",
  "Home": "🏠",
  "Image": "🖼️",
  "Info": "ℹ️",
  "Key": "🔑",
  "Landmark": "🏛️",
  "LayoutGrid": "🗂️",
  "Leaf": "🍃",
  "Lightbulb": "💡",
  "Link": "🔗",
  "List": "📋",
  "ListChecks": "✅",
  "ListTodo": "📝",
  "Loader2": "⏳",
  "Lock": "🔒",
  "LogOut": "🚪",
  "Mail": "✉️",
  "Map": "🗺️",
  "MapPin": "📍",
  "Maximize2": "↔️",
  "Megaphone": "📣",
  "MessageSquare": "💬",
  "Minimize2": "↘️",
  "Minus": "➖",
  "Monitor": "🖥️",
  "MonitorPlay": "📺",
  "Moon": "🌙",
  "Mountain": "⛰️",
  "Navigation": "🧭",
  "Octagon": "🛑",
  "PaintBucket": "🪣",
  "Palette": "🎨",
  "Paperclip": "📎",
  "PauseCircle": "⏸️",
  "PenTool": "🖊️",
  "Phone": "📞",
  "Plane": "✈️",
  "Play": "▶️",
  "PlayCircle": "▶️",
  "Plus": "➕",
  "Power": "🔌",
  "Printer": "🖨️",
  "Radio": "📻",
  "RefreshCw": "🔄",
  "Ruler": "📏",
  "Satellite": "🛰️",
  "Save": "💾",
  "Scissors": "✂️",
  "Search": "🔍",
  "Send": "📨",
  "Server": "🖧",
  "Settings": "⚙️",
  "Shield": "🛡️",
  "ShieldAlert": "🚨",
  "ShieldCheck": "🛡️",
  "Ship": "🚢",
  "Shovel": "🪏",
  "Signal": "📶",
  "Signpost": "🪧",
  "Siren": "🚨",
  "Sliders": "🎚️",
  "Snowflake": "❄️",
  "Sparkles": "✨",
  "Sprout": "🌱",
  "Stethoscope": "🩺",
  "Sun": "☀️",
  "Tag": "🏷️",
  "Target": "🎯",
  "Terminal": "💻",
  "Train": "🚆",
  "Trash2": "🗑️",
  "TreeDeciduous": "🌳",
  "Trees": "🌲",
  "Triangle": "🔺",
  "Truck": "🚚",
  "Upload": "⬆️",
  "UploadCloud": "☁️",
  "User": "👤",
  "UserPlus": "👥",
  "Users": "👥",
  "UtilityPole": "🗼",
  "Warehouse": "🏬",
  "Waves": "🌊",
  "Wifi": "📶",
  "WifiOff": "📵",
  "Wind": "🌬️",
  "Wrench": "🔧",
  "X": "❌",
  "XCircle": "❌",
  "Zap": "⚡"
};
const make = (name: string) => createEmojiIcon(EMOJI_BY_ICON[name] ?? '🔹');

export const Activity = make('Activity');
export const AlertCircle = make('AlertCircle');
export const AlertTriangle = make('AlertTriangle');
export const Anchor = make('Anchor');
export const Archive = make('Archive');
export const ArrowLeft = make('ArrowLeft');
export const ArrowRight = make('ArrowRight');
export const Ban = make('Ban');
export const Battery = make('Battery');
export const BatteryCharging = make('BatteryCharging');
export const Bell = make('Bell');
export const Bike = make('Bike');
export const Bot = make('Bot');
export const Brain = make('Brain');
export const BrickWall = make('BrickWall');
export const Briefcase = make('Briefcase');
export const Building2 = make('Building2');
export const Bus = make('Bus');
export const Calendar = make('Calendar');
export const Camera = make('Camera');
export const CarFront = make('CarFront');
export const Check = make('Check');
export const CheckCircle = make('CheckCircle');
export const ChevronDown = make('ChevronDown');
export const ChevronLeft = make('ChevronLeft');
export const ChevronRight = make('ChevronRight');
export const ClipboardList = make('ClipboardList');
export const Clock = make('Clock');
export const CloudRain = make('CloudRain');
export const CloudSun = make('CloudSun');
export const Code = make('Code');
export const Cone = make('Cone');
export const Construction = make('Construction');
export const Container = make('Container');
export const Cpu = make('Cpu');
export const Crosshair = make('Crosshair');
export const Database = make('Database');
export const Download = make('Download');
export const Droplet = make('Droplet');
export const Edit = make('Edit');
export const Eye = make('Eye');
export const EyeOff = make('EyeOff');
export const Factory = make('Factory');
export const Fence = make('Fence');
export const FileSpreadsheet = make('FileSpreadsheet');
export const FileText = make('FileText');
export const Filter = make('Filter');
export const FireExtinguisher = make('FireExtinguisher');
export const Flame = make('Flame');
export const Flower = make('Flower');
export const Footprints = make('Footprints');
export const Gauge = make('Gauge');
export const Hammer = make('Hammer');
export const HardHat = make('HardHat');
export const HeartPulse = make('HeartPulse');
export const History = make('History');
export const Home = make('Home');
export const Image = make('Image');
export const Info = make('Info');
export const Key = make('Key');
export const Landmark = make('Landmark');
export const LayoutGrid = make('LayoutGrid');
export const Leaf = make('Leaf');
export const Lightbulb = make('Lightbulb');
export const Link = make('Link');
export const List = make('List');
export const ListChecks = make('ListChecks');
export const ListTodo = make('ListTodo');
export const Loader2 = make('Loader2');
export const Lock = make('Lock');
export const LogOut = make('LogOut');
export const Mail = make('Mail');
export const Map = make('Map');
export const MapPin = make('MapPin');
export const Maximize2 = make('Maximize2');
export const Megaphone = make('Megaphone');
export const MessageSquare = make('MessageSquare');
export const Minimize2 = make('Minimize2');
export const Minus = make('Minus');
export const Monitor = make('Monitor');
export const MonitorPlay = make('MonitorPlay');
export const Moon = make('Moon');
export const Mountain = make('Mountain');
export const Navigation = make('Navigation');
export const Octagon = make('Octagon');
export const PaintBucket = make('PaintBucket');
export const Palette = make('Palette');
export const Paperclip = make('Paperclip');
export const PauseCircle = make('PauseCircle');
export const PenTool = make('PenTool');
export const Phone = make('Phone');
export const Plane = make('Plane');
export const Play = make('Play');
export const PlayCircle = make('PlayCircle');
export const Plus = make('Plus');
export const Power = make('Power');
export const Printer = make('Printer');
export const Radio = make('Radio');
export const RefreshCw = make('RefreshCw');
export const Ruler = make('Ruler');
export const Satellite = make('Satellite');
export const Save = make('Save');
export const Scissors = make('Scissors');
export const Search = make('Search');
export const Send = make('Send');
export const Server = make('Server');
export const Settings = make('Settings');
export const Shield = make('Shield');
export const ShieldAlert = make('ShieldAlert');
export const ShieldCheck = make('ShieldCheck');
export const Ship = make('Ship');
export const Shovel = make('Shovel');
export const Signal = make('Signal');
export const Signpost = make('Signpost');
export const Siren = make('Siren');
export const Sliders = make('Sliders');
export const Snowflake = make('Snowflake');
export const Sparkles = make('Sparkles');
export const Sprout = make('Sprout');
export const Stethoscope = make('Stethoscope');
export const Sun = make('Sun');
export const Tag = make('Tag');
export const Target = make('Target');
export const Terminal = make('Terminal');
export const Train = make('Train');
export const Trash2 = make('Trash2');
export const TreeDeciduous = make('TreeDeciduous');
export const Trees = make('Trees');
export const Triangle = make('Triangle');
export const Truck = make('Truck');
export const Upload = make('Upload');
export const UploadCloud = make('UploadCloud');
export const User = make('User');
export const UserPlus = make('UserPlus');
export const Users = make('Users');
export const UtilityPole = make('UtilityPole');
export const Warehouse = make('Warehouse');
export const Waves = make('Waves');
export const Wifi = make('Wifi');
export const WifiOff = make('WifiOff');
export const Wind = make('Wind');
export const Wrench = make('Wrench');
export const X = make('X');
export const XCircle = make('XCircle');
export const Zap = make('Zap');
