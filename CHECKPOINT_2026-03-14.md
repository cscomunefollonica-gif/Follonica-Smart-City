## Checkpoint 2026-03-14

### Stato generale
- App funzionante in modalita' semplificata con sync Supabase via `anon` key, senza login Auth.
- Console pulita da warning di autenticazione e realtime.

### Modifiche app (codice)
- Rimosso il controllo di sessione Auth e banner "sessione anonima/non autenticata".
- Sync profili non richiede sessione Supabase.
- Log e utenti creati con UUID validi per evitare errori `22P02`.
- Warning console su Auth/Reatime/profili anonimi silenziati.

### Modifiche Supabase (database)
- RLS disabilitata su tutte le tabelle usate dall'app.
- Script usato (SQL Editor):
  ```sql
  alter table public.profiles disable row level security;
  alter table public.tasks disable row level security;
  alter table public.messages disable row level security;
  alter table public.road_blocks disable row level security;
  alter table public.shifts disable row level security;
  alter table public.fixed_teams disable row level security;
  alter table public.intervention_types disable row level security;
  alter table public.app_settings disable row level security;
  alter table public.sectors disable row level security;
  alter table public.qualifications disable row level security;
  alter table public.user_logs disable row level security;
  ```

### File principali toccati
- `src/hooks/useSupabaseData.ts`
- `src/context/AppContext.tsx`
- `src/components/LoginScreen.tsx`
- `src/components/settings/SettingsView.tsx`
- `src/services/supabaseService.ts`
- `src/supabaseClient.ts`
- `src/hooks/useLocalConfig.ts`
- `src/components/settings/SecurityUsers.tsx`
- `SUPABASE_RLS_DISABLE.sql`

### Note operative
- Per tornare alla modalita' "sicura", serve riattivare RLS e reintrodurre login Auth.
- In produzione assicurarsi che `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` siano impostate su Netlify.

### Rollback checklist (ritorno a modalita' sicura)
1. Riattivare RLS su tutte le tabelle.
2. Ripristinare le policy RLS (vedi `SUPABASE_SCHEMA_UPDATED.sql` o policy custom).
3. Riattivare la sessione Auth lato app e i banner di stato.
4. Richiedere email/password per gli utenti e verificare la creazione in Supabase Auth.
5. Testare sync cross-device con due account distinti.
