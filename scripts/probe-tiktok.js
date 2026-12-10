// Uji koneksi TikTok Live: cetak event dan simpan data mentah untuk melihat nama field asli.
// Pakai: node scripts/probe-tiktok.js <username> [detik]
import { appendFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../server/package.json', import.meta.url));
const { TikTokLiveConnection, WebcastEvent, ControlEvent } = require('tiktok-live-connector');

const username = process.argv[2]?.replace(/^@/, '');
const seconds = Number(process.argv[3]) || 120;
if (!username) {
  console.error('Pakai: node scripts/probe-tiktok.js <username> [detik]');
  process.exit(1);
}

// Berisi data penonton, jadi disimpan sebagai .log (diabaikan git).
const logDir = fileURLToPath(new URL('../logs/', import.meta.url));
mkdirSync(logDir, { recursive: true });
const logFile = `${logDir}tiktok-${username}-${Date.now()}.log`;

const connection = new TikTokLiveConnection(username, {});
const counts = {};

const record = (type, data) => {
  counts[type] = (counts[type] ?? 0) + 1;
  const line = JSON.stringify({ type, data }, (key, value) => (typeof value === 'bigint' ? String(value) : value));
  appendFileSync(logFile, `${line}\n`);
};

const name = (data) => data.user?.uniqueId || data.user?.displayId || data.user?.nickname || '?';

const describe = {
  chat: (d) => d.comment ?? d.content,
  gift: (d) =>
    `${d.giftDetails?.giftName ?? d.giftId} coin=${d.giftDetails?.diamondCount} x${d.repeatCount} giftType=${d.giftDetails?.giftType} repeatEnd=${d.repeatEnd}`,
  follow: () => '',
  share: () => '',
  like: (d) => `+${d.likeCount ?? d.count} total=${d.totalLikeCount ?? d.total}`,
};

const events = {
  chat: WebcastEvent.CHAT,
  gift: WebcastEvent.GIFT,
  follow: WebcastEvent.FOLLOW,
  share: WebcastEvent.SHARE,
  like: WebcastEvent.LIKE,
};

for (const [type, event] of Object.entries(events)) {
  connection.on(event, (data) => {
    record(type, data);
    console.log(`[${type}] ${name(data)} ${describe[type](data)}`);
  });
}

const finish = async (reason) => {
  console.log(`\nSelesai (${reason}). Jumlah event:`, counts);
  console.log(`Data mentah: ${logFile}`);
  await connection.disconnect().catch(() => {});
  process.exit(0);
};

connection.on(ControlEvent.ERROR, ({ info, exception }) => console.error('[error]', info, exception?.message ?? ''));
connection.on(ControlEvent.DISCONNECTED, () => finish('koneksi terputus'));

try {
  const state = await connection.connect();
  console.log(`Tersambung ke @${username}, roomId ${state.roomId}. Mendengarkan ${seconds} detik.`);
  setTimeout(() => finish('waktu habis'), seconds * 1000);
  process.on('SIGINT', () => finish('dihentikan'));
} catch (error) {
  console.error(`Gagal tersambung ke @${username}: ${error.constructor.name}: ${error.message}`);
  process.exit(1);
}
