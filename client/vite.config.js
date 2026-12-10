import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const rootDir = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig(({ mode }) => {
  // Satu .env di root proyek dipakai server dan client.
  const env = loadEnv(mode, rootDir, '');
  const serverUrl = `http://127.0.0.1:${env.SERVER_PORT || 3001}`;

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@shared': fileURLToPath(new URL('../shared', import.meta.url)) },
    },
    server: {
      port: Number(env.CLIENT_PORT) || 5173,
      strictPort: true,
      fs: { allow: [rootDir] },
      // Client cukup memakai io() dan fetch('/api/...') tanpa menulis alamat server.
      proxy: {
        '/api': serverUrl,
        '/socket.io': { target: serverUrl, ws: true },
      },
    },
  };
});
