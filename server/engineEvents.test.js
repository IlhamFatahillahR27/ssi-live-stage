import assert from 'node:assert/strict';
import { beforeEach, afterEach, describe, it } from 'node:test';
import { PARIS } from '../shared/products.js';
import { Engine } from './engine.js';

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

const { likeTarget, fever, idle, queueOverload } = PARIS.rules;
const types = (effects) => effects.map((effect) => effect.type);

describe('Engine: event global, idle, dan alert', () => {
  let clock;
  let effects;
  let alerts;
  let states;
  let engine;

  const create = () => {
    clock = new FakeClock();
    effects = [];
    alerts = [];
    states = [];
    engine = new Engine({
      emitEffect: (effect) => effects.push(effect),
      emitAlert: (alert) => alerts.push(alert),
      emitState: (state) => states.push(state),
      queueOptions: { schedule: clock.schedule, cancel: clock.cancel, now: clock.now, random: () => 0 },
    });
  };
  const viewer = (n, type, value = null) => ({ type, userId: `v${n}`, username: `viewer${n}`, avatarUrl: '', value });

  beforeEach(create);
  afterEach(() => engine.dispose());

  describe('follow', () => {
    it('dihitung satu kali per user per sesi', () => {
      engine.handleEvent(viewer(1, 'follow'));
      engine.handleEvent(viewer(1, 'follow'));
      engine.handleEvent(viewer(2, 'follow'));
      assert.deepEqual(effects.map((effect) => effect.user.username), ['viewer1', 'viewer2']);
    });

    it('sambungan baru memulai sesi baru', async () => {
      const calls = [];
      engine.dispose();
      engine = new Engine({
        emitEffect: (effect) => effects.push(effect),
        createTikTok: () => ({ status: 'disconnected', connect: async (name) => calls.push(name), disconnect: async () => {} }),
      });
      engine.applySetup({ username: 'akun_uji' });
      engine.handleEvent(viewer(1, 'follow'));
      await engine.connectTikTok();
      engine.handleEvent(viewer(1, 'follow'));
      assert.equal(effects.length, 2);
    });
  });

  describe('Fever Mode', () => {
    it('like terkumpul di state dan belum memicu fever sebelum target', () => {
      engine.handleEvent(viewer(1, 'like', 120));
      engine.handleEvent(viewer(2, 'like', 30));
      assert.deepEqual(engine.getState().fever, { active: false, likes: 150, target: likeTarget, endsAt: null });
      assert.deepEqual(effects, []);
    });

    it('target tercapai: fever_start, lalu fever_end setelah durasi', () => {
      engine.handleEvent(viewer(1, 'like', likeTarget));
      assert.deepEqual(types(effects), ['fever_start']);
      assert.deepEqual(effects[0], { type: 'fever_start', data: { endsAt: fever.durationMs } });
      assert.deepEqual(engine.getState().fever, { active: true, likes: likeTarget, target: likeTarget, endsAt: fever.durationMs });

      clock.advance(fever.durationMs - 1);
      assert.equal(engine.getState().fever.active, true);
      clock.advance(1);
      assert.deepEqual(types(effects), ['fever_start', 'fever_end']);
      assert.deepEqual(engine.getState().fever, { active: false, likes: 0, target: likeTarget, endsAt: null });
    });

    it('like selama fever tidak memicu fever bertumpuk dan tidak dihitung', () => {
      engine.handleEvent(viewer(1, 'like', likeTarget));
      engine.handleEvent(viewer(2, 'like', likeTarget * 2));
      clock.advance(fever.durationMs);
      assert.deepEqual(types(effects), ['fever_start', 'fever_end']);
      assert.equal(engine.getState().fever.likes, 0);
    });

    it('setelah fever selesai, like bisa mengisi bar lagi sampai fever berikutnya', () => {
      engine.handleEvent(viewer(1, 'like', likeTarget));
      clock.advance(fever.durationMs);
      engine.handleEvent(viewer(1, 'like', likeTarget));
      assert.deepEqual(types(effects), ['fever_start', 'fever_end', 'fever_start']);
    });

    it('layanan dipercepat selama fever dan kembali normal setelahnya', () => {
      const { at_gate: gateMs } = PARIS.rules.serviceMs.manless;
      const phase = () => engine.getState().lanes.regular.visible[0]?.phase;
      const fast = Math.round(gateMs * fever.serviceMultiplier);

      engine.handleEvent(viewer(1, 'like', likeTarget));
      engine.handleEvent(viewer(2, 'comment', '1'));
      clock.advance(fast - 1);
      assert.equal(phase(), 'at_gate');
      clock.advance(1);
      assert.equal(phase(), 'paying');

      clock.advance(fever.durationMs);
      engine.override({ action: 'clear_queue' });
      engine.handleEvent(viewer(3, 'comment', '1'));
      clock.advance(fast); // lama fever tidak lagi berlaku
      assert.equal(phase(), 'at_gate');
      clock.advance(gateMs - fast);
      assert.equal(phase(), 'paying');
    });
  });

  describe('NPC dan pengumuman idle', () => {
    it('tidak ada apa pun sebelum 30 detik tanpa interaksi', () => {
      clock.advance(idle.afterMs - 1);
      assert.equal(engine.queue.size, 0);
      assert.deepEqual(effects, []);
    });

    it('setelah idle: NPC masuk dengan isNpc dan pengumuman pertama dikirim', () => {
      clock.advance(idle.afterMs);
      const [npc] = engine.getState().lanes.regular.visible;
      assert.equal(npc.isNpc, true);
      assert.equal(npc.username, PARIS.npcNames[0]);
      assert.equal(npc.avatarUrl, '');
      assert.deepEqual(effects, [{ type: 'announcement', data: { text: PARIS.themes.ruko.announcements[0] } }]);
    });

    it('pengumuman bergilir mengikuti tema yang sedang aktif', () => {
      engine.applySetup({ theme: 'rumah-sakit' });
      clock.advance(idle.afterMs + idle.announcementEveryMs * 2);
      const texts = effects.map((effect) => effect.data.text);
      assert.deepEqual(texts, PARIS.themes['rumah-sakit'].announcements.slice(0, 3));
    });

    it('interaksi nyata menghentikan NPC dan pengumuman, hitungan idle mulai lagi', () => {
      clock.advance(idle.afterMs);
      const announced = effects.length;
      engine.handleEvent(viewer(1, 'comment', '1'));
      clock.advance(idle.afterMs - 1);
      assert.equal(effects.length, announced + 1); // hanya join milik penonton
      clock.advance(1);
      assert.equal(effects.at(-1).type, 'announcement');
    });

    it('komentar non-menu dan NPC sendiri tidak menunda idle', () => {
      clock.advance(idle.afterMs - 1000);
      engine.handleEvent(viewer(1, 'comment', 'halo'));
      clock.advance(1000);
      assert.equal(engine.getState().lanes.regular.visible[0].isNpc, true);
    });

    it('NPC berkala tanpa menumpuk, dan tidak pernah antre di belakang penonton asli', () => {
      clock.advance(idle.afterMs);
      clock.advance(idle.npcEveryMs * 2);
      assert.ok(engine.npcCount >= 2);
      assert.ok(engine.queue.lanes.regular.entries.length <= 1);

      // Ada penonton asli di jalur: NPC tidak ditambahkan.
      engine.handleEvent(viewer(1, 'comment', '1'));
      const count = engine.npcCount;
      clock.advance(idle.npcEveryMs - 1);
      assert.equal(engine.npcCount, count);
    });

    it('toggle NPC mati: tidak ada NPC, pengumuman tetap jalan', () => {
      engine.override({ action: 'set_npc', value: false });
      clock.advance(idle.afterMs + idle.npcEveryMs * 3);
      assert.equal(engine.npcCount, 0);
      assert.equal(types(effects)[0], 'announcement');
      engine.override({ action: 'set_npc', value: true });
      clock.advance(idle.npcEveryMs);
      assert.equal(engine.npcCount, 1);
    });
  });

  describe('control:override', () => {
    it('set_mute dan set_npc masuk ke state dan dipancarkan', () => {
      engine.override({ action: 'set_mute', value: true });
      engine.override({ action: 'set_npc', value: false });
      const state = states.at(-1);
      assert.equal(state.muted, true);
      assert.equal(state.npcEnabled, false);
      engine.override({ action: 'set_mute', value: false });
      assert.equal(engine.getState().muted, false);
    });

    it('clear_queue mengosongkan kedua jalur', () => {
      for (let n = 1; n <= 4; n += 1) engine.handleEvent(viewer(n, 'comment', '1'));
      engine.handleEvent(viewer(9, 'gift', PARIS.rules.coins.vvipMin));
      assert.equal(engine.queue.size, 5);
      engine.override({ action: 'clear_queue' });
      const { lanes } = states.at(-1);
      assert.deepEqual(lanes.regular, { visible: [], waiting: 0 });
      assert.deepEqual(lanes.vvip, { visible: [], waiting: 0 });
    });

    it('aksi dan nilai tidak valid diabaikan', () => {
      const before = states.length;
      for (const payload of [null, {}, { action: 'nope' }, { action: 'set_mute', value: 'ya' }, { action: 'set_npc' }]) {
        engine.override(payload);
      }
      assert.equal(states.length, before);
      assert.equal(engine.getState().muted, false);
      assert.equal(engine.getState().npcEnabled, true);
    });
  });

  describe('ganti tema dan mode gate tanpa restart', () => {
    it('antrean tetap, phase berikutnya memakai mode gate baru', () => {
      engine.handleEvent(viewer(1, 'comment', '1'));
      engine.handleEvent(viewer(2, 'comment', '2'));
      engine.applySetup({ theme: 'kampus', gateMode: 'operator' });
      const state = engine.getState();
      assert.deepEqual([state.setup.theme, state.setup.gateMode], ['kampus', 'operator']);
      assert.equal(state.lanes.regular.visible.length, 2);

      clock.advance(PARIS.rules.serviceMs.manless.at_gate); // phase at_gate dijadwalkan dengan mode lama
      assert.equal(engine.getState().lanes.regular.visible[0].phase, 'paying');
      clock.advance(PARIS.rules.serviceMs.operator.paying - 1);
      assert.equal(engine.getState().lanes.regular.visible[0].phase, 'paying');
      clock.advance(1);
      assert.equal(engine.getState().lanes.regular.visible[0].phase, 'exiting');
    });
  });

  describe('alert queue_overload', () => {
    const fill = (count, from = 1) => {
      for (let n = from; n < from + count; n += 1) engine.handleEvent(viewer(n, 'comment', '1'));
    };

    it('berbunyi sekali saat melewati batas, bukan saat tepat di batas', () => {
      fill(queueOverload);
      assert.deepEqual(alerts, []);
      fill(1, queueOverload + 1);
      assert.equal(alerts.length, 1);
      assert.equal(alerts[0].code, 'queue_overload');
      assert.match(alerts[0].message, new RegExp(String(queueOverload + 1)));
      fill(5, queueOverload + 2);
      assert.equal(alerts.length, 1);
    });

    it('bisa berbunyi lagi setelah antrean turun jauh di bawah batas', () => {
      fill(queueOverload + 1);
      engine.override({ action: 'clear_queue' });
      fill(queueOverload + 1, 1000);
      assert.equal(alerts.length, 2);
    });
  });
});
