// Golden test PARIS (docs/dinapos/kontrak.md bagian 12): urutan `state:update`, `stage:effect`, dan
// `alert:operator` dari skenario terskrip harus sama persis dengan rekaman di server/golden/.
// Rekaman dibuat terhadap kode sebelum refactor Dinapos.
//
// Rekam ulang HANYA jika perilaku PARIS memang sengaja diubah:
//   PowerShell: $env:UPDATE_GOLDEN=1; npm test --prefix server; Remove-Item Env:UPDATE_GOLDEN

import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Engine } from './engine.js';

const GOLDEN_DIR = fileURLToPath(new URL('./golden/', import.meta.url));
const UPDATE = process.env.UPDATE_GOLDEN === '1';

// Penjadwal tiruan: waktu hanya maju lewat clock.advance().
class FakeClock {
  constructor() {
    this.time = 0;
    this.nextId = 1;
    this.timers = new Map();
  }

  schedule = (fn, ms) => {
    const id = this.nextId++;
    this.timers.set(id, { fn, at: this.time + ms });
    return id;
  };

  cancel = (id) => {
    this.timers.delete(id);
  };

  now = () => this.time;

  advance(ms) {
    const target = this.time + ms;
    for (;;) {
      const due = [...this.timers.entries()].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      this.timers.delete(due[0]);
      this.time = due[1].at;
      due[1].fn();
    }
    this.time = target;
  }
}

/** PRNG berbenih (mulberry32): warna, nama simulasi, dan kendaraan acak selalu sama. */
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Buang field tambahan Dinapos (kontrak bagian 12) supaya yang dibandingkan hanya bentuk PARIS. */
function stripAdditions(state) {
  const { flow, ...rest } = state;
  const { product, ...setup } = rest.setup;
  return { ...rest, setup };
}

function createRecorder() {
  const clock = new FakeClock();
  const log = [];
  const push = (kind, payload) => log.push([clock.time, kind, JSON.parse(JSON.stringify(payload))]);
  const engine = new Engine({
    emitState: (state) => push('state', stripAdditions(state)),
    emitEffect: (effect) => push('effect', effect),
    emitAlert: (alert) => push('alert', alert),
    queueOptions: { schedule: clock.schedule, cancel: clock.cancel, now: clock.now, random: seeded(7) },
  });
  push('state', stripAdditions(engine.getState()));

  const event = (type, n, value = null, extra = {}) =>
    engine.handleEvent({ type, userId: `v${n}`, username: `viewer_${n}`, avatarUrl: '', value, ...extra });

  return {
    engine,
    log,
    advance: (ms) => clock.advance(ms),
    /** Maju bertahap supaya seluruh siklus layanan terekam berikut waktunya. */
    drain: (ms = 60000) => clock.advance(ms),
    comment: (n, value, extra) => event('comment', n, value, extra),
    gift: (n, coins) => event('gift', n, coins),
    like: (n, count) => event('like', n, count),
    follow: (n) => event('follow', n),
    share: (n) => event('share', n),
  };
}

const serviceCycle = (gateMode) => (t) => {
  t.engine.applySetup({ username: '@akun_uji', gateMode });
  t.comment(1, '1', { avatarUrl: 'https://cdn.example/a.jpg' });
  t.comment(2, ' 2 ');
  t.comment(3, '3', { username: '🔥namayangpanjangsekali🔥' });
  t.comment(1, '2'); // duplikat diabaikan
  t.comment(4, '4'); // bukan menu: pejalan kaki
  t.advance(1000);
  t.advance(2500);
  for (let n = 5; n <= 13; n += 1) t.comment(n, String((n % 3) + 1));
  t.engine.simulate({ kind: 'comment', value: '1' });
  t.drain();
};

const SCENARIOS = {
  'paris-manless': serviceCycle('manless'),
  'paris-operator': serviceCycle('operator'),

  'paris-vvip': (t) => {
    for (let n = 1; n <= 4; n += 1) t.comment(n, '1');
    t.engine.simulate({ kind: 'gift', value: { coins: 30, userId: 'v3' } }); // antre: traktir di depannya
    t.gift(10, 25); // penonton baru langsung VVIP
    t.gift(11, 20);
    t.gift(12, 20); // jalur VVIP penuh
    t.gift(1, 25); // pengirim sudah di gate
    t.advance(2000);
    t.drain();
  },

  'paris-batch': (t) => {
    for (let n = 1; n <= 9; n += 1) t.comment(n, String((n % 3) + 1));
    t.advance(1500); // kendaraan terdepan sedang bayar
    t.gift(20, 100);
    t.advance(500);
    t.gift(21, 500);
    t.drain();
  },

  'paris-akumulasi': (t) => {
    t.gift(1, 5); // belum antre: masuk antrean dan tip
    t.gift(1, 5);
    t.gift(1, 15); // akumulasi 25: VVIP
    t.gift(1, 15); // sudah VVIP pada siklus ini: tip
    t.gift(1, 70); // satu gift >= 20 dan menembus 100: traktir
    t.gift(1, 5); // siklus baru
    t.comment(2, '2');
    t.gift(2, 1);
    t.gift(2, 19);
    t.gift(3, 99);
    t.gift(3, 1);
    t.drain();
  },

  'paris-event': (t) => {
    t.follow(1);
    t.follow(1);
    t.follow(2);
    t.share(1);
    t.engine.simulate({ kind: 'follow' });
    t.engine.simulate({ kind: 'share' });
    t.like(1, 120);
    t.comment(3, '1');
    t.like(2, 400); // fever mulai
    t.like(2, 400); // diabaikan selama fever
    t.comment(4, '2');
    t.comment(5, '3');
    t.advance(5000);
    t.comment(6, '1');
    t.advance(20000); // fever selesai
    t.like(1, 10);
    t.drain(20000);
  },

  'paris-idle': (t) => {
    t.advance(30000); // NPC dan pengumuman pertama
    t.advance(100000);
    t.comment(1, '1'); // interaksi menghentikan idle
    t.advance(29000);
    t.comment(2, 'halo'); // komentar bebas tidak menunda idle
    t.advance(1000);
    t.engine.override({ action: 'set_npc', value: false });
    t.engine.applySetup({ theme: 'rumah-sakit' });
    t.advance(100000);
    t.engine.override({ action: 'set_npc', value: true });
    t.advance(25000);
  },

  'paris-moderasi': (t) => {
    t.comment(1, 'Halo semuanya');
    t.engine.override({ action: 'set_chat_tts', value: true });
    t.comment(2, 'seru banget parkirannya ya kak, semangat terus pokoknya');
    t.comment(2, 'terlalu cepat');
    t.engine.override({ action: 'set_chat_cooldown', value: 15 });
    t.advance(15000);
    t.comment(2, 'boleh lagi');
    t.comment(3, 'daftar slot gacor cek bio');
    t.comment(3, 'daftar slot gacor lagi');
    t.comment(4, '🔥');
    t.comment(5, '1');
    t.comment(6, '2');
    t.comment(7, '3');
    t.engine.override({ action: 'block_user', value: 'v5' });
    t.engine.override({ action: 'block_user', value: 'v7' });
    t.comment(5, '1');
    t.gift(7, 100);
    t.like(5, 30);
    t.engine.override({ action: 'set_mute', value: true });
    t.engine.override({ action: 'set_tts', value: false });
    t.comment(8, 'halo juga');
    t.engine.override({ action: 'clear_queue' });
    t.drain(20000);
  },

  'paris-setup': (t) => {
    t.comment(1, '1');
    t.comment(2, '2');
    t.engine.applySetup({ username: '  @akun_uji ', theme: 'kampus', gateMode: 'operator' });
    t.engine.applySetup({ username: 5, theme: 'luar-angkasa', gateMode: 'drive-thru' });
    t.drain(10000);
    for (let n = 100; n <= 152; n += 1) t.comment(n, '1'); // alert queue_overload
    t.engine.override({ action: 'clear_queue' });
  },
};

const serialize = (log) => `[\n${log.map((line) => JSON.stringify(line)).join(',\n')}\n]\n`;

describe('golden PARIS', () => {
  for (const [name, scenario] of Object.entries(SCENARIOS)) {
    it(name, () => {
      const recorder = createRecorder();
      scenario(recorder);
      recorder.engine.dispose();

      const file = `${GOLDEN_DIR}${name}.json`;
      if (UPDATE) {
        mkdirSync(GOLDEN_DIR, { recursive: true });
        writeFileSync(file, serialize(recorder.log));
      }
      assert.ok(existsSync(file), `Rekaman ${name}.json belum ada.`);
      const golden = JSON.parse(readFileSync(file, 'utf8'));
      // Dibandingkan per baris supaya pesan gagal menunjuk langkah pertama yang berbeda.
      golden.forEach((line, index) => assert.deepEqual(recorder.log[index], line, `${name}: beda pada langkah ${index}`));
      assert.equal(recorder.log.length, golden.length, `${name}: jumlah langkah berbeda`);
    });
  }
});

describe('fixture PARIS', () => {
  const fixture = (name) => JSON.parse(readFileSync(new URL(`../shared/fixtures/${name}.json`, import.meta.url), 'utf8'));
  const recorded = Object.keys(SCENARIOS).flatMap((name) => JSON.parse(readFileSync(`${GOLDEN_DIR}${name}.json`, 'utf8')));
  const keys = (value) => Object.keys(value).sort();

  it('state-update.json sebentuk dengan yang dikeluarkan engine', () => {
    const data = fixture('state-update');
    const states = recorded.filter(([, kind]) => kind === 'state').map(([, , state]) => state);
    const entry = states.flatMap((state) => state.lanes.regular.visible)[0];
    assert.deepEqual(keys(data), keys(states[0]));
    assert.deepEqual(keys(data.setup), keys(states[0].setup));
    for (const item of [...data.lanes.regular.visible, ...data.lanes.vvip.visible]) assert.deepEqual(keys(item), keys(entry));
  });

  it('stage-effects.json sebentuk dengan yang dikeluarkan engine', () => {
    for (const [, kind, effect] of recorded) {
      if (kind !== 'effect') continue;
      const sample = fixture('stage-effects')[effect.type];
      assert.ok(sample, effect.type);
      assert.deepEqual(keys(sample), keys(effect), effect.type);
      assert.deepEqual(keys(sample.data), keys(effect.data), effect.type);
    }
  });
});
