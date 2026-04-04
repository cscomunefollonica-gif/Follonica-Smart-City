# CHECKPOINT 2026-03-21_4 (pre-deploy Netlify)

## Stato decisionale
- Richiesta utente: **stop modifiche codice**.
- Decisione operativa: passare a test su deploy Netlify per eliminare variabili locali/cache smartphone.

## Situazione riportata dall'utente
- In locale su smartphone:
  - card `Operatori` non visibile in `Impostazioni > Personalizzazione`.
  - tab `Info` non visibile.
- L'utente ha espresso frustrazione e preferisce pubblicare l'app.

## Azioni completate prima dello stop
- Creati vari fix su sincronizzazione e UI mobile (sessioni precedenti della stessa giornata).
- Build locale risultata riuscita nei test (`npm run build` OK).

## Vincolo attivo da ora
- **Non eseguire ulteriori modifiche al codice** fino a nuova richiesta esplicita.

## Piano immediato (senza patch)
1. Deploy su Netlify:
   - Build command: `npm run build`
   - Publish directory: `dist`
2. Configurazione env su Netlify (se necessaria):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_API_KEY`
3. Verifica da smartphone post-deploy:
   - aprire URL in incognito o hard refresh
   - controllare `Impostazioni > Personalizzazione > Operatori`

## Obiettivo del prossimo giro
- Validare se il problema era dovuto a cache/serving locale.
- In caso persistenza bug, procedere con diagnosi mirata **solo dopo conferma utente**.
