import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { restorePersistentBackupIfNeeded } from './utils/persistentBackup'

const restoreResult = restorePersistentBackupIfNeeded();
if (restoreResult.restored) {
  console.log(
    `[PERSISTENT_BACKUP] Restored ${restoreResult.restoredKeys} keys before app bootstrap.`
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
