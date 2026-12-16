// Putar ulang log event (logs/events-*.log) ke engine baru dan cetak effect yang dihasilkan.
// Untuk debugging: kenapa kendaraan atau pelanggan tertentu tidak muncul, apakah traktir dihitung benar, dll.
// Waktu engine mengikuti cap waktu di log (jam tiruan), jadi antrean, kursi, dan urutan Big Spender
// berjalan seperti saat siaran walaupun diputar seketika. `--realtime` menunggu sesuai jeda asli.
// Log Dinapos membawa produk dan tema; `--product` dan `--theme` menimpanya (atau untuk log tanpanya).
// Pakai: node scripts/replay.js <file.log> [--realtime] [--product dinapos] [--theme truck-cafe]
import { readFileSync } from 'node:fs';
import { Engine } from '../server/engine.js';

const [file, ...args] = process.argv.slice(2);
const realtime = args.includes('--realtime');
const option = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
if (!file || file.startsWith('--')) {
  console.error('Pakai: node scripts/replay.js <file.log> [--realtime] [--product dinapos] [--theme truck-cafe]');
  process.exit(1);
}
const forced = { product: option('product'), theme: option('theme') };

const events = readFileSync(file, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line));

// Jam tiruan: timer engine dijalankan berurutan saat waktu dimajukan.
let time = events[0]?.t ?? 0;
let nextId = 1;
const timers = new Map();
const schedule = (fn, ms) => {
  timers.set(nextId, { fn, at: time + ms });
  return nextId++;
};
const cancel = (id) => timers.delete(id);

async function advanceTo(target) {
  for (;;) {
    let due = null;
    for (const entry of timers) if (entry[1].at <= target && (!due || entry[1].at < due[1].at)) due = entry;
    const next = due ? due[1].at : target;
    if (realtime && next > time) await new Promise((resolve) => setTimeout(resolve, next - time));
    time = Math.max(time, next);
    if (!due) return;
    timers.delete(due[0]);
    due[1].fn();
  }
}

const engine = new Engine({
  emitEffect: (effect) => console.log(`  -> ${effect.type}`, effect.user?.username ?? '', JSON.stringify(effect.data)),
  queueOptions: { schedule, cancel, now: () => time },
});
if (forced.product || forced.theme) engine.applySetup(forced);

for (const { t, ...event } of events) {
  await advanceTo(t);
  if (event.type === 'setup') {
    engine.applySetup({ product: forced.product ?? event.product, theme: forced.theme ?? event.theme });
    console.log(`[setup] ${engine.product.id} ${engine.setup.theme}`);
    continue;
  }
  console.log(`[${event.type}] ${event.username} ${event.value ?? ''}`);
  engine.handleEvent(event);
}

// Beri waktu urutan Big Spender terakhir selesai.
await advanceTo(time + 10000);

const { lanes, dining } = engine.getState();
const count = ({ visible, waiting }) => visible.length + waiting;
const dineIn = dining ? `, area tunggu ${count(dining.waitingArea)}, duduk ${dining.seats.filter((seat) => seat.entry).length}` : '';
console.log(`\nSelesai: ${events.length} baris. Reguler ${count(lanes.regular)}, VVIP ${count(lanes.vvip)}${dineIn}.`);
engine.dispose();
process.exit(0);
