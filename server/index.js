import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { ROLES } from '../shared/events.js';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

const envFile = path('../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const PORT = Number(process.env.SERVER_PORT) || 3001;
// Panel kontrol tidak memakai login, jadi default hanya bisa diakses dari komputer ini.
const HOST = process.env.SERVER_HOST || '127.0.0.1';
const DIST = path('../client/dist');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// Hasil build React (npm start). Saat development, halaman disajikan Vite.
if (existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api\/|socket\.io\/|assets\/).*/, (req, res) => {
    res.sendFile('index.html', { root: DIST });
  });
}

io.on('connection', (socket) => {
  const role = socket.handshake.auth?.role;
  if (Object.values(ROLES).includes(role)) socket.join(role);
});

httpServer.on('error', (error) => {
  console.error(`Server gagal jalan di port ${PORT}: ${error.message}`);
  process.exit(1);
});

httpServer.listen(PORT, HOST, () => {
  console.log(`Server SSI Live Stage di http://localhost:${PORT}`);
});
