​# Setup Guida - Follonica Smart City v2.4.0

## 🚀 Avvio Veloce

### 1. Variabili di Ambiente (.env)

Crea un file `.env` nella root del progetto:

```env
# Supabase Configuration
VITE_SUPABASE_URL=https://imjruitjejgmzwkspjdn.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImltanJ1aXRqZWpnbXp3a3NwamRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzM5OTYsImV4cCI6MjA4NDAwOTk5Nn0.qlcMi1OJ_3NHWgP8rQ4JBrEYUWt-2Dq3sj3j7Ye7OLY

# Google Gemini API
VITE_API_KEY=AIzaSyDhoCHe0vKbMgy3A1sogUyjt1RnSarNjD0
```

**⚠️ IMPORTANTE**: 
- Questo file è protetto da `.gitignore` - NON verrà committato
- Cambia le chiavi PRIMA di deployare in produzione
- Usa credenziali diverse per ambienti diversi (dev, staging, prod)

### 2. Installa Dipendenze

```bash
npm install
```

### 3. Avvia Dev Server

```bash
npm run dev
```

Accedi a: **http://localhost:3000**

### 4. Credenziali di Test

**Manager:**
- ID: `u1`
- Password: `admin`

**Operatore:**
- ID: `u2`
- Password: `op`

---

## 📊 Architettura

### Stack Tecnologico

```
Frontend:     React 19.2.3 + TypeScript 5.3.3
Build:        Vite 5.1.4
Styling:      Tailwind CSS 3.4.17
Database:     Supabase (PostgreSQL)
Realtime:     Supabase Realtime WebSocket
Maps:         Leaflet 1.9.4
AI:           Google Gemini 3-Flash
Desktop:      Electron 29.1.0 (opzionale)
```

### Struttura File

```
src/
├── components/          # React components (Dashboard, Maps, Chat, etc.)
├── context/            # Global state (AppContext)
├── hooks/              # Custom hooks (useSupabaseData, useLocalConfig, etc.)
├── services/           # Business logic (supabaseService, geminiService)
├── data/               # Constants e initial data
├── App.tsx             # Root component
└── main.tsx            # Entry point
```

---

## 🔄 Sincronizzazione Dati

### Realtime Supabase

L'app usa **Supabase Realtime** per sincronizzazione live:

- **Polling Fallback**: 30 secondi (se Supabase offline)
- **LocalStorage**: Sincronizzazione cross-tab immediata
- **Tutti i cambiamenti**: Tasks, Messages, RoadBlocks, Config

### Verifica Connessione

Apri Browser Console (F12) e cerca:

```
✅ Connected to Supabase realtime       // Connesso bene
❌ Error subscribing to channel         // Problemi di connessione
[SUPABASE_TEST] SUCCESS                 // Database funziona
[SUPABASE_TEST] ERROR                   // Database offline → fallback localStorage
```

---

## 🛠️ Comandi Disponibili

### Development

```bash
npm run dev              # Start dev server (http://localhost:3000)
npm run build            # Build for production
npm run preview          # Preview production build
npm run electron:dev     # Start Electron app in dev mode
npm run electron:build   # Build Electron installer
```

### Debugging

```typescript
// In browser console:
localStorage.getItem('follonica_tasks')      // View cached tasks
localStorage.getItem('follonica_session_user') // View current user
SUPABASE_DEBUG                               // View DB connection info
```

---

## 🔐 Sicurezza

### Credenziali nel .env

Il file `.env` è **protetto totalmente**.

- ✅ Aggiunto a `.gitignore`
- ✅ Non viene incluso nella build (solo variabili utilizzate)
- ✅ Disponibile solo localmente durante development

### In Produzione

1. Usa **variables d'ambiente a livello di CI/CD** (GitHub Secrets, Netlify, Vercel, etc.)
2. **Rigenera le chiavi Supabase** prima di andare in produzione
3. Usa **chavi separate** per ambienti diversi
4. Configura **RLS (Row Level Security)** in Supabase

---

## 🚨 Troubleshooting

### Problema: "DATABASE NON COLLEGATO"

**Cause:**
- `.env` non esiste o vuoto
- URL di Supabase non valido
- Chiave API non valida

**Soluzione:**
```bash
# Verifica .env esiste
cat .env

# Verifica Supabase console
# URL deve iniziare con https://
# Key deve essere lunga > 100 caratteri
```

### Problema: Realtime non funziona

**Cause:**
- Supabase offline
- Firewall blocca WebSocket
- Browser extension interferisce

**Soluzione:**
1. Apri DevTools → Console → Cerca "Connected to Supabase"
2. Se offline, app usa LocalStorage (dati locali solo)
3. Il polling (30 sec) sincronizza automaticamente

### Problema: Build fallisce

**Soluzione:**
```bash
# Pulisci cache
rm -rf node_modules dist
npm install
npm run build
```

---

## 📝 Note Attuali (v2.4.0)

✅ **Completato:**
- Realtime subscription fissa e robusta
- Cleanup channel subscription adeguato
- Config Supabase unificata (solo .env)
- File duplicati rimossi
- Polling fallback a 30 secondi
- Error handling per realtime events
- TypeScript senza errori
- Build release-ready

⚠️ **Per Testing in Produzione:**
1. Cambia le chiavi Supabase prima di commit
2. Testa su diverse connessioni di rete
3. Monitora realtime connection in DevTools
4. Verifica localStorage sync cross-device

---

## 📞 Supporto

Per problemi:
1. Controlla Browser Console (F12)
2. Verifica `.env` è presente e valido
3. Testa su https://supabase.com/tools/network (ridondanza di rete)
4. Controlla VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY in DevTools

