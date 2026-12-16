// Simulasi beban untuk Tahap 4: banjir komentar, gift beruntun, like massal, dan soak test.
// Script bertindak sebagai panel kontrol (mengirim control:simulate) dan sebagai stage tiruan
// (menerima state:update dan stage:effect), jadi beban yang diuji sama dengan siaran sungguhan.
//
// Pakai:
//   node scripts/loadtest.js burst [--url http://localhost:3001]
//   node scripts/loadtest.js soak --hours 4 [--rate 5] [--stages 2] [--url https://sub.domain]
//   node scripts/loadtest.js burst --product dinapos [--theme truck-cafe]
//
// Opsi:
//   --url       alamat server (default http://localhost:3001; subdomain online juga bisa)
//   --product   paris (default) atau dinapos. Script mengirim control:setup, jadi antrean aktif diganti.
//   --theme     tema Dinapos (default truck-cafe)
//   --stages    jumlah stage tiruan yang tersambung (default 1)
//   --hours     lama soak (default 4)  --minutes  alternatif untuk uji singkat
//   --rate      rata-rata event per detik pada soak (default 5)
//   --sample    selang cetak ringkasan soak dalam detik (default 60)
//
// Memori server dibaca dari GET /api/health, jadi server harus versi terbaru. Server tidak perlu
// berjalan di mesin yang sama dengan script ini.

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { EFFECTS, EVENTS, OVERRIDE_ACTIONS, ROLES, SIMULATE_KINDS, THEMES } from '../shared/events.js';
import { DINAPOS } from '../shared/products/index.js';

// socket.io-client terpasang di server/ (devDependency), bukan di root.
const require = createRequire(fileURLToPath(new URL('../server/package.json', import.meta.url)));
const { io } = require('socket.io-client');

const [mode = 'help', ...rest] = process.argv.slice(2);
const options = Object.fromEntries(
  rest.flatMap((arg, i) => (arg.startsWith('--') ? [[arg.slice(2), rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[i + 1] : 'true']] : [])),
);
const URL_BASE = (options.url ?? 'http://localhost:3001').replace(/\/$/, '');
const STAGES = Math.max(0, Number(options.stages ?? 1));
const PRODUCT = options.product ?? 'paris';
const DINE = PRODUCT === DINAPOS.id;
const THEME = options.theme ?? THEMES.TRUCK_CAFE;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

if (!['burst', 'soak'].includes(mode) || !['paris', 'dinapos'].includes(PRODUCT) || (DINE && !DINAPOS.themes[THEME])) {
  console.log('Pakai: node scripts/loadtest.js <burst|soak> [--product dinapos] [--theme ...] [--url ...] [--stages N] [--hours H | --minutes M] [--rate R]');
  process.exit(mode === 'help' ? 0 : 1);
}

// ---- Metrik ----

const metrics = { sent: 0, stateUpdates: 0, stateBytes: 0, effects: 0, effectTypes: new Map(), alerts: new Map(), disconnects: 0, reconnects: 0 };
const stageLag = []; // selang antar state:update yang diterima stage tiruan pertama (ms)
let lastStateAt = 0;
let lastQueue = { regular: [], vvip: [] };

function connect(role) {
  const socket = io(URL_BASE, { auth: { role }, reconnection: true });
  socket.on('disconnect', () => {
    metrics.disconnects += 1;
    console.log(`  ! ${role} terputus`);
  });
  socket.io.on('reconnect', () => {
    metrics.reconnects += 1;
  });
  return new Promise((resolve, reject) => {
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', (error) => reject(new Error(`Gagal tersambung ke ${URL_BASE}: ${error.message}`)));
  });
}

async function health() {
  try {
    const response = await fetch(`${URL_BASE}/api/health`);
    return await response.json();
  } catch {
    return null;
  }
}

// ---- Pengirim event ----

let control;
const send = (kind, value) => {
  control.emit(EVENTS.CONTROL_SIMULATE, value === undefined ? { kind } : { kind, value });
  metrics.sent += 1;
};
const FREE_CHATS = [
  'halo kak', 'salam dari bandung', 'live nya seru', 'pertama!', 'ini bot ya?', 'wkwk lucu banget',
  'semangat terus kak', 'mampir dari fyp', 'keren animasinya', 'gas terus',
];
/** Komentar menu: PARIS 1-3, Dinapos nomor mana pun dari tema, sepertiganya takeaway. */
const menuComment = () => {
  if (!DINE) return pick(['1', '2', '3']);
  const { no } = pick(DINAPOS.themes[THEME].menu);
  return Math.random() < 0.33 ? `${no} ${pick(DINAPOS.ordering.takeawayWords)}` : String(no);
};
const comment = () => send(SIMULATE_KINDS.COMMENT, Math.random() < 0.7 ? menuComment() : pick(FREE_CHATS));
const like = () => send(SIMULATE_KINDS.LIKE, 1 + Math.floor(Math.random() * 15));
const gift = (coins, userId) => send(SIMULATE_KINDS.GIFT, userId ? { coins, userId } : { coins });
const GIFT_COINS = [1, 1, 5, 10, 20, 99, 500];

/** Satu event acak dengan proporsi mirip siaran: like paling banyak, lalu komentar, gift jarang. */
function randomEvent() {
  const roll = Math.random();
  if (roll < 0.4) like();
  else if (roll < 0.8) comment();
  else if (roll < 0.9) send(SIMULATE_KINDS.FOLLOW);
  else if (roll < 0.95) send(SIMULATE_KINDS.SHARE);
  else gift(pick(GIFT_COINS), pick(lastQueue.regular)?.userId);
}

// ---- Laporan ----

const percentile = (values, p) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
};

function summary(title, extra = '') {
  const alerts = [...metrics.alerts].map(([code, count]) => `${code}=${count}`).join(' ') || '-';
  console.log(
    `${title} sent=${metrics.sent} state=${metrics.stateUpdates} (${(metrics.stateBytes / 1024 / 1024).toFixed(1)} MB) ` +
      `effect=${metrics.effects} alert[${alerts}] putus=${metrics.disconnects} selang-state p95=${Math.round(percentile(stageLag, 95))}ms ${extra}`,
  );
}

// ---- Skenario burst ----

async function runBurst() {
  const wave = async (name, count, intervalMs, fn) => {
    console.log(`\n[${name}] ${count} event, selang ${intervalMs} ms`);
    const before = await health();
    for (let i = 0; i < count; i += 1) {
      fn(i);
      if (intervalMs) await sleep(intervalMs);
    }
    await sleep(2000); // beri waktu server menguras antrean broadcast
    const after = await health();
    summary(`  ${name}:`, `rss ${before?.memory?.rssMB ?? '?'} -> ${after?.memory?.rssMB ?? '?'} MB`);
  };

  await wave('banjir komentar 300 (menu + chat bebas)', 300, 20, comment);
  await wave('gift beruntun 100 (pengirim sama berulang)', 100, 30, (i) => gift(i % 10 === 0 ? 99 : 5, lastQueue.regular[0]?.userId));
  // Urutan Big Spender berjalan satu per satu; sisanya ditahan server lalu dibuang oleh Clear Queue.
  if (DINE) await wave('Big Spender berulang 40', 40, 250, (i) => gift(100, i % 2 ? pick(lastQueue.regular)?.userId : undefined));
  await wave('like massal 2000', 2000, 5, like);
  await wave('campuran puncak 1000 tanpa jeda', 1000, 0, randomEvent);

  if (DINE) {
    const counts = [...metrics.effectTypes].map(([type, count]) => `${type}=${count}`).join(' ');
    console.log(`\nEffect diterima: ${counts}`);
  }

  console.log('\nMembersihkan antrean.');
  control.emit(EVENTS.CONTROL_OVERRIDE, { action: OVERRIDE_ACTIONS.CLEAR_QUEUE });
  await sleep(1000);
  summary('\nTotal burst:');
  if (DINE && !metrics.effectTypes.has(EFFECTS.BATCH_TREAT)) console.log('PERINGATAN: tidak ada batch_treat yang diterima.');
}

// ---- Skenario soak ----

async function runSoak() {
  const durationMs = options.minutes ? Number(options.minutes) * 60_000 : Number(options.hours ?? 4) * 3_600_000;
  const rate = Number(options.rate ?? 5);
  const sampleMs = Number(options.sample ?? 60) * 1000;
  console.log(`Soak ${Math.round(durationMs / 60_000)} menit, ${rate} event/detik, ${STAGES} stage tiruan.`);
  console.log('Waktu          rss(MB)  heap(MB)  antrean   state  effect  putus');

  const startedAt = Date.now();
  const samples = [];
  let nextSample = startedAt + sampleMs;
  let queueClearedAt = startedAt;
  const tick = 100;

  while (Date.now() - startedAt < durationMs) {
    // Jumlah event per tick mengikuti Poisson sederhana supaya tidak terlalu rata.
    let count = 0;
    for (let budget = (rate * tick) / 1000; budget > 0; budget -= 1) {
      if (Math.random() < Math.min(1, budget)) count += 1;
    }
    for (let i = 0; i < count; i += 1) randomEvent();

    // Siaran sungguhan sesekali dibersihkan operator. Tanpa ini antrean tumbuh tanpa batas.
    if (Date.now() - queueClearedAt > 15 * 60_000) {
      control.emit(EVENTS.CONTROL_OVERRIDE, { action: OVERRIDE_ACTIONS.CLEAR_QUEUE });
      queueClearedAt = Date.now();
    }

    if (Date.now() >= nextSample) {
      const info = await health();
      const elapsed = Math.round(((Date.now() - startedAt) / 60_000) * 10) / 10;
      if (info) samples.push({ minute: elapsed, rss: info.memory.rssMB, heap: info.memory.heapUsedMB });
      const queue = lastQueue.regular.length + lastQueue.vvip.length;
      console.log(
        `+${String(elapsed).padStart(6)} menit  ${String(info?.memory?.rssMB ?? '?').padStart(7)}  ${String(info?.memory?.heapUsedMB ?? '?').padStart(8)}  ${String(queue).padStart(7)}  ${String(metrics.stateUpdates).padStart(6)}  ${String(metrics.effects).padStart(6)}  ${String(metrics.disconnects).padStart(5)}`,
      );
      nextSample += sampleMs;
    }
    await sleep(tick);
  }

  console.log('');
  summary('Total soak:');
  const verdict = judgeSoak(samples);
  console.log(verdict.lines.join('\n'));
  process.exitCode = verdict.ok ? 0 : 1;
}

/** Lulus jika tidak ada disconnect dan memori server tidak terus naik setelah pemanasan. */
function judgeSoak(samples) {
  const lines = [];
  let ok = true;
  if (metrics.disconnects > 0) {
    ok = false;
    lines.push(`GAGAL: ${metrics.disconnects} kali socket terputus.`);
  }
  if (samples.length < 6) {
    lines.push('Catatan: sampel memori kurang dari 6, tren tidak bisa dinilai.');
  } else {
    // Bandingkan rata-rata heap seperempat awal (setelah dibuang pemanasan 10%) dengan seperempat akhir.
    const warm = samples.slice(Math.floor(samples.length * 0.1));
    const quarter = Math.max(1, Math.floor(warm.length / 4));
    const mean = (rows) => rows.reduce((sum, row) => sum + row.heap, 0) / rows.length;
    const early = mean(warm.slice(0, quarter));
    const late = mean(warm.slice(-quarter));
    const growth = ((late - early) / early) * 100;
    const peakRss = Math.max(...samples.map((row) => row.rss));
    lines.push(`Heap server: ${early.toFixed(1)} MB (awal) -> ${late.toFixed(1)} MB (akhir), ${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%. Puncak rss ${peakRss} MB.`);
    if (growth > 25) {
      ok = false;
      lines.push('GAGAL: heap naik lebih dari 25% setelah pemanasan, curiga kebocoran memori.');
    }
  }
  lines.push(ok ? 'LULUS' : 'TIDAK LULUS');
  return { ok, lines };
}

// ---- Main ----

try {
  const info = await health();
  if (!info) throw new Error(`Server tidak menjawab di ${URL_BASE}/api/health`);
  console.log(`Server ${URL_BASE} aktif, uptime ${info.uptimeSec ?? '?'} dtk, rss ${info.memory?.rssMB ?? '?'} MB.`);

  control = await connect(ROLES.CONTROL);
  control.on(EVENTS.STATE_UPDATE, (state) => {
    lastQueue = { regular: state.lanes.regular.visible, vvip: state.lanes.vvip.visible };
  });
  control.on(EVENTS.ALERT_OPERATOR, (alert) => metrics.alerts.set(alert.code, (metrics.alerts.get(alert.code) ?? 0) + 1));

  const stages = await Promise.all(Array.from({ length: STAGES }, () => connect(ROLES.STAGE)));
  stages.forEach((stage, index) => {
    stage.on(EVENTS.STATE_UPDATE, (state) => {
      if (index !== 0) return;
      const now = Date.now();
      if (lastStateAt) stageLag.push(now - lastStateAt);
      lastStateAt = now;
      metrics.stateUpdates += 1;
      metrics.stateBytes += JSON.stringify(state).length;
    });
    stage.on(EVENTS.STAGE_EFFECT, ({ type }) => {
      if (index !== 0) return;
      metrics.effects += 1;
      metrics.effectTypes.set(type, (metrics.effectTypes.get(type) ?? 0) + 1);
    });
  });
  await sleep(500);

  // Mulai dari produk yang diuji dan kondisi bersih.
  control.emit(EVENTS.CONTROL_SETUP, DINE ? { product: PRODUCT, theme: THEME } : { product: PRODUCT });
  control.emit(EVENTS.CONTROL_OVERRIDE, { action: OVERRIDE_ACTIONS.CLEAR_QUEUE });

  if (mode === 'burst') await runBurst();
  else await runSoak();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

process.exit(process.exitCode ?? 0);
