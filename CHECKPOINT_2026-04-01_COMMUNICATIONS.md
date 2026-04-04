# CHECKPOINT - STATO ATTUALE COMUNICAZIONI
**Data**: 1 Aprile 2026  
**Stato App**: Funzionante completamente ✅

## Struttura Comunicazioni ATTUALE (Prima implementazione emergenza)

### Sistema Ordinario (STANDARD)
```
src/components/ChatInterface.tsx
├─ canale globale STANDARD
├─ messaggi salvati in DB messages table
├─ real-time sync tramite useSupabaseData
└─ fallback localStorage: follonica_messages

src/components/TaskDetailChat.tsx
├─ chat task-specifici
├─ onSendMessage(text, taskId)
└─ sincronizzazione bidirezionale
```

### Tab Routing
```
src/components/MainRouter.tsx
├─ activeTab = 'dashboard' | 'map' | 'chat' | 'availability' | 'settings' | 'archive' | 'profile'
├─ Dashboard: StandardTaskForm per tasks ordinari
├─ WarRoomView: solo tasks emergenza (isEmergency=true)
└─ Chat: ChatInterface globale (solo canale STANDARD/EMERGENCY basato su isEmergencyMode)
```

### Database Schema (Supabase)
```
messages table
├─ id: uuid
├─ sender_id: uuid
├─ task_id: uuid (nullable)
├─ text: text
├─ channel: 'STANDARD' | 'EMERGENCY'
└─ created_at: timestamp

tasks table
├─ id & 199 colonne
├─ is_emergency: boolean
├─ tactical_deployments: json
└─ status: PENDING | IN_PROGRESS | COMPLETED
```

### AppContext Stato
```typescript
isEmergencyMode: boolean  // Toggle emergenza/ordinario
activeTab: string // Navigazione

Nella emergenza:
- MainRouter → WarRoomView (visualizza solo isEmergency=true)
- CreateTaskModal switch a EmergencyTaskForm
- ChatInterface: canale passa a EMERGENCY se isEmergencyMode=true
```

### Salvataggio Dati
```
Locale Storage
├─ follonica_messages: Message[] (ordinari + emergenza misti)
├─ follonica_tasks: Task[] (ordinari + emergenza misti)
├─ follonica_emergency_interventions: Task[] (backup emergenza)
└─ follonica_emergency_messages: Message[] (backup emergenza)

Database
└─ Same structure (non separato per ordinario/emergenza)
```

## ⚠️ PROBLEMA ATTUALE
1. Messages ordinari e emergenza nello STESSO channel field (STANDARD/EMERGENCY flag)
2. LocalStorage non separato: `follonica_messages` contiene entrambi
3. ChatInterface: cambia solo il titolo, non la persistenza
4. Non c'è vero isolamento fra i due canali

## PIANO IMPLEMENTAZIONE EMERGENZA SEPARATA

### Nuovi File da Creare
```
src/services/emergencyCommsService.ts
├─ fetchEmergencyMessages()
├─ sendEmergencyMessage()
├─ subscribeToEmergencyComms()
└─ Salva in: follonica_emergency_messages (isolato)

src/components/EmergencyChatInterface.tsx
├─ UI separata per emergenza
├─ Usa emergencyCommsService
└─ Visualizza solo canale EMERGENCY
```

### Modifiche Minime
```
src/types.ts
└─ Message type: add channel: 'STANDARD' | 'EMERGENCY' (already exists ✓)

src/hooks/useSupabaseData.ts
└─ Separare handlers messaggi ordinari vs emergenza

src/context/AppContext.tsx
└─ Aggiungere emergencyMessages state separato

src/services/supabaseService.ts
└─ Aggiungere fetchEmergencyMessages() con WHERE channel='EMERGENCY'
```

## VERIFICA PRE-IMPLEMENTAZIONE
- Database Supabase ha colonna `channel` in messages ✓
- Types.ts ha Message.channel ✓
- Config ha emergencyInterventions storage ✓
- ChatInterface controlla isEmergencyMode ✓

## PUNTO DI ROLLBACK
Se implementazione rompe app:
1. Ripristinare src/services/geminiService.ts (non toccato)
2. Eliminare: emergencyCommsService.ts, EmergencyChatInterface.tsx
3. Revert modifiche useSupabaseData.ts (backup git)
4. Rimuovere messaggi emergenza da localStorage

---

**PROCEDERE CON IMPLEMENTAZIONE DELLE COMUNICAZIONI EMERGENZA SEPARATE** ✅
