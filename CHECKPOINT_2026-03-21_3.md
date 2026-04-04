# CHECKPOINT 2026-03-21 (mobile settings/operators)

## Contesto
Lavoro in locale su `http://localhost:3000` e `http://192.168.1.30:3000`.
Issue principale: su smartphone in `Impostazioni > Personalizzazione > Operatori` la lista operatori risultava vuota.
Issue secondario: tab `Info` non visibile su smartphone.

## Modifiche applicate in questa sessione

### 1) Stato connessione Supabase in login (mobile + desktop)
- File: `src/components/LoginScreen.tsx`
- Aggiunto check reale di raggiungibilità Supabase con stati:
  - checking
  - online
  - offline
  - not-configured
- Aggiunto refresh periodico dello stato.
- Filtrato elenco login per mostrare utenti con password.

### 2) Sincronizzazione utenti da Supabase più robusta
- File: `src/services/supabaseService.ts`
- `fetchUsers()` aggiornato per:
  - unire dati da `app_settings.login_users` e `profiles`;
  - includere operatori presenti in `profiles` ma assenti in `login_users`;
  - tentare allineamento su `app_settings.login_users` (best effort).

### 3) Refresh dati dopo cambi auth
- File: `src/hooks/useSupabaseData.ts`
- Aggiunto listener `supabase.auth.onAuthStateChange` con `fetchData()` per refresh immediato.

### 4) Cache utenti accessibile senza sezione Sicurezza
- File: `src/components/settings/InfoTab.tsx`
- Aggiunto bottone `Svuota Cache Utenti`.

### 5) Bottone cache anche in Personalizzazione
- File: `src/components/settings/GeneralTab.tsx`
- Aggiunto bottone `Svuota Cache Utenti` in alto.

### 6) Fix specifico per `Personalizzazione > Operatori`
- File: `src/services/supabaseService.ts`
- `fetchMunicipalWorkers()` aggiornato con fallback:
  - da `app_settings.login_users`;
  - poi da `profiles`;
  - con persistenza in `municipal_workers`.
- Gestito anche il caso `municipal_workers` presente ma vuoto.

### 7) UI mobile impostazioni e fallback operatori in card
- File: `src/components/settings/SettingsView.tsx`
  - layout tab impostazioni reso più robusto su mobile (wrap).
- File: `src/components/settings/GeneralTab.tsx`
  - passaggio `users` a `StandardRegistry`.
- File: `src/components/settings/StandardRegistry.tsx`
  - fallback visuale operatori dalla lista utenti (`Role.OPERATOR`) quando `municipalWorkers` è vuoto;
  - bottone `Importa`;
  - auto-import una tantum quando possibile.

## Verifiche
- Build eseguita con successo dopo le patch (`npm run build` OK).

## Stato attuale riferito dall'utente
- L'utente segnala che su smartphone:
  - tab `Info` ancora non visibile;
  - operatori ancora non visibili.

## Nota ambiente
- `git status` non disponibile in questo ambiente per errore toolchain macOS:
  - `xcrun: invalid active developer path ...`

## Prossimo step consigliato (da fare subito)
1. Aggiungere debug visivo nella card `Operatori` con conteggi live:
   - `municipalWorkers.length`
   - utenti `Role.OPERATOR` derivati da `users`
   - stato import auto (eseguito/non eseguito)
2. Aggiungere un pannello diagnostico minimo dentro `Personalizzazione` (non in `Info`) per evitare dipendenze da tab non visibili.
3. Verificare da smartphone su URL con cache-busting:
   - `http://192.168.1.30:3000/?v=20260321-3`
