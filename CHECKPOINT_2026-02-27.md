# Checkpoint progetto - 2026-02-27

Timestamp: 2026-02-27 22:38:04 CET

## Stato attuale
Sessione di hardening completata su:
- reset Reperibilità (locale + Supabase)
- stabilità realtime Supabase
- coerenza collegamenti tra sezioni (chat, availability, config)

Build finale: `npm run build` OK.

## File aggiornati oggi
- `src/components/AvailabilityView.tsx`
- `src/utils/storageCleanup.ts`
- `src/services/supabaseService.ts`
- `src/hooks/useLocalConfig.ts`
- `src/hooks/useSupabaseData.ts`
- `src/components/MainRouter.tsx`
- `src/context/AppContext.tsx`
- `src/config.ts`

## Riepilogo modifiche principali
1. Reset Reperibilità reso definitivo:
- cancellazione turni e assegnazioni lato Supabase
- azzeramento nominativi nei contenitori squadre
- popup riepilogo con conteggi reset

2. Realtime/local sync migliorato:
- fix instradamento evento locale messaggi (`local-storage-sync`)
- nomi canale realtime univoci (evita collisioni fra hook)

3. Chat più robusta:
- allineamento `messageId` tra invio locale/remoto
- dedup messaggi in stato React
- fallback inserimento messaggio se schema DB non accetta id client-side

4. Sincronizzazione turni corretta:
- aggiunta delete esplicita dei turni rimossi (`deleteShift`)
- `setShifts` ora fa delete+upsert (non solo upsert)

5. Notifiche audio:
- aggiornamento corretto dei contatori `prevTasksLen` / `prevMsgsLen`

6. Config sicurezza:
- rimossi fallback hardcoded URL/anon key in `src/config.ts`
- ora usa solo env (`.env`) o modalità offline

## Mini-log chat (riassunto sessione)
- Analisi bug reset cache Reperibilità: i dati tornavano dopo refresh perché ricaricati da Supabase.
- Implementato reset persistente DB + stato locale.
- Aggiunto popup di conferma con riepilogo numerico.
- Richiesto controllo completo app: effettuato audit integrazioni realtime e cross-sezione.
- Corrette criticità su sync messaggi/turni/canali realtime.

## Nota tecnica
Non è stato possibile allegare hash commit/stato git in questo checkpoint perché nel terminale attuale `git` fallisce con errore:
`xcrun: invalid active developer path (/Library/Developer/CommandLineTools)`

## Ripartenza consigliata domani
1. Verificare che `.env` sia valorizzato (URL + ANON KEY Supabase).
2. Test rapido realtime su 2 sessioni browser/dispositivi:
   - invio messaggio in chat
   - update task
   - update turni reperibilità
3. (Opzionale) eseguire commit quando `git` torna operativo.
