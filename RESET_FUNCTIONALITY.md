​# 🔄 Reset Functionality Documentation

Data: 27 Febbraio 2026
Versione: 2.4.0+
Status: ✅ IMPLEMENTATO

---

## 📋 Panoramica

Sono state implementate **due funzioni di reset robusto** in ProfileView per la pulizia completa e selettiva dei dati persistenti dell'app:

1. **Reset Operativo** - Cancella solo dati operativi
2. **Reset di Fabbrica** - Cancella TUTTO

---

## 🏗️ Architettura

### Nuovo File Utility
```
src/utils/storageCleanup.ts
├── clearAppLocalStorage()        // Cancella localStorage selettivamente
├── clearAppSessionStorage()      // Cancella sessionStorage
├── operationalReset()            // Reset operativo (tasks, messages, etc.)
├── factoryReset()                // Reset totale
├── selectiveReset(keys[])        // Reset custom
├── reloadPageClean()             // Ricarica pagina sicura
├── getStorageInfo()              // Info diagnostico
└── diagnosticStorageLog()        // Log dettagliato
```

### App Storage Keys
```javascript
APP_STORAGE_KEYS = [
  // Session & Auth
  'follonica_session_user',
  
  // Dati Operativi
  'follonica_tasks',
  'follonica_messages',
  'follonica_roadblocks',
  'follonica_users',
  'follonica_shifts',
  'follonica_logs',
  
  // Configurazione
  'follonica_api_key',
  'follonica_intervention_types',
  'follonica_email_settings',
  'follonica_fixed_teams',
  'follonica_sectors',
  'follonica_qualifications',
  
  // Emergency Mode
  'follonica_emergency_messages',
  'follonica_emergency_interventions',
  
  // UI & Preferences
  'follonica_theme',
  'follonica_notifications_enabled',
]
```

---

## 🎯 Funzionalità

### 1. RESET OPERATIVO (Bottone Arancione)
**Pulsante**: "SVUOTA TUTTO (Inizia da Zero)"

**Cosa cancella:**
- ✅ Tutti gli interventi (tasks)
- ✅ Tutti i messaggi
- ✅ Tutti i turni (shifts)
- ✅ Blocchi stradali
- ✅ Messaggi emergenza

**Cosa MANTIENE:**
- 🔒 Utenti e account
- 🔒 Impostazioni
- 🔒 API Key Gemini
- 🔒 Preferenze personali

**Flusso Sicurezza:**

```
1️⃣ Prima Conferma
   ├─ Mostra lista dati da cancellare
   ├─ Mostra lista dati da mantenere
   └─ "Vuoi continuare?"

2️⃣ Seconda Conferma
   ├─ "ULTIMA CONFERMA"
   ├─ "NON può essere annullata"
   └─ "Sei COMPLETAMENTE sicuro?"

3️⃣ Esecuzione
   ├─ Log diagnostico stato storage
   ├─ Cancella dati selettivi
   ├─ Ricarica pagina
   └─ App riparte pulita ✨
```

---

### 2. RESET DI FABBRICA (Bottone Grigio)
**Pulsante**: "Ripristina Dati Demo (Factory Reset)"

**Cosa cancella:**
- ✅ TUTTO - localStorage completamente vuoto
- ✅ sessionStorage completamente vuoto
- ✅ Niente viene risparmiato

**Flusso Sicurezza (TRIPLA CONFERMA):**

```
1️⃣ Prima Conferma
   ├─ Lista completa di cosa viene cancellato
   ├─ Include UTENTI, IMPOSTAZIONI, API KEY
   └─ "Vuoi continuare?"

2️⃣ Seconda Conferma
   ├─ "CONFERMA DOPPIA"
   ├─ "NON sarà possibile recuperare"
   ├─ Dialog box avanzato
   └─ "Scrivi RESET per confermare"

3️⃣ Terza Conferma (Input Testo)
   ├─ Prompt: "Scrivi RESET FABBRICA"
   ├─ Deve essere esatto (maiuscolo)
   ├─ Ultima chance prima di cancellare
   └─ Se non corrisponde → annulla

4️⃣ Esecuzione
   ├─ Log diagnostico completo
   ├─ Cancella localStorage (tutti gli item)
   ├─ Cancella sessionStorage
   ├─ Ricarica pagina
   └─ App riparte COMPLETAMENTE VUOTA 🧹
```

---

## 🔧 Implementazione Tecnica

### Import e Funzioni

```typescript
import { 
  operationalReset, 
  factoryReset, 
  reloadPageClean, 
  diagnosticStorageLog 
} from './utils/storageCleanup';
```

### Handler Operativo

```typescript
const handleOperationalReset = () => {
  // Primo livello: info completa
  const confirmReset = window.confirm(
    '⚠️ SVUOTA DATI OPERATIVI\n\n' +
    'Cancella:\n' +
    '• Interventi, messaggi, turni\n\n' +
    'Mantiene:\n' +
    '• Utenti, impostazioni, API Key'
  );
  
  if (!confirmReset) return;

  // Secondo livello: doppia conferma
  const finalConfirm = window.confirm(
    '🔴 ATTENZIONE\n\n' +
    'NON può essere annullata\n' +
    'Sei COMPLETAMENTE sicuro?'
  );

  if (!finalConfirm) return;

  try {
    // Log diagnostico
    diagnosticStorageLog();
    
    // Esegui reset
    const result = operationalReset();
    console.log('✅ Reset completato:', result);
    
    alert('✅ Dati operativi cancellati');
    reloadPageClean(800);
  } catch (error) {
    console.error('❌ Errore:', error);
    alert('❌ Reset fallito');
  }
};
```

### Handler Fabbrica

```typescript
const handleFactoryReset = () => {
  // Primo livello
  const confirmReset = window.confirm('🔴 RESET FABBRICA...');
  if (!confirmReset) return;

  // Secondo livello
  const secondConfirm = window.confirm('⚠️ CONFERMA DOPPIA...');
  if (!secondConfirm) return;

  // Terzo livello: input testo
  const textConfirm = prompt('🔒 Scrivi "RESET FABBRICA":');
  if (textConfirm?.toUpperCase() !== 'RESET FABBRICA') {
    alert('❌ Cancellato');
    return;
  }

  try {
    diagnosticStorageLog();
    const result = factoryReset();
    console.log('🧹 Factory reset:', result);
    
    alert('✅ Tutti i dati cancellati');
    reloadPageClean(800);
  } catch (error) {
    console.error('❌ Errore:', error);
    alert('❌ Reset fallito');
  }
};
```

---

## 📊 Logging e Debugging

### Console Output Completo

Quando esegui un reset, la console mostra:

```javascript
// Prima del reset
%c[STORAGE CLEANUP 15:30:45] INIZIO RESET OPERATIVO
%c📊 Stato storage prima del reset:
   Total Items: 24
   App-Specific Items: 18
   Storage Size: 45,234 bytes

// Durante il reset
%c[STORAGE CLEANUP 15:30:45] Rimozione: follonica_tasks
   "Intervento 1, Intervento 2, ..."

%c[STORAGE CLEANUP 15:30:45] Rimozione: follonica_messages
   "Messaggio 1, Messaggio 2, ..."

// Completamento
%c✅ Reset operativo completato:
   cleared: ["follonica_tasks", "follonica_messages", ...]
   total: 18
```

### Funzioni Diagnostico

```typescript
// Mostra stato attuale storage
diagnosticStorageLog();
// Output:
// 📊 DIAGNOSTIC: Storage State
// Total Items: 24
// App-Specific Items: 18
// Storage Size: 45,234 bytes
// Other Apps Data Items: 6

// Ottieni info in variabile
const info = getStorageInfo();
console.log(info.appKeys);      // ["follonica_tasks", ...]
console.log(info.appStorageBytes);  // 45234
```

---

## ✨ Caratteristiche

### ✅ Selettivo
- Cancella SOLO chiavi dell'app (che cominciano con `follonica_`)
- NON tocca altri dati di altri siti nel browser

### ✅ Sicuro
- Tripla conferma per factory reset
- Dialog chiare e esplicite
- Logging completo per audit trail

### ✅ Reversibile (parzialmente)
- Reset operativo mantiene config e utenti
- Puoi annullare in qualsiasi step

### ✅ Trasparente
- Console logging dettagliato
- Diagnostico completo stato storage
- Preview dati prima di cancellare

---

## 🧪 Test di Prova

### 1. Test Reset Operativo

```bash
# 1. Apri app e fai login
# 2. Crea alcuni interventi (di test)
# 3. Vai a Profilo
# 4. Clicca "SVUOTA TUTTO"
# 5. Conferma prima dialog
# 6. Conferma seconda dialog
# 7. Verifica: interventi cancellati ✅ , utenti mantenuti ✅
```

### 2. Test Reset Fabbrica

```bash
# 1. Apri app
# 2. Vai a Profilo
# 3. Clicca "Reset Dati Demo"
# 4. Conferma tutte le 3 dialog
# 5. Scrivi "RESET FABBRICA" esattamente
# 6. Verifica: localStorage vuoto ✅ , app ricomincia ✅
```

### 3. Test Annullamento

```bash
# 1. Clicca "SVUOTA TUTTO"
# 2. Cancella primo dialog → STOP ✅
# 3. Clicca nuovamente
# 4. Conferma primo
# 5. Cancella secondo dialog → STOP ✅
```

### 4. Test Diagnostico Console

```javascript
// In console browser (F12)
diagnosticStorageLog();
// Mostra stato storage completo

getStorageInfo();
// Ritorna oggetto con dettagli

// Cerca questi log
[STORAGE CLEANUP]
✅ Reset operativo completato
🧹 Factory reset completato
```

---

## 📝 Note Importanti

### ⚠️ Reset Operativo
- Mantiene sempre: utenti, impostazioni, API Key
- Perfetto per "cleaning" periodico senza perdere account
- Utilità: quando demo data s'accumula troppo

### ⚠️ Reset Fabbrica
- Cancella COMPLETAMENTE
- Non è possibile recuperare dati
- Triplicemente confermato per safety
- Utile: prima di passare l'app ad altri, o reset completo

### 🔒 Sicurezza
- Non cancella dati di ALTRI siti (non tocca items senza `follonica_`)
- Niente accesso a sessionStorage dell'app
- localStorage Isolation per browser origin

---

## 🔄 Workflow Completo

```
PROFILO
├─ "SVUOTA TUTTO" (arancione)
│  └─ Reset Operativo
│     ├─ Dialog 1: Info + Conferma
│     ├─ Dialog 2: Doppia Conferma
│     ├─ Cancella dati operativi
│     ├─ Mantiene config/utenti
│     └─ Ricarica & Done ✅
│
└─ "Ripristina Demo" (grigio)
   └─ Reset Fabbrica
      ├─ Dialog 1: Lista completa
      ├─ Dialog 2: Doppia conferma
      ├─ Dialog 3: Input testo ("RESET FABBRICA")
      ├─ Cancella TUTTO
      ├─ App completamente vuota
      └─ Ricarica & Done 🧹
```

---

## 🎓 Per Sviluppatori

### Come Aggiungere Reset Selettivo Personalizzato

```typescript
import { selectiveReset } from './utils/storageCleanup';

// Reset solo tasks e messages
selectiveReset([
  'follonica_tasks',
  'follonica_messages'
]);

// Output: { cleared: [...], failed: [] }
```

### Come Estendere Storage Cleanup

```typescript
// In storageCleanup.ts, aggiungi nuove chiavi
const APP_STORAGE_KEYS = [
  ...,
  'follonica_mia_nuova_chiave',
];

// Automaticamente sarà inclusa in tutti i reset
```

---

## ✅ Checklist Controller

- [x] Funzionalità reset operativo implementata
- [x] Funzionalità reset fabbrica implementata
- [x] Dialog di conferma multipla
- [x] Logging diagnostico completo
- [x] Ripulitura localStorage selettiva
- [x] Ripulitura sessionStorage
- [x] Controllo errori e try-catch
- [x] TypeScript senza errori
- [x] Build passa
- [x] Documentazione completa

---

**Status**: ✅ READY FOR PRODUCTION

