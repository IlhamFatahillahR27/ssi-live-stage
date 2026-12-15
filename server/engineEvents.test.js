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

const { likeTarget, fever, idle, queueOverload, chatWalker } = PARIS.rules;
const walkerCooldown = chatWalker.perUserCooldownMs;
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

    it('sambungan baru mengosongkan akumulasi gift', async () => {
      engine.dispose();
      engine = new Engine({
        emitEffect: (effect) => effects.push(effect),
        queueOptions: { schedule: clock.schedule, cancel: clock.cancel, now: clock.now, random: () => 0 },
        createTikTok: () => ({ status: 'disconnected', connect: async () => {}, disconnect: async () => {} }),
      });
      engine.applySetup({ username: 'akun_uji' });
      engine.handleEvent(viewer(1, 'gift', 15));
      await engine.connectTikTok();
      engine.handleEvent(viewer(1, 'gift', 15));
      assert.deepEqual(types(effects), ['join', 'tip', 'tip']);
    });
  });

  describe('teks pengumuman', () => {
    it('setiap tema punya minimal 8 variasi unik', () => {
      for (const theme of Object.values(PARIS.themes)) {
        assert.ok(theme.announcements.length >= 8, theme.label);
        assert.equal(new Set(theme.announcements).size, theme.announcements.length, theme.label);
      }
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

  describe('komentar bebas (chat_walker)', () => {
    const chat = (n, text) => engine.handleEvent(viewer(n, 'comment', text));
    const walkers = () => effects.filter((effect) => effect.type === 'chat_walker');

    it('jalur kosong: komentar jadi pejalan kaki, speak mati selama TTS chat belum diizinkan', () => {
      chat(1, 'Wah seru banget parkirannya!');
      assert.equal(walkers().length, 1);
      assert.deepEqual(walkers()[0], {
        type: 'chat_walker',
        user: { username: 'viewer1', avatarUrl: '' },
        data: { text: 'Wah seru banget parkirannya!', speak: false },
      });
    });

    it('speak menyala hanya jika TTS dan TTS chat sama-sama aktif dan teksnya bersih', () => {
      engine.override({ action: 'set_chat_tts', value: true });
      chat(1, 'Halo semuanya');
      assert.equal(walkers().at(-1).data.speak, true);

      chat(2, 'haaaaaaai'); // spam huruf: tampil, tapi tidak dibacakan
      assert.equal(walkers().at(-1).data.speak, false);

      engine.override({ action: 'set_tts', value: false });
      chat(3, 'Halo lagi');
      assert.equal(walkers().at(-1).data.speak, false);
    });

    it('teks dipotong ke batas', () => {
      chat(1, 'ini komentar panjang sekali sampai lewat batas karakter di stage');
      assert.ok(Array.from(walkers()[0].data.text).length <= chatWalker.maxLength);
    });

    it('cooldown per user: user yang sama menunggu, user lain tidak ditahan', () => {
      chat(1, 'komentar pertama');
      chat(2, 'user lain langsung lolos');
      chat(3, 'user ketiga juga');
      chat(1, 'user pertama terlalu cepat');
      assert.deepEqual(walkers().map((w) => w.user.username), ['viewer1', 'viewer2', 'viewer3']);
      clock.advance(walkerCooldown - 1);
      chat(1, 'masih belum');
      assert.equal(walkers().length, 3);
      clock.advance(1);
      chat(1, 'sekarang boleh');
      assert.equal(walkers().length, 4);
    });

    it('cooldown bisa diatur operator: state ikut berubah dan nilai tidak valid diabaikan', () => {
      assert.equal(engine.getState().chatCooldownSec, walkerCooldown / 1000);
      for (const value of [-1, 601, 1.5, '30', null, NaN]) {
        engine.override({ action: 'set_chat_cooldown', value });
        assert.equal(engine.getState().chatCooldownSec, walkerCooldown / 1000);
      }
      engine.override({ action: 'set_chat_cooldown', value: 15 });
      assert.equal(engine.getState().chatCooldownSec, 15);
      assert.equal(states.at(-1).chatCooldownSec, 15);
      chat(1, 'pertama');
      clock.advance(14999);
      chat(1, 'terlalu cepat');
      assert.equal(walkers().length, 1);
      clock.advance(1);
      chat(1, 'boleh lagi');
      assert.equal(walkers().length, 2);
    });

    it('cooldown 0 = tanpa batas per user', () => {
      engine.override({ action: 'set_chat_cooldown', value: 0 });
      chat(1, 'satu');
      chat(1, 'dua');
      chat(1, 'tiga');
      assert.equal(walkers().length, 3);
    });

    it('tetap dikirim saat ada kendaraan di jalur, tanpa TTS', () => {
      engine.override({ action: 'set_chat_tts', value: true });
      engine.handleEvent(viewer(9, 'comment', '1'));
      chat(1, 'halo semua');
      assert.equal(walkers().length, 1);
      assert.equal(walkers()[0].data.speak, false);
      engine.handleEvent(viewer(8, 'gift', PARIS.rules.coins.vvipMin));
      engine.override({ action: 'clear_queue' });
      engine.handleEvent(viewer(7, 'gift', PARIS.rules.coins.vvipMin));
      chat(2, 'halo juga');
      assert.equal(walkers().length, 2);
      assert.equal(walkers()[1].data.speak, false);
    });

    it('komentar bebas tidak menunda idle dan tidak dicatat sebagai interaksi', () => {
      clock.advance(idle.afterMs - 1000);
      chat(1, 'halo');
      clock.advance(1000);
      assert.equal(engine.getState().lanes.regular.visible[0].isNpc, true);
    });

    it('judol/promosi tidak jadi pejalan kaki, operator menerima suspicious_chat', () => {
      chat(1, 'g 4 c 0 r maxwin cek bio');
      assert.equal(walkers().length, 0);
      assert.equal(alerts.length, 1);
      assert.equal(alerts[0].code, 'suspicious_chat');
      assert.equal(alerts[0].userId, 'v1');
      assert.equal(alerts[0].username, 'viewer1');
      assert.equal(alerts[0].text, 'g 4 c 0 r maxwin cek bio');
      assert.match(alerts[0].message, /judol/);
    });

    it('alert suspicious_chat dari user yang sama dibatasi cooldown', () => {
      chat(1, 'slot gacor');
      chat(1, 'slot gacor lagi');
      chat(2, 'slot gacor');
      assert.deepEqual(alerts.map((alert) => alert.userId), ['v1', 'v2']);
      clock.advance(chatWalker.cooldownMs);
      chat(1, 'slot gacor lagi');
      assert.equal(alerts.length, 3);
    });

    it('komentar kosong atau hanya emoji diabaikan', () => {
      chat(1, '🔥');
      chat(2, '   ');
      assert.equal(effects.length, 0);
      assert.equal(alerts.length, 0);
    });

    it('lewat tombol simulasi dan event TikTok asli sama-sama disaring', () => {
      engine.simulate({ kind: 'comment', value: 'halo dari simulasi' });
      assert.equal(walkers().length, 1);
      engine.handleTikTokEvent({ type: 'comment', userId: 't1', username: 'asli', avatarUrl: '', value: 'daftar slot88' });
      assert.equal(alerts.length, 1);
    });
  });

  describe('block_user', () => {
    it('mengeluarkan kendaraan dari antrean dan menjalankan antrean berikutnya', () => {
      engine.handleEvent(viewer(1, 'comment', '1'));
      engine.handleEvent(viewer(2, 'comment', '1'));
      engine.handleEvent(viewer(3, 'comment', '2'));
      engine.override({ action: 'block_user', value: 'v1' });
      const [front, second] = engine.getState().lanes.regular.visible;
      assert.deepEqual([front.userId, front.phase, second.userId, second.phase], ['v2', 'at_gate', 'v3', 'queued']);
    });

    it('mengeluarkan kendaraan yang di tengah antrean tanpa mengganggu yang di gate', () => {
      for (const n of [1, 2, 3]) engine.handleEvent(viewer(n, 'comment', '1'));
      engine.override({ action: 'block_user', value: 'v2' });
      const visible = engine.getState().lanes.regular.visible;
      assert.deepEqual(visible.map((entry) => [entry.userId, entry.phase]), [['v1', 'at_gate'], ['v3', 'queued']]);
    });

    it('semua event user yang diblokir diabaikan: komentar, gift, follow, chat bebas', () => {
      engine.override({ action: 'block_user', value: 'v1' });
      engine.handleEvent(viewer(1, 'comment', '1'));
      engine.handleEvent(viewer(1, 'gift', 50));
      engine.handleEvent(viewer(1, 'follow'));
      engine.handleEvent(viewer(1, 'comment', 'halo semua'));
      assert.equal(engine.queue.size, 0);
      assert.deepEqual(effects, []);
      assert.deepEqual(alerts, []);
    });

    it('like dari user yang diblokir tetap dihitung, user lain tidak terpengaruh', () => {
      engine.override({ action: 'block_user', value: 'v1' });
      engine.handleEvent(viewer(1, 'like', 50));
      engine.handleEvent(viewer(2, 'comment', '1'));
      assert.equal(engine.getState().fever.likes, 50);
      assert.equal(engine.queue.size, 1);
    });

    it('nilai tidak valid diabaikan', () => {
      for (const value of [undefined, null, '', {}, true]) engine.override({ action: 'block_user', value });
      assert.equal(engine.blocked.size, 0);
    });
  });

  describe('toggle TTS', () => {
    it('ttsEnabled default hidup, chatTtsEnabled default mati (opt-in)', () => {
      const state = engine.getState();
      assert.equal(state.ttsEnabled, true);
      assert.equal(state.chatTtsEnabled, false);
    });

    it('set_tts dan set_chat_tts masuk ke state, nilai bukan boolean diabaikan', () => {
      engine.override({ action: 'set_tts', value: false });
      engine.override({ action: 'set_chat_tts', value: true });
      assert.equal(states.at(-1).ttsEnabled, false);
      assert.equal(states.at(-1).chatTtsEnabled, true);
      const before = states.length;
      engine.override({ action: 'set_tts', value: 'ya' });
      engine.override({ action: 'set_chat_tts' });
      assert.equal(states.length, before);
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
