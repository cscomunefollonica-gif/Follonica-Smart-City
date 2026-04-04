# 🧪 GUIDA RAPIDA TEST - COMUNICAZIONI EMERGENZA

**Tempo stimato per test completo**: 10-15 minuti

---

## 1️⃣ SETUP

```bash
# Assicurati environment setup
npm install           # se necessario
npm run dev          # avvia dev server
# Apri http://localhost:5173
```

---

## 2️⃣ TEST CHATORDINARIA (Non dovrebbe cambiare)

### Test A: Send ordinary message
```
1. Accedi con credenziali normali
2. Naviga a tab 'CHAT' (nella sidebar, dovrebbe essere blu)
3. Scrivi "Test messaggio ordinario"
4. Premi Invio o click Send button
5. Messaggio appare subito ✓
6. Header dice "Canale Operativo" (non Emergenza) ✓
7. Sfondo è BLU/white, non rosso ✓
```

### Test B: Persist ordinario
```
1. Successivamente, apri DevTools (F12)
2. Vai a Application → Local Storage
3. Cerca 'follonica_messages'
4. Espandi e verifica il tuo messaggio è lì ✓
5. IMPORTANTE: cerca 'follonica_emergency_messages'
6. Dovrebbe essere VUOTO o non existere ✓
```

### Test C: Reload message
```
1. Refresh page (F5)
2. Navigare di nuovo a CHAT
3. Il messaggio che hai scritto ancora c'è ✓
4. Database sync OK ✓
```

---

## 3️⃣ TEST CHAT EMERGENZA (Nuovo sistema)

### Test D: Activate emergency mode
```
1. Clicca il bottone EMERGENZA sulla sidebar
2. (Dovrebbe essere rosso lampeggiante)
3. Togli menu → visualizza che activeTab = 'chat' automaticamente
4. EmergencyChatInterface DEVE renderizzarsi:
   - Header ROSSO dicendo "Canale EMERGENZA" ✓
   - Salva button ROSSO, non blu ✓
   - Sfondo ROSSO/RED palette ✓
   - Placeholder input dice "Messaggio emergenza..." ✓
5. Se vedi ancora ChatInterface blu → PROBLEMA ❌
```

### Test E: Send emergency message
```
1. Nel chat ROSSO appena aperto
2. Scrivi "Test messaggio EMERGENZA!!!"
3. Premi Invio
4. Messaggio appare IMMEDIATAMENTE ✓
5. È nel chat ROSSO, non blu ✓
```

### Test F: Persist emergenza
```
1. Apri DevTools (F12) → Application → Local Storage
2. Cerca 'follonica_emergency_messages'
3. Espandi e verifica il tuo messaggio EMERGENZA è lì ✓
4. IMPORTANTE: cerca 'follonica_messages' (ordinari)
5. Il messaggio ordinario DEVE ancora essere lì (non cancellato!) ✓
6. Due key separate = isolamento OK ✓
```

### Test G: Reload emergency
```
1. Refresh page (F5)
2. Assicurati EMERGENCY MODE rimane attivo (sidebar rosso)
3. Navigare a CHAT (dovrebbe andare a EmergencyChatInterface)
4. Il messaggio EMERGENZA deve ancora essere lì ✓
5. Il messaggio ORDINARIO NON deve essere visibile (è in altro canale) ✓
```

---

## 4️⃣ TEST SEPARAZIONE COMPLETA

### Test H: Toggle tra ordinario e emergenza
```
1. In EMERGENCY MODE → CHAT vedi messaggio EMERGENZA ✓
2. Clicca EMERGENZA btn ancora → disattiva (sidebar bianca)
3. Navigare a CHAT
4. ADESSO vedi messaggio ORDINARIO (il primo che hai scritto) ✓
5. Messaggio EMERGENZA NON visible ✓
6. Interfaccia BLU, non rossa ✓
7. Clicca EMERGENZA btn di nuovo
8. Back al messaggio EMERGENZA ✓

RISULTATO = Due chat completamente isolate!
```

### Test I: Database channel filtering
```
1. Apri Supabase dashboard
2. Vai a "messages" table
3. Verifica che ci sono righe con:
   - sender_id = tuo ID
   - text = "Test messaggio ordinario"
   - channel = 'STANDARD' ✓
4. E ALTRE righe con:
   - sender_id = tuo ID
   - text = "Test messaggio EMERGENZA!!!"
   - channel = 'EMERGENCY' ✓

Due canali separati nel DB!
```

---

## 5️⃣ TEST REAL-TIME (Se hai 2 dispositivi/finestre)

### Test L: Real-time sync ordinario
```
1. Apri due finestre di browser
2. Finestra A: Ordinario mode, CHAT
3. Finestra B: Ordinario mode, CHAT
4. Scrivi in Finestra A
5. Debe apparire in Finestra B subito, senza refresh ✓
```

### Test M: Real-time sync emergenza
```
1. Finestra A: EMERGENCY MODE → CHAT
2. Finestra B: EMERGENCY MODE → CHAT
3. Scrivi in Finestra A
4. Deve apparire in Finestra B subito, senza refresh ✓
```

### Test N: No cross-channel
```
1. Finestra A: ORDINARIO (chat ordinaria)
2. Finestra B: EMERGENZA (chat emergenza, rossa)
3. Scrivi in Finestra A (messaggio ordinario)
4. Finestra B NON sees messages (diverso canale) ✓
5. Scrivi in Finestra B (messaggio emergenza)
6. Finestra A NON sees messages (diverso canale) ✓

Real-time isolation funziona!
```

---

## 6️⃣ TEST EDGE CASES

### Test O: Offline storage
```
1. Apri DevTools → Network
2. Seleziona "Offline" (simula offline)
3. Scrivi messaggio ordinario
4. Click Send
5. Non arriva server (offline) ma...
6. Messaggio ancora aggiunto a chat ✓ (localStorage fallback)
7. DevTools → Storage → 'follonica_messages'
8. Messaggio è lì in locale ✓
9. Torna online
10. Page dovrebbe self-sync ✓
```

### Test P: Multiple messages
```
1. Ordinario: scrivi 10 messaggi ordinari
2. Emergenza: scrivi 10 messaggi emergenza
3. Chat ordinario dovrebbe mostrare 10 ✓
4. Chat emergenza dovrebbe mostrare 10 ✓
5. localStorage 'follonica_messages' ha 10 ✓
6. localStorage 'follonica_emergency_messages' ha 10 ✓
7. No cross-contamination ✓
```

### Test Q: Filter users (se implementato)
```
1. In chat ordinario, clicca avatar utente
2. Chat filtra per quel utente ✓
3. Ripeti in chat emergenza
4. Filter function works both ✓
```

---

## ✅ CHECKLIST FINALE

- [ ] Chat ordinaria funziona (blu)
- [ ] Chat emergenza funziona (rossa)
- [ ] Messages ordinari in follonica_messages
- [ ] Messages emergenza in follonica_emergency_messages
- [ ] Database channel='STANDARD' vs 'EMERGENCY'
- [ ] Toggle mode: ordinario ↔ emergenza OK
- [ ] Real-time sync ordinario OK
- [ ] Real-time sync emergenza OK
- [ ] No cross-contamination fra canali
- [ ] Offline graceful (localStorage)
- [ ] Reload persist data
- [ ] UI visualmente distintive (blu vs rosso)
- [ ] Console clean (F12 no errors)

---

## 🐛 Se Qualcosa Fallisce

### **Chat ordinaria non appare ordinaria (rossa invece di blu)**
```
Causa: MainRouter non riconosce isEmergencyMode=false
Debug:
- Check isEmergencyMode in App state
- Verifica switch(activeTab) case 'chat' logic
- Assicurati ChatInterface imported
```

### **Messaggi ordinari non persistono**
```
Causa: sendMessage() non salvando
Debug:
- Check console for errors (F12)
- Verifica localStorage 'follonica_messages'
- Testa DataBase connection
Fix: Vedi ROLLBACK_INSTRUCTIONS_2026-04-01.md
```

### **Messaggi emergenza nello stesso canale ordinario**
```
Causa: channel='EMERGENCY' non separato
Debug:
- Database: query per WHERE channel='STANDARD'
- Verifica localStorage 'follonica_emergency_messages'
- Check supabase subscription filter
Fix: Go ROLLBACK_INSTRUCTIONS_2026-04-01.md → Opzione 2
```

---

## 📊 Performance Notes

- **Chat smoothness**: Dovrebbe essere instant (< 100ms)
- **Memory**: LocalStorage ~100KB per 1000 messages
- **CPU**: No spike visible durante send
- **Network**: 1 POST/GET per messaggio send

---

## 🎉 SUCCESS!

Se tutti i test passano ✅ significa:

**Sistema di comunicazioni EMERGENZA è LIVE e FUNZIONANTE**

Procedi con confidence! 🚀

---

*Tempo totale test: 10-15 minuti*  
*Se hai dubbi: ROLLBACK_INSTRUCTIONS_2026-04-01.md*
