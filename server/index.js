import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { AvatarProxy } from './avatarProxy.js';
import { Engine } from './engine.js';
import { EventLog } from './eventLog.js';
import { createBroadcaster, registerSockets } from './sockets.js';

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));

const envFile = path('../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const PORT = Number(process.env.SERVER_PORT) || 3001;
// Panel kontrol tidak memakai login, jadi default hanya bisa diakses dari komputer ini.
const HOST = process.env.SERVER_HOST || '127.0.0.1';
const DIST = path('../client/dist');
const LOG_DIR = process.env.EVENT_LOG_DIR || path('../logs');

const toMB = (bytes) => Math.round((bytes / 1024 / 1024) * 10) / 10;

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.get('/api/health', (req, res) => {
  const { rss, heapUsed } = process.memoryUsage();
  res.json({ ok: true, uptimeSec: Math.round(process.uptime()), memory: { rssMB: toMB(rss), heapUsedMB: toMB(heapUsed) } });
});

const engine = new Engine({ ...createBroadcaster(io), eventLog: new EventLog(LOG_DIR) });
const avatars = new AvatarProxy({ getSource: (userId) => engine.avatarSources.get(userId) });
app.get('/api/avatar', avatars.handler);

// Hasil build React (npm start). Saat development, halaman disajikan Vite.
if (existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api\/|socket\.io\/|assets\/).*/, (req, res) => {
    res.sendFile('index.html', { root: DIST });
  });
}

registerSockets(io, engine);

httpServer.on('error', (error) => {
  console.error(`Server gagal jalan di port ${PORT}: ${error.message}`);
  process.exit(1);
});

httpServer.listen(PORT, HOST, () => {
  console.log(`Server SSI Live Stage di http://localhost:${PORT}`);
});
