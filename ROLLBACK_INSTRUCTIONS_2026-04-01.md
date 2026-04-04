# 🔄 ISTRUZIONI ROLLBACK E RECOVERY

Se l'implementazione ha problemi, ecco come tornare al **checkpoint pre-implementazione**.

---

## Step-by-Step Rollback

### **Opzione 1: Rollback Completo (Git)**

Se stai usando git:

```bash
# Vedi i file modificati
git status

# Vedi i cambiamenti
git diff src/hooks/useSupabaseData.ts
git diff src/context/AppContext.tsx
git diff src/components/MainRouter.tsx

# ROLLBACK TUTTO
git checkout HEAD -- src/hooks/useSupabaseData.ts
git checkout HEAD -- src/context/AppContext.tsx
git checkout HEAD -- src/components/MainRouter.tsx

# ELIMINA i nuovi file
rm src/services/emergencyCommsService.ts
rm src/components/EmergencyChatInterface.tsx
```

### **Opzione 2: Rollback Manuale**

Se non usi git, segui questi step:

#### 1️⃣ **Ripristina src/hooks/useSupabaseData.ts**
```
RIMUOVI:
- import * as emergencyComms from '../services/emergencyCommsService';
- const [emergencyMessages, setEmergencyMessages] = useState<Message[]>([]);
- Il caricamento di emergencyMessages in fetchData
- tutta la subscription emergencyChannel
- il cleanup del emergencyChannel
- handleSendEmergencyMessage() function
- emergencyMessages nel return

MANTIENI:
- messages, tasks, roadBlocks, users state
- sendMessage function
- tutti gli altri handler
```

#### 2️⃣ **Ripristina src/context/AppContext.tsx**
```
RIMUOVI:
- // Monitor emergency messages separately (il useEffect intero)

MANTIENI:
- useEffect per messaggi ordinari
- tutto il resto invariato
```

#### 3️⃣ **Ripristina src/components/MainRouter.tsx**
```
RIMUOVI:
- import EmergencyChatInterface from './EmergencyChatInterface';

NEL CASO 'chat':
- Torna alla versione vecchia con filteredMessages logic
- Rimuovi il check isEmergencyMode per renderizzazione diversa

MANTIENI:
- Tutti gli altri case
- import ChatInterface
- tutto il resto
```

#### 4️⃣ **Elimina file nuovi**
```bash
# Cancella questi due file:
- src/services/emergencyCommsService.ts
- src/components/EmergencyChatInterface.tsx
```

---

## ✅ Verifiche Post-Rollback

Dopo il rollback, l'app dovrebbe:

1. ✓ Compilare senza errori (npm run build)
2. ✓ Chat ordinaria funzionare normalmente
3. ✓ Messaggi ordinari caricati senza lag
4. ✓ isEmergencyMode ancora attivo (solo UI, no chat)
5. ✓ WarRoomView visible in emergenza
6. ✓ No console errors

Testa con:
```bash
npm run dev
# Vai in http://localhost:5173
# Test chat ordinaria
# Attiva emergency mode - dashboard deve cambiare
# Chat non dovrebbe cambiare aspetto (vecchio comportamento)
```

---

## 📝 File Checkpoint (Pre-Implementazione)

Questi file documentano lo stato PRIMA dell'implementazione:

1. **CHECKPOINT_2026-04-01_COMMUNICATIONS.md**
   - Struttura sistema ordinario
   - Problema identificato
   - Piano implementazione

2. **IMPLEMENTATION_EMERGENCY_COMMS_2026-04-01.md**
   - Quello che è stato implementato
   - File creati/modificati
   - Architettura separata

---

## 🐛 Debug Problemi Comuni

### **Problema: Chat non mostra messaggi emergenza**
```
Causa probabile:
- emergencyMessages non popola
- Subscription non si attiva

Debug:
1. Console → Network
2. Verifica query Supabase per channel='EMERGENCY'
3. Check localStorage 'follonica_emergency_messages'
4. Verifica that data.emergencyMessages è nel context

Fix:
- Verifica import di emergencyCommsService in useSupabaseData
- Verifica fetchEmergencyMessages() viene chiamato in fetchData
- Verifica subscription setup
```

### **Problema: Messaggi ordinari scompaiono in emergenza**
```
Causa:
- MainRouter renderizza EmergencyChatInterface quando shouldn't

Debug:
- Verifica isEmergencyMode value
- Check che messages ordinari sono ancora in data.messages
- Verifica localStorage 'follonica_messages'

Fix:
- Assicurati che filteredMessages in caso ordinario non vuoto
- Verifica fallback a ChatInterface quando isEmergencyMode=false
```

### **Problema: Leak memoria/subscription non cleanup**
```
Verifica cleanup:
- emergencyChannel.unsubscribe() nel return del useEffect
- Che unsubscribe sia async-safe con .catch()
- Che clearInterval(intervalId) esiste

Fix:
- Assicurati cleanup code sia completo
- Testa navigazione fra tab multiple volte
- Check DevTools → Sources → requestIdleCallback/timers
```

---

## 🆘 Se Tutto Fallisce

### **Nuclear Option: Cancella localStorage**
```javascript
// In browser console
localStorage.clear();
// Oppure selettivamente:
localStorage.removeItem('follonica_messages');
localStorage.removeItem('follonica_emergency_messages');
localStorage.removeItem('follonica_tasks');
// Poi refresh page
```

### **Force Rebuild**
```bash
# Cancella node_modules e cache build
rm -rf node_modules
rm -rf .vite
npm install
npm run build
npm run dev
```

---

## 📞 Support Info

Se hai bisogno di support:

1. **Verifica console errors** (F12 → Console tab)
2. **Check Network tab** per failed requests
3. **Verifica localStorage** (F12 → Application → Storage)
4. **Git diff** per vedere cosa è cambiato
5. **Esegui Rollback** to last known state

---

## 🎯 Next Steps se Implementazione OK

Se l'implementazione funziona bene:

1. ✅ Test comunicazioni emergenza
2. ✅ Verifica no overlap con ordinari
3. ✅ Test task assignments in emergenza
4. ✅ Verifica UI distintività
5. ✅ Load test: molti messaggi
6. ✅ Commit a git!

```bash
git add .
git commit -m "feat: separate emergency communications system"
git push
```

---

**Sei protetto da rollback sicuro.** Good luck! 🚀
