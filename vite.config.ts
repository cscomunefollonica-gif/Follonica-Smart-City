
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  
  return {
    base: './', // CRUCIALE: Permette all'app di funzionare dentro Electron (file://)
    plugins: [
      react(),
    ],
    resolve: {
      alias: {
        'lucide-react': fileURLToPath(new URL('./src/lib/lucideEmoji.tsx', import.meta.url)),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    define: {
      // Crea un oggetto globale per accesso dinamico alle variabili
      'globalThis.__VITE_ENV__': JSON.stringify(env),
      // Mantieni anche i define diretti per compatibilità
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(env.VITE_SUPABASE_URL || ''),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(env.VITE_SUPABASE_ANON_KEY || ''),
      'import.meta.env.VITE_API_KEY': JSON.stringify(env.VITE_API_KEY || ''),
    }
  };
});
