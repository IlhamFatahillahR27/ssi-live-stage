import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { GATE_MODES, LANES, PHASES, VEHICLES } from '../shared/events.js';
import { PARIS } from '../shared/products.js';
import { QueueManager } from './queueManager.js';

// Penjadwal tiruan: waktu hanya maju lewat clock.advance().
class FakeClock {
  constructor() {
    this.now = 0;
    this.nextId = 1;
    this.timers = new Map();
  }

  schedule = (fn, ms) => {
    const id = this.nextId++;
    this.timers.set(id, { fn, at: this.now + ms });
    return id;
  };

  cancel = (id) => {
    this.timers.delete(id);
  };

  advance(ms) {
    const target = this.now + ms;
    for (;;) {
      const due = [...this.timers.entries()].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      this.timers.delete(due[0]);
      this.now = due[1].at;
      due[1].fn();
    }
    this.now = target;
  }
}

const user = (n, extra = {}) => ({ userId: `u${n}`, username: `user${n}`, avatarUrl: '', ...extra });
const { serviceMs } = PARIS.rules;
const MANLESS = serviceMs[GATE_MODES.MANLESS];
const OPERATOR = serviceMs[GATE_MODES.OPERATOR];

describe('QueueManager', () => {
  let clock;
  let queue;
  let changes;
  let gateMode;

  const regular = () => queue.snapshot()[LANES.REGULAR];
  const vvip = () => queue.snapshot()[LANES.VVIP];
  const joinMany = (count, from = 1) => {
    for (let n = from; n < from + count; n += 1) queue.join(user(n), VEHICLES.MOTOR);
  };

  beforeEach(() => {
    clock = new FakeClock();
    changes = 0;
    gateMode = GATE_MODES.MANLESS;
    queue = new QueueManager({
      getGateMode: () => gateMode,
      onChange: () => {
        changes += 1;
      },
      schedule: clock.schedule,
      cancel: clock.cancel,
      random: () => 0,
    });
  });

  afterEach(() => queue.dispose());

  describe('antrean reguler', () => {
    it('FIFO: urutan masuk menentukan urutan di depan gate', () => {
      joinMany(3);
      assert.deepEqual(regular().visible.map((entry) => entry.userId), ['u1', 'u2', 'u3']);
    });

    it('komentar menghasilkan efek join dengan kendaraan yang dipilih', () => {
      const effects = queue.join(user(1, { avatarUrl: '/api/avatar?u=u1' }), VEHICLES.BUS);
      assert.deepEqual(effects, [
        { type: 'join', user: { username: 'user1', avatarUrl: '/api/avatar?u=u1' }, data: { vehicle: 'bus' } },
      ]);
      assert.equal(regular().visible[0].vehicle, 'bus');
      assert.ok(PARIS.vehicles.bus.colors.includes(regular().visible[0].color));
    });

    it('kendaraan VVIP tidak bisa dipilih lewat komentar', () => {
      assert.deepEqual(queue.join(user(1), VEHICLES.VVIP), []);
      assert.equal(queue.size, 0);
    });
  });

  describe('sliding window', () => {
    it('menampilkan maxVisible kendaraan dan sisanya menjadi waiting', () => {
      joinMany(9);
      assert.equal(regular().visible.length, PARIS.rules.maxVisible.regular);
      assert.equal(regular().waiting, 3);
    });

    it('kendaraan depan keluar lalu antrean berikutnya masuk ke layar', () => {
      joinMany(8);
      assert.deepEqual(regular().visible.map((entry) => entry.userId), ['u1', 'u2', 'u3', 'u4', 'u5', 'u6']);
      clock.advance(MANLESS.at_gate + MANLESS.paying + MANLESS.exiting);
      assert.deepEqual(regular().visible.map((entry) => entry.userId), ['u2', 'u3', 'u4', 'u5', 'u6', 'u7']);
      assert.equal(regular().waiting, 1);
    });
  });

  describe('siklus layanan', () => {
    it('kendaraan terdepan berjalan queued, at_gate, paying, exiting, lalu keluar', () => {
      joinMany(2);
      const phases = () => regular().visible.map((entry) => entry.phase);

      assert.deepEqual(phases(), [PHASES.AT_GATE, PHASES.QUEUED]);
      clock.advance(MANLESS.at_gate);
      assert.deepEqual(phases(), [PHASES.PAYING, PHASES.QUEUED]);
      clock.advance(MANLESS.paying);
      assert.deepEqual(phases(), [PHASES.EXITING, PHASES.QUEUED]);
      clock.advance(MANLESS.exiting);
      assert.deepEqual(phases(), [PHASES.AT_GATE]);
      assert.equal(regular().visible[0].userId, 'u2');
    });

    it('lama phase mengikuti mode gate', () => {
      gateMode = GATE_MODES.OPERATOR;
      joinMany(1);
      clock.advance(OPERATOR.at_gate);
      assert.equal(regular().visible[0].phase, PHASES.PAYING);
      clock.advance(MANLESS.paying); // manless lebih singkat dari operator
      assert.equal(regular().visible[0].phase, PHASES.PAYING);
      clock.advance(OPERATOR.paying - MANLESS.paying);
      assert.equal(regular().visible[0].phase, PHASES.EXITING);
    });

    it('jalur kosong tidak memakai timer', () => {
      joinMany(1);
      clock.advance(MANLESS.at_gate + MANLESS.paying + MANLESS.exiting);
      assert.equal(queue.size, 0);
      assert.equal(clock.timers.size, 0);
    });

    it('memanggil onChange setiap pergantian phase', () => {
      joinMany(1);
      const before = changes;
      clock.advance(MANLESS.at_gate);
      assert.equal(changes, before + 1);
    });

    it('user yang sudah keluar boleh antre lagi', () => {
      joinMany(1);
      clock.advance(MANLESS.at_gate + MANLESS.paying + MANLESS.exiting);
      assert.equal(queue.join(user(1), VEHICLES.MOBIL).length, 1);
    });
  });

  describe('anti-duplikat', () => {
    it('komentar kedua dari user yang sama diabaikan', () => {
      assert.equal(queue.join(user(1), VEHICLES.MOTOR).length, 1);
      assert.deepEqual(queue.join(user(1), VEHICLES.BUS), []);
      assert.equal(queue.size, 1);
      assert.equal(regular().visible[0].vehicle, VEHICLES.MOTOR);
    });

    it('user yang sudah di jalur VVIP tidak bisa antre di reguler', () => {
      queue.gift(user(1), 30);
      assert.deepEqual(queue.join(user(1), VEHICLES.MOTOR), []);
      assert.equal(regular().visible.length, 0);
    });

    it('gift kecil dari user yang sudah antre hanya memberi tip', () => {
      queue.join(user(1), VEHICLES.MOTOR);
      const effects = queue.gift(user(1), 5);
      assert.deepEqual(effects.map((effect) => effect.type), ['tip']);
      assert.equal(queue.size, 1);
    });
  });

  describe('gift 1-19 coin', () => {
    it('masuk antrean reguler jika belum antre, lalu tip', () => {
      const effects = queue.gift(user(1), 5);
      assert.deepEqual(effects.map((effect) => effect.type), ['join', 'tip']);
      assert.equal(effects[1].data.coins, 5);
      assert.equal(regular().visible.length, 1);
      assert.equal(vvip().visible.length, 0);
    });

    it('batas atas 19 coin masih tip', () => {
      assert.deepEqual(queue.gift(user(1), 19).map((effect) => effect.type), ['join', 'tip']);
    });

    it('tidak menyalip dan tidak mentraktir siapa pun', () => {
      joinMany(3);
      queue.gift(user(9), 10);
      assert.deepEqual(regular().visible.map((entry) => entry.userId), ['u1', 'u2', 'u3', 'u9']);
      assert.ok(regular().visible.every((entry) => !entry.paid));
    });

    it('coin nol, negatif, atau bukan angka diabaikan', () => {
      for (const coins of [0, -5, NaN, undefined]) assert.deepEqual(queue.gift(user(1), coins), []);
      assert.equal(queue.size, 0);
    });
  });

  describe('gift VVIP (20-99 coin)', () => {
    it('batas bawah tepat 20 coin sudah VVIP', () => {
      const effects = queue.gift(user(1), 20);
      assert.deepEqual(effects.map((effect) => effect.type), ['spotlight']);
      assert.equal(vvip().visible.length, 1);
    });

    it('masuk gate VVIP tanpa antre dengan kendaraan VVIP jika belum antre', () => {
      joinMany(3);
      const effects = queue.gift(user(9), 30);
      assert.deepEqual(effects, [{ type: 'spotlight', user: { username: 'user9', avatarUrl: '' }, data: { coins: 30 } }]);
      const entry = vvip().visible[0];
      assert.equal(entry.vehicle, VEHICLES.VVIP);
      assert.equal(entry.color, 'gold');
      assert.equal(entry.phase, PHASES.AT_GATE);
      assert.equal(regular().visible.length, 3);
    });

    it('jalur VVIP berjalan sendiri tanpa menunggu jalur reguler', () => {
      joinMany(2);
      queue.gift(user(9), 30);
      clock.advance(MANLESS.at_gate);
      assert.equal(vvip().visible[0].phase, PHASES.PAYING);
      assert.equal(regular().visible[0].phase, PHASES.PAYING);
    });

    it('jalur VVIP FIFO dan punya batas tampil sendiri', () => {
      for (let n = 1; n <= 4; n += 1) queue.gift(user(n), 25);
      assert.deepEqual(vvip().visible.map((entry) => entry.userId), ['u1', 'u2']);
      assert.equal(vvip().waiting, 2);
    });

    it('pengirim yang sudah antre pindah ke VVIP dan kendaraan di depannya ditraktir', () => {
      joinMany(4);
      const effects = queue.gift(user(4), 20);
      const treat = effects.find((effect) => effect.type === 'treat');

      assert.deepEqual(effects.map((effect) => effect.type), ['spotlight', 'treat']);
      assert.deepEqual(treat.data.entryIds, ['e1', 'e2', 'e3']);
      assert.deepEqual(regular().visible.map((entry) => [entry.userId, entry.paid]), [
        ['u1', true],
        ['u2', true],
        ['u3', true],
      ]);
      assert.equal(vvip().visible[0].userId, 'u4');
      assert.equal(vvip().visible[0].vehicle, VEHICLES.MOTOR); // kendaraan pilihannya tetap
    });

    it('yang di belakang pengirim tidak ditraktir', () => {
      joinMany(4);
      queue.gift(user(2), 30);
      const paid = regular().visible.map((entry) => [entry.userId, entry.paid]);
      assert.deepEqual(paid, [['u1', true], ['u3', false], ['u4', false]]);
    });

    it('pengirim yang sudah di gate tidak mentraktir siapa pun karena tidak ada di depannya', () => {
      joinMany(1);
      assert.deepEqual(queue.gift(user(1), 30).map((effect) => effect.type), ['spotlight']);
    });

    it('treat tidak menandai kendaraan yang sudah lunas dan tidak menghasilkan efek kosong', () => {
      joinMany(3);
      queue.gift(user(3), 20);
      queue.join(user(7), VEHICLES.MOTOR);
      queue.join(user(8), VEHICLES.MOTOR);
      // u1 dan u2 sudah lunas dari gift sebelumnya, hanya u7 yang di depan u8.
      const effects = queue.gift(user(8), 20);
      const treat = effects.find((effect) => effect.type === 'treat');
      assert.ok(treat);
      assert.ok(!treat.data.entryIds.includes('e1'));
    });

    it('sudah di jalur VVIP: hanya spotlight', () => {
      queue.gift(user(1), 30);
      assert.deepEqual(queue.gift(user(1), 50).map((effect) => effect.type), ['spotlight']);
      assert.equal(vvip().visible.length, 1);
    });

    it('pengirim yang sudah di gate tidak dipindahkan', () => {
      joinMany(2);
      const effects = queue.gift(user(1), 30);
      assert.deepEqual(effects.map((effect) => effect.type), ['spotlight']);
      assert.equal(regular().visible[0].userId, 'u1');
      assert.equal(vvip().visible.length, 0);
    });
  });

  describe('traktir', () => {
    it('kendaraan lunas melewati phase paying', () => {
      joinMany(3);
      queue.gift(user(3), 30); // u1 dan u2 ditraktir
      const phases = () => regular().visible.map((entry) => entry.phase);

      assert.deepEqual(phases(), [PHASES.AT_GATE, PHASES.QUEUED]);
      clock.advance(MANLESS.at_gate);
      assert.deepEqual(phases(), [PHASES.EXITING, PHASES.QUEUED]);
      clock.advance(MANLESS.exiting);
      assert.deepEqual(phases(), [PHASES.AT_GATE]);
      clock.advance(MANLESS.at_gate);
      assert.deepEqual(phases(), [PHASES.EXITING]);
    });

    it('kendaraan yang sedang membayar langsung lanjut keluar', () => {
      joinMany(2);
      clock.advance(MANLESS.at_gate);
      assert.equal(regular().visible[0].phase, PHASES.PAYING);

      queue.gift(user(2), 30);
      assert.equal(regular().visible[0].phase, PHASES.EXITING);
      assert.equal(regular().visible[0].paid, true);
      clock.advance(MANLESS.exiting);
      assert.equal(queue.find('u1'), null);
    });

    it('kendaraan yang sudah keluar (exiting) tidak ikut ditraktir', () => {
      joinMany(2);
      clock.advance(MANLESS.at_gate + MANLESS.paying);
      assert.equal(regular().visible[0].phase, PHASES.EXITING);
      const effects = queue.gift(user(2), 30);
      assert.deepEqual(effects.map((effect) => effect.type), ['spotlight']);
      assert.equal(regular().visible[0].paid, false);
    });
  });

  describe('traktir batch (100+ coin)', () => {
    it('batas bawah 99 coin bukan batch, 100 coin batch', () => {
      joinMany(3);
      assert.ok(!queue.gift(user(50), 99).some((effect) => effect.type === 'batch_treat'));
      assert.ok(queue.gift(user(51), 100).some((effect) => effect.type === 'batch_treat'));
    });

    it('semua kendaraan yang tampil di layar ditraktir, kedua jalur', () => {
      joinMany(8);
      queue.gift(user(20), 30); // VVIP, kendaraan VVIP di jalur kedua
      const effects = queue.gift(user(30), 150);

      assert.deepEqual(effects.map((effect) => effect.type), ['spotlight', 'batch_treat']);
      const batch = effects[1];
      // 6 reguler yang tampil + 1 VVIP user20, tanpa pengirim dan tanpa yang masih menunggu.
      assert.equal(batch.data.entryIds.length, PARIS.rules.maxVisible.regular + 1);
      assert.ok(regular().visible.every((entry) => entry.paid));
      assert.ok(vvip().visible.filter((entry) => entry.userId !== 'u30').every((entry) => entry.paid));
      assert.equal(queue.find('u30').entry.paid, false);
      assert.equal(queue.find('u7').entry.paid, false);
      assert.equal(queue.find('u8').entry.paid, false);
    });

    it('pengirim tidak mentraktir dirinya sendiri', () => {
      joinMany(2);
      const effects = queue.gift(user(2), 100);
      const batch = effects.find((effect) => effect.type === 'batch_treat');
      assert.ok(!batch.data.entryIds.includes('e2'));
      assert.equal(queue.find('u2').entry.paid, false);
    });

    it('pengirim di antrean belakang (di luar layar) tetap mentraktir yang ada di depannya', () => {
      joinMany(9);
      const effects = queue.gift(user(9), 100);
      const batch = effects.find((effect) => effect.type === 'batch_treat');
      assert.deepEqual(batch.data.entryIds, ['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8']);
    });

    it('tidak ada efek traktir jika layar kosong', () => {
      assert.deepEqual(queue.gift(user(1), 200).map((effect) => effect.type), ['spotlight']);
    });
  });

  describe('akumulasi gift per user dalam satu sesi', () => {
    const kinds = (effects) => effects.map((effect) => effect.type);
    const spotlightCoins = (effects) => effects.find((effect) => effect.type === 'spotlight')?.data.coins;

    it('gift kecil bertahap tetap tip sampai akumulasi mencapai 20, lalu naik ke VVIP', () => {
      for (let n = 0; n < 19; n += 1) assert.ok(!kinds(queue.gift(user(1), 1)).includes('spotlight'));
      assert.equal(spotlightCoins(queue.gift(user(1), 1)), 20);
    });

    it('user yang antre di belakang pindah ke jalur VVIP saat akumulasi mencapai 20', () => {
      joinMany(2);
      queue.gift(user(2), 10);
      assert.equal(queue.find('u2').lane.name, LANES.REGULAR);
      assert.equal(spotlightCoins(queue.gift(user(2), 10)), 20);
      assert.equal(queue.find('u2').lane.name, LANES.VVIP);
    });

    it('VVIP hanya sekali per siklus, gift kecil berikutnya tetap tip dan menambah akumulasi', () => {
      queue.gift(user(1), 15);
      assert.equal(spotlightCoins(queue.gift(user(1), 10)), 25);
      assert.deepEqual(kinds(queue.gift(user(1), 5)), ['tip']);
      assert.equal(queue.giftTotals.get('u1').total, 30);
    });

    it('akumulasi mencapai 100: Big Spender dengan total tercapai, sisa dibawa ke siklus berikutnya', () => {
      joinMany(2);
      queue.gift(user(9), 60);
      const effects = queue.gift(user(9), 50);
      assert.equal(spotlightCoins(effects), 110);
      assert.ok(kinds(effects).includes('batch_treat'));
      assert.deepEqual(queue.giftTotals.get('u9'), { total: 10, vvip: false });
    });

    it('sekali kirim 100+ langsung Big Spender dan sisa berlebih dihitung', () => {
      queue.gift(user(1), 5);
      const effects = queue.gift(user(1), 250);
      assert.equal(spotlightCoins(effects), 255);
      assert.deepEqual(queue.giftTotals.get('u1'), { total: 55, vvip: false });
    });

    it('status VVIP direset setelah Big Spender, siklus berikutnya naik VVIP lagi', () => {
      queue.gift(user(1), 100);
      assert.deepEqual(kinds(queue.gift(user(1), 5)), ['tip']);
      assert.equal(spotlightCoins(queue.gift(user(1), 15)), 20);
    });

    it('satu gift 20+ selalu spotlight walau siklus sudah VVIP', () => {
      queue.gift(user(1), 30);
      assert.equal(spotlightCoins(queue.gift(user(1), 25)), 55);
    });

    it('akumulasi terpisah per user dan dikosongkan oleh resetGifts', () => {
      queue.gift(user(1), 15);
      assert.deepEqual(kinds(queue.gift(user(2), 15)), ['join', 'tip']);
      queue.resetGifts();
      assert.deepEqual(kinds(queue.gift(user(1), 15)), ['tip']);
      assert.equal(queue.giftTotals.get('u1').total, 15);
    });
  });

  describe('clear dan dispose', () => {
    it('clear mengosongkan semua jalur dan menghentikan timer', () => {
      joinMany(3);
      queue.gift(user(9), 30);
      queue.clear();
      assert.equal(queue.size, 0);
      assert.equal(clock.timers.size, 0);
      assert.deepEqual(queue.snapshot(), {
        regular: { visible: [], waiting: 0 },
        vvip: { visible: [], waiting: 0 },
      });
    });
  });
});
