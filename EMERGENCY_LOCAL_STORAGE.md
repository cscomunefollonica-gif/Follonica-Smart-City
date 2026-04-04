# Salvataggio Locale Interventi Emergenza

## Panoramica
I dati della sezione emergenza (War Room) vengono ora salvati **localmente nel browser** tramite localStorage, oltre che su Supabase. Questo consente di persistere i dati di emergenza anche in caso di problemi di connettività con il server.

## Cosa viene salvato localmente

### 1. Messaggi di Emergenza
- **Storage Key**: `follonica_emergency_messages`
- **Cosa contiene**: Tutti i messaggi inviati nel canale EMERGENZA
- **Quando viene salvato**: Quando un messaggio viene inviato nella chat di emergenza

### 2. Interventi di Emergenza
- **Storage Key**: `follonica_emergency_interventions`
- **Cosa contiene**: Tutti i task creati/aggiornati in modalità emergenza
- **Quando viene salvato**: Quando un task viene creato o aggiornato con `isEmergency: true`

## Funzionalità

### Hook useLocalConfig
Le seguenti funzioni permettono il salvataggio e il recupero dei dati di emergenza:

```typescript
// Messaggi
config.saveEmergencyMessage(message: Message)
config.getEmergencyMessages(): Message[]
config.deleteEmergencyMessage(messageId: string)

// Interventi
config.saveEmergencyIntervention(task: Task)
config.getEmergencyInterventions(): Task[]
config.deleteEmergencyIntervention(taskId: string)

// Pulizia
config.clearEmergencyData()  // Rimuove tutti i dati di emergenza
```

## Comportamento

### Quando si accede alla sezione Emergenza
1. **Chat**: Mostra sia i messaggi da Supabase che quelli salvati localmente
2. **War Room/Dashboard**: Mostra sia gli interventi da Supabase che quelli salvati localmente

### Sincronizzazione
- I dati vengono sincronizzati automaticamente tra Supabase e localStorage
- I dati salvati localmente funzionano come **backup locale**
- Se un intervento viene creato/modificato senza connessione Supabase, rimane nel sistema locale

### Pulizia Automatica
- Quando si **esce dalla modalità emergenza**, tutti i dati salvati localmente vengono rimossi automaticamente
- Questo mantiene la localStorage pulita e evita confusione tra sessioni diverse

## Formato dei dati

I dati vengono salvati in localStorage come JSON stringificato:

```json
// follonica_emergency_messages
[
  {
    "id": "abc123",
    "senderId": "u1",
    "text": "Situazione critica",
    "timestamp": "2024-02-16T10:30:00.000Z",
    "channel": "EMERGENCY"
  }
]
```

```json
// follonica_emergency_interventions
[
  {
    "id": "task1",
    "title": "Incidente stradale",
    "description": "...",
    "status": "IN_PROGRESS",
    "priority": "CRITICAL",
    "isEmergency": true,
    "createdAt": "2024-02-16T10:00:00.000Z",
    ...
  }
]
```

## Note Tecniche

1. **Date Conversion**: I campi `timestamp` e `createdAt` vengono automaticamente convertiti da/verso formato Date quando salvati/caricati
2. **Duplicati**: Se un intervento esiste sia in Supabase che in localStorage, viene mostrato una sola volta (il più recente)
3. **Performance**: Il localStorage ha limiti (solitamente 5-10MB), quindi il sistema è ottimizzato per stored solo i dati essenziali di emergenza

## Esempi di Utilizzo

### Salvare un messaggio di emergenza
```typescript
const newMsg: Message = {
  id: Math.random().toString(36).substr(2, 9),
  senderId: currentUser.id,
  text: "Messaggio di emergenza",
  timestamp: new Date(),
  channel: 'EMERGENCY'
};
config.saveEmergencyMessage(newMsg);
```

### Salvare un intervento di emergenza
```typescript
const task: Task = {
  ...taskData,
  isEmergency: true
};
config.saveEmergencyIntervention(task);
```

### Recuperare dati salvati
```typescript
const localMessages = config.getEmergencyMessages();
const localInterventions = config.getEmergencyInterventions();
```
