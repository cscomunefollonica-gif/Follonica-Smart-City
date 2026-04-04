
import React, { useState, useRef } from 'react';
import { X, Camera, CheckCircle, FileText, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { Task } from '../../types';

interface CompleteTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task;
  onConfirm: (notes: string, photos: string[]) => void;
}

const CompleteTaskModal: React.FC<CompleteTaskModalProps> = ({ isOpen, onClose, task, onConfirm }) => {
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<string[]>(task.photos || []);
  const [tempPhotoUrl, setTempPhotoUrl] = useState('');
  
  // Reference for the hidden file input
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // --- IMAGE COMPRESSION HELPER ---
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 1024;
          let width = img.width;
          let height = img.height;

          // Resize logic
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Compress to JPEG with 0.7 quality
          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          resolve(dataUrl);
        };
        img.onerror = (error) => reject(error);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
       try {
          const compressedDataUrl = await compressImage(file);
          setPhotos(prev => [...prev, compressedDataUrl]);
       } catch (e) {
          alert("Errore durante l'elaborazione della foto.");
          console.error(e);
       }
    }
    // Reset input value to allow selecting the same file again if needed
    event.target.value = '';
  };

  const handleAddUrlPhoto = () => {
     if (tempPhotoUrl.trim()) {
        setPhotos([...photos, tempPhotoUrl]);
        setTempPhotoUrl('');
     }
  };

  const removePhoto = (index: number) => {
     setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
     onConfirm(note, photos);
  };

  return (
    <div className="fixed inset-0 z-[3000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in zoom-in-95">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-emerald-600 p-6 flex justify-between items-center text-white">
           <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-xl">
                 <CheckCircle size={28} />
              </div>
              <div>
                 <h2 className="text-xl font-black uppercase tracking-tight">Chiudi Intervento</h2>
                 <p className="text-xs font-medium opacity-90 text-emerald-100 line-clamp-1">{task.title}</p>
              </div>
           </div>
           <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition-colors">
              <X size={24} />
           </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-6">
           
           {/* Section 1: Report */}
           <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-2">
                 <FileText size={14}/> Relazione Finale
              </label>
              <textarea 
                 className="w-full h-32 p-4 bg-slate-50 border-2 border-slate-200 rounded-xl outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 transition-all text-sm font-medium text-slate-700 resize-none"
                 placeholder="Descrivi l'intervento effettuato, materiali usati e stato finale..."
                 value={note}
                 onChange={(e) => setNote(e.target.value)}
                 autoFocus
              />
           </div>

           {/* Section 2: Photos */}
           <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2 flex items-center gap-2">
                 <ImageIcon size={14}/> Documentazione Fotografica
              </label>
              
              {/* Hidden File Input */}
              <input 
                 type="file" 
                 ref={fileInputRef} 
                 onChange={handleFileChange} 
                 accept="image/*" 
                 className="hidden" 
                 capture="environment" // Hints mobile browsers to use the rear camera
              />

              {/* Photo Grid */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                 {photos.map((photo, idx) => (
                    <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border-2 border-slate-100 shadow-sm bg-slate-50">
                       <img src={photo} alt="proof" className="w-full h-full object-cover" />
                       <button 
                          onClick={() => removePhoto(idx)}
                          className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                       >
                          <Trash2 size={12} />
                       </button>
                    </div>
                 ))}
                 
                 {/* Camera / Upload Button */}
                 <button 
                    onClick={handleCameraClick}
                    className="aspect-square rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-emerald-600 hover:border-emerald-400 hover:bg-emerald-50 transition-all group"
                 >
                    <Camera size={24} className="group-hover:scale-110 transition-transform mb-1"/>
                    <span className="text-[9px] font-bold uppercase text-center leading-tight">Scatta o<br/>Carica</span>
                 </button>
              </div>

              {/* URL Input fallback */}
              <div className="flex gap-2">
                 <input 
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    placeholder="Oppure incolla URL foto..."
                    value={tempPhotoUrl}
                    onChange={(e) => setTempPhotoUrl(e.target.value)}
                 />
                 <button onClick={handleAddUrlPhoto} className="px-3 bg-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-300 transition-colors">
                    <Upload size={14}/>
                 </button>
              </div>
           </div>

        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 bg-slate-50 flex gap-3">
           <button onClick={onClose} className="flex-1 py-3 text-slate-500 font-bold text-sm hover:bg-slate-100 rounded-xl transition-colors">
              Annulla
           </button>
           <button 
              onClick={handleSubmit} 
              disabled={!note.trim()}
              className="flex-[2] bg-emerald-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-emerald-700 shadow-lg shadow-emerald-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
           >
              <CheckCircle size={18} /> Conferma e Archivia
           </button>
        </div>

      </div>
    </div>
  );
};

export default CompleteTaskModal;
