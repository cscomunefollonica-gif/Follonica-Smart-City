## Checkpoint 2026-03-14 (2)

### Stato generale
- Sincronizzazione utenti login centralizzata tramite `app_settings` (setting_key `login_users`).
- Login operatore semplificato con accesso rapido (tap) senza password.
- Creazione task da mobile per Manager con selezione obbligatoria operatori.
- Dashboard mobile ottimizzata con header dedicato e filtri a scomparsa.

### Modifiche app (codice)
- Salvataggio/lettura utenti di login su Supabase `app_settings`, con fallback localStorage.
- Flag locale per evitare sync su `profiles` quando manca `auth.users`.
- Ricarica utenti al cambio realtime di `app_settings.login_users`.
- UI login: flusso rapido per operatori, credenziali solo per manager.
- Form mobile: assegnazione operatori nello step 2 per Manager.
- Dashboard mobile: azioni rapide e filtri toggle per Manager.

### File principali toccati
- `src/services/supabaseService.ts`
- `src/hooks/useSupabaseData.ts`
- `src/components/LoginScreen.tsx`
- `src/components/create-task/StandardTaskForm.tsx`
- `src/components/Dashboard.tsx`

### Note operative
- I dati utenti (inclusa password demo) vengono salvati anche in `app_settings.login_users` per sincronizzare dispositivi.
- In modalità semplificata, se `profiles` richiede utenti Auth, i riferimenti a `profiles` vengono ignorati.

