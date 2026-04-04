import React, { useState } from 'react';
import { UploadCloud, FileText, Trash2, Save, MapPin } from 'lucide-react';

const INITIAL_STREETS = [
  { id: '1', name: 'Via Bicocchi' },
  { id: '2', name: 'Via Roma' },
  { id: '3', name: 'Viale Italia' },
];

const RoadsTab: React.FC = () => {
  const [streets, setStreets] = useState(INITIAL_STREETS);
  const [importText, setImportText] = useState('');

  const handleImport = () => {
    if (!importText.trim()) return;

    // Split by new line, clean whitespace, and filter empty lines
    const newEntries = importText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map(name => ({
        id: Math.random().toString(36).substr(2, 9),
        name: name
      }));

    setStreets([...streets, ...newEntries]);
    setImportText('');
  };

  const handleDelete = (id: string) => {
    setStreets(streets.filter(s => s.id !== id));
  };

  return (
    <div className="p-8 h-full overflow-y-auto">
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
          
          {/* LEFT COLUMN: IMPORT */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col h-full min-h-[500px]">
              <div className="flex items-center gap-3 mb-6">
                 <UploadCloud className="text-blue-600" size={24} />
                 <h3 className="text-lg font-bold text-slate-800">Importazione Massiva Vie</h3>
              </div>

              <div className="flex-1 relative mb-6">
                 <textarea 
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Incolla elenco vie..."
                    className="w-full h-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all resize-none font-mono text-sm text-slate-700 placeholder:text-slate-400"
                 />
                 <div className="absolute top-4 left-4 w-[1px] h-4 bg-blue-500 animate-pulse pointer-events-none opacity-0"></div>
              </div>

              <div>
                 <button 
                    onClick={handleImport}
                    disabled={!importText.trim()}
                    className="bg-blue-400 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-8 py-3 rounded-xl font-bold text-sm shadow-lg shadow-blue-200 transition-all active:scale-95 flex items-center gap-2"
                 >
                    Salva
                 </button>
              </div>
          </div>

          {/* RIGHT COLUMN: LIST */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col h-full min-h-[500px]">
              <div className="flex items-center justify-between mb-6">
                 <div className="flex items-center gap-3">
                    <FileText className="text-indigo-600" size={24} />
                    <h3 className="text-lg font-bold text-slate-800">Elenco Attivo</h3>
                 </div>
                 <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold">
                    {streets.length}
                 </span>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                 {streets.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2 opacity-60">
                       <MapPin size={40} />
                       <p className="text-sm font-medium">Nessuna via presente</p>
                    </div>
                 ) : (
                    streets.map((street) => (
                       <div key={street.id} className="group flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all">
                          <span className="font-medium text-slate-700 text-sm">{street.name}</span>
                          <button 
                             onClick={() => handleDelete(street.id)}
                             className="text-slate-300 hover:text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                          >
                             <Trash2 size={18} />
                          </button>
                       </div>
                    ))
                 )}
              </div>
          </div>

       </div>
    </div>
  );
};

export default RoadsTab;