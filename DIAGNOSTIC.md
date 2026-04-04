# 🔍 Diagnostic Guide - Verifica Completa Supabase

## Apri DevTools e Controlla i Logs

Premi **F12** → **Console** e cerca i seguenti messaggi:

### 1️⃣ Configurazione Caricata
```
[CONFIG] Supabase Configuration loaded:
  URL: ✅ https://bekiqkqmeroitnwjzull.supabase.co
  Key: ✅ 127 chars
  Status: ✅ CONFIGURED
```

**Se vedi ❌ MISSING:**
- ✅ Controlla che `.env` esiste nella root
- ✅ Verifica VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY

---

### 2️⃣ Connessione Database
```
[SUPABASE INIT] {
  urlPresent: true
  urlValid: true
  keyPresent: true
  keyLength: 127
  configured: true
}

✅ DATABASE COLLEGATO - REALTIME ATTIVO
```

**Se vedi ⚠️ DATABASE NON COLLEGATO:**
- ❌ `.env` file non trovato o vuoto
- ❌ VITE_SUPABASE_URL non è valido (non è https:// o non contiene supabase.co)
- ❌ VITE_SUPABASE_ANON_KEY piccolo o assente

---

### 3️⃣ Test Query (entro 2-3 secondi)
```
[SUPABASE_TEST] Testing database connection...
[SUPABASE_TEST] ✅ Database connected! Got 0 record(s)
```

**Se vedi errore 401/403:**
- ❌ VITE_SUPABASE_ANON_KEY non valida
- ✅ Solleva il file `.env` e verifica il valore

**Se vedi connection timeout:**
- ❌ Firewall blocca Supabase
- ✅ Prova da rete diversa (mobile hotspot, VPN, ecc)

---

### 4️⃣ Real-Time Connection (entro 2-5 secondi)
```
[REALTIME] ✅ Connected to Supabase realtime
```

**Se vedi ❌ Error subscribing to channel:**
- ⚠️ Supabase realtime non disponibile
- ✅ App usa fallback LocalStorage + Polling
- ✅ I dati si sincronizzano ogni 60 secondi

---

### 5️⃣ Caricamento Dati

Quando apri Dashboard o War Room:
```
[FETCH_TASKS] ✅ Loaded 5 tasks from Supabase
[FETCH_MESSAGES] ✅ Loaded 12 messages from Supabase
```

**Se vedi LocalStorage fallback:**
```
[FETCH_TASKS] LocalStorage fallback - loaded 5 tasks
```
- ⚠️ Supabase offline, app usa cache locale
- ✅ Nessun problema - dati comunque disponibili

---

### 6️⃣ Salvataggio Intervento

Nella console, quando crei/salvi un intervento:
```
[LOCAL SAVE] Task saved to localStorage: task-123
[TASK SAVED] Task successfully persisted: task-123
```

Se vedi solo il primo (LOCAL SAVE):
- ⚠️ Supabase offline
- ✅ Task salvato in localStorage, sincronizzato al reconnect

---

### 7️⃣ Invio Messaggio Chat

```
[LOCAL MESSAGE] Saved to localStorage: msg-456
[MESSAGE SENT] Message persisted: msg-456
```

Se il messaggio NON scompare:
- ✅ Sistema è funzionante
- Se scompare dopo 3 secondi → ❌ Bug (ma già corretto in v2.4.1)

---

## Checklist Diagnostica Veloce

Esegui in console ogni riga:

```javascript
// 1. Controlla configurazione
console.log('CONFIG:', window.__VITE_ENV__ || 'NOT_FOUND');

// 2. Controlla client Supabase
console.log('Supabase:', supabase ? '✅ Initialized' : '❌ NULL');

// 3. Controlla localStorage
console.log('Tasks in storage:', JSON.parse(localStorage.getItem('follonica_tasks') || '[]').length);

// 4. Controlla realtime channel
console.log('Channel:', channel ? '✅ Active' : '❌ NULL');
```

---

## Risoluzione Rapida Problemi

### Problema: "DATABASE NON COLLEGATO"
**Soluzione:**
```bash
# 1. Assicurati .env esiste:
cat .env
# Output deve contenere VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY

# 2. Se manca, copia da config.example.ts
# 3. Riavvia dev server:
npm run dev
```

### Problema: "Query error" o "No column exists"
**Soluzione:**
- ✅ Le tabelle Supabase corrispondono allo schema? (vedi SUPABASE_SCHEMA_UPDATED.sql)
- ✅ Se no, importa lo schema nel Supabase dashboard

### Problema: Real-time non funziona ma query sì
**Soluzione:**
- L'applicazione funziona comunque (polling fallback 60 secondi)
- Real-time è un'ottimizzazione
- Contatta Supabase support se persiste

### Problema: LocalStorage fallback attivo da 5+ minuti
**Soluzione:**
```javascript
// Svuota cache e ricarica
localStorage.clear();
location.reload();
```

---

## Log Patterns per Status

| Log | Status | Azione |
|-----|--------|--------|
| `✅ DATABASE COLLEGATO` | 🟢 OK | Nessuna |
| `⚠️ DATABASE NON COLLEGATO` | 🟡 Fallback OK | Controlla .env |
| `[REALTIME] ✅ Connected` | 🟢 OK | Nessuna |
| `[FETCH_*] LocalStorage fallback` | 🟡 OK | Supabase offline |
| `❌ Query error` | 🔴 Problema | Controlla connessione |
| `[SUPABASE_TEST] Exception` | 🔴 Critico | Controlla URL/Key |

---

Generated: 1 Marzo 2026
Version: 2.4.1
