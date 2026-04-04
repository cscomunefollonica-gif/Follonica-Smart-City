
import { GoogleGenAI } from "@google/genai";
import { Task, TaskStatus, Priority, TaskSector } from "../types";

// Get API Key: LocalStorage (User Override) OR Environment Variable (Vite)
const getApiKey = () => {
  // First priority: User-set API Key from localStorage
  const localKey = localStorage.getItem('follonica_api_key');
  if (localKey && localKey.trim() !== '') {
    return localKey;
  }
  
  // Second priority: Environment variable (with VITE_ prefix for Vite)
  const envKey = import.meta.env.VITE_API_KEY;
  if (envKey && envKey.trim() !== '') {
    return envKey;
  }
  
  return '';
};

export const hasGeminiApiKey = () => {
  const key = getApiKey();
  return !!(key && key.trim());
};

// Get Gemini Model Version dynamically from localStorage or use default
const getGeminiModel = () => {
  const storedModel = localStorage.getItem('follonica_gemini_model');
  if (storedModel && storedModel.trim() !== '') {
    return storedModel;
  }
  // Fallback to stable version (use gemini-exp-1114 which is latest stable)
  return 'gemini-exp-1114';
};

// List of available Gemini models (updated regularly - use only verified working models)
// Format: "gemini-exp-XXYY" or "models/gemini-exp-XXYY"
export const AVAILABLE_GEMINI_MODELS = [
  { id: 'gemini-exp-1114', label: 'Gemini Exp 1114 (Latest)', stable: true },
  { id: 'gemini-exp-1121', label: 'Gemini Exp 1121', stable: true },
  { id: 'gemini-exp-1206', label: 'Gemini Exp 1206', stable: false },
];

// Set Gemini Model Version
export const setGeminiModel = (modelId: string) => {
  const validModel = AVAILABLE_GEMINI_MODELS.find(m => m.id === modelId);
  if (validModel) {
    localStorage.setItem('follonica_gemini_model', modelId);
    return true;
  }
  return false;
};

// Re-initialize client if key changes (handled by reloading app usually, but function call ensures latest)
const getClient = () => new GoogleGenAI({ apiKey: getApiKey() });

const readResponseText = async (response: any): Promise<string> => {
  if (!response) return '';
  const textField = response.text;
  if (typeof textField === 'function') {
    const result = textField.call(response);
    return typeof result?.then === 'function' ? await result : result;
  }
  if (typeof textField === 'string') return textField;
  const parts = response.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts.map((p: any) => p?.text).filter(Boolean).join('\n');
  }
  return '';
};

export const generateEmergencyReport = async (tasks: Task[]): Promise<string> => {
  try {
    const activeEmergencies = tasks.filter(t => t.isEmergency && t.status !== TaskStatus.COMPLETED);
    
    if (activeEmergencies.length === 0) {
      return "Nessuna emergenza attiva al momento. Il sistema è stabile.";
    }

    const prompt = `
      Sei un assistente intelligente per la Protezione Civile di Follonica.
      Analizza i seguenti interventi di emergenza attivi e genera un breve report operativo per il coordinatore.
      Dai priorità alle situazioni critiche e suggerisci un ordine di intervento.
      
      Dati Interventi:
      ${JSON.stringify(activeEmergencies.map(t => ({
        titolo: t.title,
        luogo: t.location.label,
        priorità: t.priority,
        descrizione: t.description
      })))}
      
      Usa un tono professionale, conciso e diretto (Italiano).
    `;

    const ai = getClient();
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: prompt,
    });

    const text = await readResponseText(response);
    return text || "Impossibile generare il report al momento.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Errore nella connessione con l'IA. Controllare la chiave API nel Profilo.";
  }
};

export const suggestTaskAssignment = async (taskDescription: string, operators: string[]): Promise<string> => {
  try {
    const prompt = `
      Ho un nuovo lavoro di manutenzione: "${taskDescription}".
      Ho i seguenti operatori disponibili: ${operators.join(", ")}.
      Chi sarebbe meglio assegnare (inventa una specializzazione basata sul nome se necessario) e quali attrezzature dovrebbero portare?
      Rispondi in 50 parole massimo.
    `;

     const ai = getClient();
     const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: prompt,
    });
    
    const text = await readResponseText(response);
    return text || "Nessun suggerimento disponibile.";
  } catch (error) {
    return "Assistente offline.";
  }
};

export const parseTaskFromDescription = async (text: string): Promise<Partial<Task>> => {
  try {
    const buildFallback = (input: string): Partial<Task> => {
      const raw = (input || '').trim();
      const firstSentence = raw.split(/[\n.!?]/).map(s => s.trim()).find(Boolean) || raw;
      const title = firstSentence.length > 60 ? `${firstSentence.slice(0, 57)}...` : (firstSentence || 'Intervento');
      const lower = raw.toLowerCase();
      let priority: Priority = Priority.MEDIUM;
      if (/(pericolo|incendio|esplosione|crollo|ferit|sangue|vita)/i.test(lower)) {
        priority = Priority.CRITICAL;
      } else if (/(urgente|grave|immediato|allagament|bloccata|chiusura strada)/i.test(lower)) {
        priority = Priority.HIGH;
      } else if (/(segnalazione|da verificare|controllo)/i.test(lower)) {
        priority = Priority.LOW;
      }
      let sector: TaskSector | undefined;
      if (/(lampion|illuminaz|luce|semaforo)/i.test(lower)) sector = 'Illuminazione' as TaskSector;
      else if (/(acqua|idrico|fogna|perdita|tubo)/i.test(lower)) sector = 'Idrico' as TaskSector;
      else if (/(verde|albero|parco|aiuola|potatura)/i.test(lower)) sector = 'Verde Pubblico' as TaskSector;
      else if (/(strada|buche|asfalto|segnaletica|marciapied)/i.test(lower)) sector = 'Strade' as TaskSector;
      else if (/(edilizia|muro|cantiere|infiltrazione|tetto)/i.test(lower)) sector = 'Edilizia' as TaskSector;
      return { title, description: raw || 'Intervento', priority, sector };
    };

    const prompt = `
      Analizza il seguente testo di segnalazione per un comune e estrai i dati in formato JSON.
      Testo: "${text}"
      
      Campi richiesti:
      - title (stringa breve riassuntiva)
      - description (il testo originale ripulito o riassunto se molto lungo)
      - priority (enum: 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL') - Se il testo implica pericolo immediato usa HIGH o CRITICAL.
      - sector (enum: 'Strade', 'Illuminazione', 'Verde Pubblico', 'Edilizia', 'Idrico', 'Altro')
      
      Rispondi SOLAMENTE con il JSON valido, senza markdown.
    `;

    const ai = getClient();
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: prompt,
    });
    
    const rawText = await readResponseText(response);
    const cleaned = rawText?.replace(/```json|```/g, '').trim();
    const jsonCandidate = cleaned?.match(/\{[\s\S]*\}/)?.[0];
    if (!jsonCandidate) return buildFallback(text);

    const parsed = JSON.parse(jsonCandidate);
    if (!parsed || typeof parsed !== 'object') return buildFallback(text);

    const fallback = buildFallback(text);
    const normalizedPriority = typeof parsed.priority === 'string' ? parsed.priority.toUpperCase() : parsed.priority;
    const result: Partial<Task> = {
      ...parsed,
      priority: normalizedPriority || fallback.priority,
      title: parsed.title || fallback.title,
      description: parsed.description || fallback.description,
      sector: parsed.sector || fallback.sector
    };
    return result;
  } catch (error) {
    console.error("AI Parse Error", error);
    const raw = (text || '').trim();
    const title = raw.split(/[\n.!?]/).map(s => s.trim()).find(Boolean) || 'Intervento';
    return {
      title: title.length > 60 ? `${title.slice(0, 57)}...` : title,
      description: raw || 'Intervento',
      priority: Priority.MEDIUM
    };
  }
};
