
import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { parseTaskFromDescription, hasGeminiApiKey } from '../../services/geminiService';
import { Task } from '../../types';

interface AIAssistantProps {
  onAnalysisComplete: (data: Partial<Task>) => void;
  interventionTypes: any[];
  variant?: 'desktop' | 'mobile';
}

const AIAssistant: React.FC<AIAssistantProps> = ({ onAnalysisComplete, interventionTypes, variant = 'desktop' }) => {
  const [aiInputText, setAiInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleAiAnalysis = async () => {
     if (!aiInputText.trim()) return;
     if (!hasGeminiApiKey()) {
        setErrorMessage('Chiave API AI mancante. Vai in Impostazioni > Profilo e inseriscila.');
        return;
     }
     setIsAnalyzing(true);
     setErrorMessage('');
     try {
        const result = await parseTaskFromDescription(aiInputText);
        if (!result || Object.keys(result).length === 0) {
           setErrorMessage('Analisi incompleta. Riprova con una descrizione più specifica.');
           return;
        }
        // Enrich result with type ID matching if possible
        if (result.title) {
           const match = interventionTypes?.find((t: any) => result.title?.toLowerCase().includes(t.name.toLowerCase()));
           if (match) (result as any).typeId = match.id;
        }
        onAnalysisComplete(result);
     } catch (e) {
        console.error("AI Error", e);
        setErrorMessage('Errore durante l’analisi AI. Controlla la chiave e riprova.');
     } finally {
        setIsAnalyzing(false);
     }
  };

  const isDesktop = variant === 'desktop';

  return (
    <div className={isDesktop ? "hidden xl:flex w-[300px] bg-white border-r border-slate-200 flex-col p-6 shrink-0 shadow-[4px_0_20px_rgba(0,0,0,0.02)] z-10" : "w-full bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"}>
        <div className={`flex items-center gap-2 font-bold ${isDesktop ? 'text-indigo-600 text-sm mb-4' : 'text-indigo-700 text-xs mb-3'}`}>
            <Sparkles size={isDesktop ? 18 : 16} fill="currentColor" className="animate-pulse" /> AI Assistant
        </div>
        <div className={`bg-indigo-50/50 rounded-2xl border border-indigo-100 flex flex-col shadow-inner ${isDesktop ? 'p-5 flex-1' : 'p-4'}`}>
            <textarea 
                className={`w-full bg-white border border-indigo-100 rounded-xl p-4 text-sm resize-none focus:ring-2 focus:ring-indigo-200 outline-none mb-3 text-slate-700 shadow-sm placeholder:text-slate-400 ${isDesktop ? 'flex-1' : 'h-28'}`}
                placeholder="Descrivi l'intervento..."
                value={aiInputText}
                onChange={(e) => setAiInputText(e.target.value)}
            />
            {errorMessage && (
              <div className="mb-3 text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errorMessage}
              </div>
            )}
            <button onClick={handleAiAnalysis} disabled={isAnalyzing || !aiInputText.trim()} className={`w-full ${isDesktop ? 'py-4 text-sm' : 'py-3 text-xs'} bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-200`}>
                {isAnalyzing ? '...' : 'Analizza'}
            </button>
        </div>
    </div>
  );
};

export default AIAssistant;
