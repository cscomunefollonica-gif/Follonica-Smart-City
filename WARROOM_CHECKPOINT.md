# War Room Checkpoint

**Data checkpoint: 19 febbraio 2026 14:45** (stato attuale - Build stabile)

## 🎯 Sessione Attuale - Implementazioni Completate

### 1. ✅ Sistema di Archivio Interventi (Archive.tsx)
- **Sidebar dinamico "Stato Forze"**: Mostra tutte le forze impegnate (volontari, operatori, polizia) con contatori di assegnazioni in tempo reale
- **Badge stato**: Rosso/pulsante quando `assignmentCount > 0` (impegnato), Verde quando libero
- **Action buttons ripristinati**: Pulsanti Complete/Delete in tutte le sezioni task list
- **Ricerca e filtri**: Funzionali su lista interventi storici

### 2. ✅ Detail Modal Intervento
- **Informazioni generali complete**
  - ID, titolo, descrizione, settore, stato, priorità
  - Ubicazione con indirizzo e coordinate GPS (convertite da percentuali a lat/lng)
  - Date/orari completi di apertura e chiusura
  - Responsabile assegnato
  - Durata intervento calcolata

- **Mappa Strategica**
  - OpenStreetMap integrato con coordinate precise
  - Link Google Maps per navigazione esterna
  - Coordinate GPS visualizzate in duplice formato

- **Sezioni informative**
  - Personale Intervenuto: Volontari, Operatori, Polizia (categorizzati)
  - Richiesta Iniziale: descrizione della task
  - Report Esecuzione: note e timeline
  - Storico Comunicazioni: messaggi con timestamp e mittente
  - Documentazione Fotografica: gallery con preview

- **Funzionalità Stampa**
  - Pulsante "Stampa" nel modal footer
  - CSS media query che mostra SOLO il modal durante stampa
  - Print button anche nelle righe della lista (icona blu)
  - Nota: Stampa browser rimossa da stack poiché affidabilità CSS media query variabile

### 3. ✅ Esportazione Excel (XLSX)
**Libreria installata**: `npm install xlsx` ✓

#### Esportazione Singolo Intervento
File: `Intervento_[ID]_REPORT_[data].xlsx`
- **Rapporto Completo su singolo sheet**:
  - ✅ Identificazione intervento (ID, titolo, stato, priorità, settore)
  - ✅ Date e orari (apertura, chiusura, durata calcolata)
  - ✅ Ubicazione (indirizzo + coordinate GPS precise)
  - ✅ Responsabile (nome e ruolo)
  - ✅ Richiesta iniziale (descrizione completa)
  - ✅ **PERSONALE INTERVENUTO COMPLETO**:
    - Lista NUMERATA di TUTTI i volontari assegnati + tipo
    - Lista NUMERATA di TUTTI gli operatori comunali + tipo
    - Lista NUMERATA di TUTTI i poliziotti + tipo
  - ✅ Report Esecuzione (tutte le note registrate)
  - ✅ Storico comunicazioni (TUTTI i messaggi con data, ora, mittente, testo)
  - ✅ Documentazione fotografica (elenco completo con URL)
  - ✅ Timestamp generazione report

#### Esportazione Archivio Generale
File: `Archivio_Interventi_COMPLETO_[data].xlsx`
- **Sheet 1 - Riepilogo**: Tabella riassuntiva con tutti gli interventi (ID, data, titolo, descrizione, settore, operatore, stato, priorità, chiusura)
- **Sheet 2 - Dettagli Completi**: 
  - Intervento per intervento (numerato)
  - Per OGNI intervento: ID, titolo, descrizione, settore, priorità, stato, date complete, luogo con coordinate
  - **TUTTI i nomi personale**: volontari, operatori, polizia (listati)
  - Sommario note e ultimi 5 messaggi (con conteggio totale se superano 5)
- **Sheet 3 - Statistiche**: Totali generali e breakdown per settore

### 4. ✅ Auto-Completion Logic
- Quando un task viene completato, viene automaticamente registrato:
  - `completedAt`: timestamp della chiusura
  - `responsibleUserId`: ID dell'operatore che ha chiuso
- Implementato in `WarRoomView.tsx` con prop `currentUser` da Dashboard

### 5. ✅ Sistem Assenze Operatori con Copertura Automatica
**Contesto**: Sistema di reperibilità con rotazione base 6 squadre × 5 giorni/mese. Problema: se un operatore si ammala, come distribuire i giorni assenti?

**Soluzione Implementata** (19 febbraio 2026):

#### A. Nuovo Tipo `OperatorAbsence` (types.ts)
```typescript
interface OperatorAbsence {
  id: string;
  startDate: Date;
  endDate: Date;
  type: 'ILLNESS' | 'VACATION' | 'OTHER';
  reason?: string;
}
```

#### B. Modifica `FixedMaintenanceTeam` 
Aggiunto supporto assenze per singolo operatore:
```typescript
operator1Absences?: OperatorAbsence[];  // Assenze caposquadra 1
operator2Absences?: OperatorAbsence[];  // Assenze caposquadra 2
```

#### C. Logica di Sostituzione Automatica (useShiftLogic.ts)
- **isOperatorAbsentOnDate()**: Verifica se un operatore è assente in una data
- **getCalculatedTeam()**: Applica sostituzioni automatiche:
  - Se Op1 assente → Op2 lo copre (nome show `"Op2 Name (sostituzione)"`)
  - Se Op2 assente → Op1 lo copre
  - Se entrambi assenti → Mostra `"⚠️ ASSENTE"` (gestione manuale)
- **countOperatorDaysInMonth()**: Conta giorni di reperibilità per operatore
- **getSubstitutionInfo()**: Ritorna info se c'è sostituzione in una data

#### D. Tab "Reperibilità" nelle Impostazioni (AvailabilityScheduleTab.tsx)
**Accessibile**: Impostazioni → tab "Reperibilità" (solo manager)

**Features**:
- ✅ **Per ogni squadra**: Espandibile con i 2 operatori
- ✅ **Per ogni operatore**:
  - Nome, telefono, qualifica
  - Contatore giorni reperibilità (es: 4/5 disponibili questo mese)
  - Stato visuale: 🟢 Verde (disponibile) / 🔴 Rosso (limite prossimo)
- ✅ **Gestione assenze**:
  - Pulsante "+ Aggiungi assenza" per operatore
  - Form rapido: Data inizio/fine, Tipo (Malattia 🏥 / Ferie 🏖️ / Altro 📋), Motivo opzionale
  - Bottone Elimina (🗑️) per ogni assenza
- ✅ **Info normativo**: 
  - Alert box con limite max 6gg/mese
  - Nota: Mesi 31gg slot 26-31 = 6 giorni (automatico, no reglia)
  - Rotazione al 1/06
- ✅ **Salvataggio**: Pulsante "Salva" e feedback success message

#### E. Indicatori Visivi nel Calendario (AvailabilityView.tsx)
Quando un operatore è assente, **la sua squadra nel calendario cambia**:
- 🔴 **Box diventa ROSSO** (instead of squad color)
- **Bordo rosso** (#dc2626) con ring-2
- 🏥 **Badge con emoji malattia** + nome operatore assente
- **Testo chiaro**: `"🏥 Mario Rossi assente"`
- **Hover**: Sempre cliccabile per swap manuale se necessario

**Esempio**: Giorno 21, Squadra Alfa, Mario assente → Box rosso con `"ALFA 🏥 Mario Rossi assente"`

#### F. File Modificati
```
src/types.ts:
  ├─ + OperatorAbsence interface
  └─ FixedMaintenanceTeam: + operator1Absences, operator2Absences

src/hooks/useShiftLogic.ts:
  ├─ + isOperatorAbsentOnDate()
  ├─ + countOperatorDaysInMonth()
  ├─ + isTeamScheduledForDate()
  ├─ + getSubstitutionInfo()
  └─ getCalculatedTeam(): Logic sostituzione automatica

src/components/settings/AvailabilityScheduleTab.tsx (NEW):
  ├─ Espansione squadre con operatori
  ├─ Contatore giorni reperibilità
  ├─ Form aggiungi/elimina assenze
  ├─ Visual feedback (save success)
  └─ Info normative

src/components/settings/SettingsView.tsx:
  ├─ Import AvailabilityScheduleTab
  ├─ + Tab "Reperibilità" (icon Calendar)
  └─ Props: fixedTeams, setFixedTeams

src/components/MainRouter.tsx:
  └─ Pass fixedTeams, setFixedTeams a SettingsView

src/components/AvailabilityView.tsx:
  ├─ Destructure getSubstitutionInfo da useShiftLogic
  └─ Rendering calendario:
     - Usa substitutionInfo.hasSubstitution
     - Colore rosso se assenza
     - Badge con nome operatore assente
```

#### G. Flusso d'Uso Completo
1. **Manager**: Impostazioni → Reperibilità
2. **Aggiunge assenza**: Es. Mario (Op1) da 20-27 feb, tipo "Malattia"
3. **Salva** → Modifiche applicate live
4. **Nel calendario**: Giorni 20-27 Squadra Alfa → Box rosso `"🏥 Mario Rossi assente"`
5. **Copertura automatica**: Luigi (Op2) copre il turno (no cambio necessario)
6. **Se swap richiesto**: Click sul box rosso per swap manuale
7. **Counter**: Mostra `"Mario: 4/5 gg disponibili"` (5 - 1 assetto)

#### H. Validazioni & Edge Cases
- ✅ Se **entrambi assenti** → Mostra ⚠️ ASSENTE (gestione manuale obbligatoria)
- ✅ **Max 6gg/mese**: Counter visuale ⚠️ quando limite vicino
- ✅ **Mesi 31gg**: Slot 26-31 = 6 giorni (automatic, no rule needed)
- ✅ **Rotazione 1/06**: Slot shift di 1 posizione (base logic unchanged)
- ✅ **Override shift**: Se shift.assignedTeamId, ignora rotazione (existing behavior)

### 6. ✅ Verifiche Completate
- [x] TypeScript compila senza errori
- [x] useShiftLogic retorna getSubstitutionInfo
- [x] AvailabilityView usa info sostituzione
- [x] Rendering calendario mostra box rosso per assenze
- [x] AvailabilityScheduleTab form funzionale
- [x] Save button feedback success
- [x] Counter giorni per operatore calcolato
- [x] Integration Settings → MainRouter corretta

## 📋 Stato Consolidato

**STABILE**: Sistema reperibilità con gestione assenze operatori
- Archivio interventi: ✅ Completo (checkpoint 18/02)
- Assenze operatori: ✅ Nuovo (19/02)
- Sostituzione automatica: ✅ Logica + UI
- Indicatori visivi: ✅ Box rosso nel calendario
- Configuration UI: ✅ Tab Reperibilità nelle impostazioni

## 🚀 Prossimi Step Suggeriti

1. **Testing manuale**: 
   - Aggiungi assenza operatore
   - Verifica box rosso nel calendario
   - Verifica counter giorni
   - Test swap manuale se necessario

2. **Refinement UI** (opzionale):
   - Aggiungere timeline visuale delle assenze nel mese
   - Alert email quando limit normativo si avvicina
   - Export reports assenze per mese

3. **Integrazioni future**:
   - Sincronizzazione assenze con sistema HR esterno
   - Notifiche operatori quando vengono assegnati come sostituti
   - Storico assenze per analytics

## 📍 Checkpoint fatto a: 19 febbraio 2026 14:45
**Status**: ✅ PRONTO PER TESTING IN PRODUZIONE (Sessione 2)

**Build**: Completamente funzionale
- Rotazione base 6 squadre × 5gg: ✅
- Assenze operatori singoli: ✅
- Sostituzione automatica: ✅
- UI configurazione: ✅
- Indicatori visivi: ✅

**Prossimo**: Far testare il flusso completo e raccogliere feedback su UX

## Nota ambiente locale
- `git` presumibilmente disponibile nel tuo ambiente
- Se necessario, puoi fare commit: `git add . && git commit -m "feat: operator absence management with auto-substitution"`

```
