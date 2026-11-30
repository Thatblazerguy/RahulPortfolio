import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { fetchContributions } from './api/_github.js';

/** Dev stand-in for the Vercel function at api/contributions.js (cached for 10 minutes). */
function contributionsApi(): Plugin {
  let cache: { at: number; body: string } | null = null;
  return {
    name: 'contributions-api',
    configureServer(server) {
      server.middlewares.use('/api/contributions', async (_req, res) => {
        res.setHeader('content-type', 'application/json');
        try {
          if (!cache || Date.now() - cache.at > 10 * 60_000) cache = { at: Date.now(), body: JSON.stringify(await fetchContributions()) };
          res.end(cache.body);
        } catch (err) {
          res.statusCode = 502;
          res.end(JSON.stringify({ error: String((err as Error)?.message ?? err) }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), contributionsApi()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  optimizeDeps: {
    include: ['three', '@react-three/fiber', 'gsap', 'gsap/ScrollTrigger', 'motion/react'],
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          motion: ['motion', 'gsap'],
        },
      },
    },
  },
});
