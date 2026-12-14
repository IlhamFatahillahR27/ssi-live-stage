// Putar ulang log event (logs/events-*.log) ke engine baru dan cetak effect yang dihasilkan.
// Untuk debugging: kenapa kendaraan tertentu tidak muncul, apakah traktir dihitung benar, dll.
// Pakai: node scripts/replay.js <file.log> [--realtime]
import { readFileSync } from 'node:fs';
import { Engine } from '../server/engine.js';

const file = process.argv[2];
const realtime = process.argv.includes('--realtime');
if (!file) {
  console.error('Pakai: node scripts/replay.js <file.log> [--realtime]');
  process.exit(1);
}

const events = readFileSync(file, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line));

const engine = new Engine({
  emitEffect: (effect) => console.log(`  -> ${effect.type}`, effect.user?.username ?? '', JSON.stringify(effect.data)),
});

let previous = events[0]?.t ?? 0;
for (const { t, ...event } of events) {
  if (realtime && t > previous) await new Promise((resolve) => setTimeout(resolve, t - previous));
  previous = t;
  console.log(`[${event.type}] ${event.username} ${event.value ?? ''}`);
  engine.handleEvent(event);
}

const { lanes } = engine.getState();
console.log(`\nSelesai: ${events.length} event. Reguler ${lanes.regular.visible.length} tampil, VVIP ${lanes.vvip.visible.length} tampil.`);
engine.dispose();
process.exit(0);
