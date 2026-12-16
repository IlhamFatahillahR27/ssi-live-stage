import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALERT_CODES, EFFECTS, PHASES, THEMES } from '../shared/events.js';
import { DINAPOS } from '../shared/products/index.js';
import { DineInManager } from './dineInManager.js';
import { Engine } from './engine.js';
import { MenuRotator } from './menuRotator.js';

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

const MENU = DINAPOS.themes[THEMES.TRUCK_CAFE].menu;
const user = (id) => ({ userId: id, username: id, avatarUrl: '' });
const types = (effects) => effects.map((effect) => effect.type);

function create(options = {}) {
  const clock = new FakeClock();
  const emitted = [];
  const dinein = new DineInManager({
    onEffects: (effects) => emitted.push(...effects),
    getTourSummary: ({ count, names }) => `${count}: ${names}`,
    getMenu: () => MENU,
    schedule: clock.schedule,
    cancel: clock.cancel,
    now: clock.now,
    random: () => 0,
    ...options,
  });
  const join = (id, mode = 'dinein', no = 1) => dinein.join(user(id), { no, mode });
  const joinMany = (count, prefix = 'u', mode = 'dinein') => {
    for (let i = 1; i <= count; i += 1) join(`${prefix}${i}`, mode);
  };
  const cashier = () => dinein.lanes.regular.entries.map((entry) => entry.userId);
  const room = () => dinein.snapshot().vvip;
  const dining = () => dinein.diningSnapshot();
  const occupants = () => dining().seats.map((seat) => seat.entry).filter(Boolean);
  const phaseOf = (id) => dinein.find(id)?.entry.phase ?? null;
  /** Maju per 100 ms sampai `predicate` benar. */
  const until = (predicate, limit = 600000) => {
    for (let elapsed = 0; !predicate(); elapsed += 100) {
      assert.ok(elapsed < limit, 'kondisi tidak tercapai');
      clock.advance(100);
    }
  };
  const emittedOf = (type) => emitted.filter((effect) => effect.type === type);
  return { dinein, clock, emitted, emittedOf, join, joinMany, cashier, room, dining, occupants, phaseOf, until };
}

describe('DineInManager: kasir dan kursi', () => {
  it('antre, bayar, jalan ke kursi, duduk, disajikan', () => {
    const t = create();
    const [effect] = t.join('a', 'dinein', 13);
    assert.deepEqual(effect.data.order, { no: 13, name: 'STMJ', category: 'Minuman', asset: 'stmj', mode: 'dinein' });
    assert.equal(t.phaseOf('a'), PHASES.AT_GATE);
    t.clock.advance(1500);
    assert.equal(t.phaseOf('a'), PHASES.PAYING);
    t.clock.advance(1500);
    assert.equal(t.phaseOf('a'), PHASES.TO_SEAT);
    assert.equal(t.dinein.find('a').entry.paid, true);
    assert.equal(t.dining().seats[0].state, 'occupied');
    t.clock.advance(1500);
    assert.equal(t.phaseOf('a'), PHASES.SEATED);
    assert.equal(t.occupants()[0].served, false);
    t.clock.advance(1500);
    assert.equal(t.occupants()[0].served, true);
  });

  it('kursi bergulir: pelanggan berikutnya duduk tanpa menunggu batch penuh, kasir FIFO', () => {
    const t = create();
    t.joinMany(3);
    assert.deepEqual(t.cashier(), ['u1', 'u2', 'u3']);
    t.clock.advance(3000);
    assert.equal(t.phaseOf('u1'), PHASES.TO_SEAT);
    assert.equal(t.phaseOf('u2'), PHASES.AT_GATE);
    t.clock.advance(3000);
    assert.equal(t.occupants().length, 2);
    assert.equal(t.dining().batch.phase, 'filling');
  });

  it('antrean kasir tampil 6, sisanya menunggu', () => {
    const t = create();
    t.joinMany(9);
    assert.equal(t.dinein.snapshot().regular.visible.length, 6);
    assert.equal(t.dinein.snapshot().regular.waiting, 3);
  });

  it('satu pesanan aktif per user di semua blok', () => {
    const t = create();
    t.join('a');
    assert.deepEqual(t.join('a'), []);
    t.until(() => t.phaseOf('a') === PHASES.SEATED);
    assert.deepEqual(t.join('a', 'takeaway'), []);
    assert.equal(t.dinein.size, 1);
    t.until(() => t.dinein.size === 0);
    assert.deepEqual(types(t.join('a')), [EFFECTS.JOIN]);
  });

  it('nomor di luar menu tema diabaikan', () => {
    const t = create();
    assert.deepEqual(t.join('a', 'dinein', 99), []);
    assert.equal(t.dinein.size, 0);
  });

  it('takeaway: serah terima lalu pergi, tanpa kursi', () => {
    const t = create();
    t.join('a', 'takeaway');
    t.clock.advance(3000);
    assert.equal(t.phaseOf('a'), PHASES.HANDOVER);
    t.clock.advance(1000);
    assert.equal(t.phaseOf('a'), PHASES.EXITING);
    assert.equal(t.occupants().length, 0);
    t.clock.advance(1000);
    assert.equal(t.phaseOf('a'), null);
    assert.equal(t.dining().batch.phase, 'filling');
    assert.equal(t.dining().batch.endsAt, null);
  });
});

describe('DineInManager: siklus batch', () => {
  it('penuh dan selesai disajikan: makan, bubar bersama, meja dibersihkan, batch baru', () => {
    const t = create();
    t.joinMany(8);
    t.until(() => t.dining().batch.phase === 'eating');
    assert.ok(t.occupants().every((entry) => entry.served));
    assert.equal(t.dining().batch.endsAt, t.clock.time + 15000);
    t.clock.advance(15000);
    assert.equal(t.dining().batch.phase, 'dispersing');
    assert.ok(t.occupants().every((entry) => entry.phase === PHASES.EXITING));
    t.clock.advance(1000);
    assert.equal(t.dining().batch.phase, 'cleaning');
    assert.ok(t.dining().seats.every((seat) => seat.state === 'dirty'));
    t.clock.advance(4000);
    assert.deepEqual(t.dining().batch, { number: 2, phase: 'filling', endsAt: null });
    assert.ok(t.dining().seats.every((seat) => seat.state === 'free'));
  });

  it('batas santai: antrean kosong dan kursi belum penuh', () => {
    const t = create();
    t.joinMany(2);
    t.until(() => t.occupants().length === 2 && t.occupants().every((entry) => entry.served));
    const { endsAt } = t.dining().batch;
    assert.equal(endsAt, t.dinein.activity.at + 60000);
    t.clock.advance(endsAt - t.clock.time - 1);
    assert.equal(t.dining().batch.phase, 'filling');
    t.clock.advance(1);
    assert.equal(t.dining().batch.phase, 'dispersing');
  });

  it('batas santai tidak berjalan selama ada antrean di kasir', () => {
    const t = create();
    t.join('a');
    t.until(() => t.phaseOf('a') === PHASES.SEATED);
    assert.notEqual(t.dining().batch.endsAt, null);
    t.join('b');
    assert.equal(t.dining().batch.endsAt, null);
  });

  it('pelanggan menunggu selama meja belum bersih, lalu duduk di batch baru', () => {
    const t = create();
    t.joinMany(8);
    t.until(() => t.dining().batch.phase === 'eating');
    t.join('late');
    t.clock.advance(3000);
    assert.equal(t.phaseOf('late'), PHASES.WAITING_SEAT);
    t.until(() => t.dining().batch.number === 2);
    assert.equal(t.phaseOf('late'), PHASES.TO_SEAT);
  });

  it('area tunggu penuh menghentikan kasir, termasuk takeaway di belakangnya', () => {
    const t = create();
    t.dinein.applySettings({ capacity: 4, eatSec: 60 });
    t.joinMany(8);
    t.join('bawa', 'takeaway');
    t.until(() => t.dining().waitingArea.visible.length === 4);
    t.clock.advance(10000);
    assert.equal(t.dining().waitingArea.visible.length, 4);
    assert.equal(t.dining().waitingArea.waiting, 0);
    assert.deepEqual(t.cashier(), ['bawa']);
    assert.equal(t.phaseOf('bawa'), PHASES.QUEUED);
    t.until(() => t.dining().batch.number === 2);
    assert.equal(t.phaseOf('bawa'), PHASES.AT_GATE);
  });

  it('kapasitas baru berlaku mulai batch berikutnya', () => {
    const t = create();
    t.joinMany(2);
    t.until(() => t.occupants().length === 2);
    assert.equal(t.dinein.applySettings({ capacity: 4 }), true);
    assert.equal(t.dining().seats.length, 8);
    assert.equal(t.dining().settings.capacity, 8);
    t.until(() => t.dining().batch.number === 2);
    assert.equal(t.dining().seats.length, 4);
    assert.equal(t.dining().settings.capacity, 4);
  });

  it('kapasitas langsung berlaku saat meja masih kosong', () => {
    const t = create();
    t.dinein.applySettings({ capacity: 12 });
    assert.equal(t.dining().seats.length, 12);
  });

  it('lama makan yang diubah berlaku langsung', () => {
    const t = create();
    t.joinMany(8);
    t.until(() => t.dining().batch.phase === 'eating');
    const startedAt = t.clock.time;
    t.dinein.applySettings({ eatSec: 30 });
    assert.equal(t.dining().batch.endsAt, startedAt + 30000);
    t.clock.advance(29999);
    assert.equal(t.dining().batch.phase, 'eating');
    t.clock.advance(1);
    assert.equal(t.dining().batch.phase, 'dispersing');
  });

  it('pengaturan di luar rentang atau bukan bilangan bulat diabaikan', () => {
    const t = create();
    for (const settings of [{ capacity: 3 }, { capacity: 13 }, { eatSec: 4 }, { eatSec: 7.5 }, { idleStaySec: 181 }, { tourEverySec: '40' }]) {
      assert.equal(t.dinein.applySettings(settings), false, JSON.stringify(settings));
    }
    assert.deepEqual(t.dining().settings, { capacity: 8, eatSec: 15, idleStaySec: 60, tourEverySec: 40 });
  });

  it('Happy Hour mempercepat mulai fase berikutnya', () => {
    let multiplier = 1;
    const t = create({ getServiceMultiplier: () => multiplier });
    t.join('a');
    multiplier = 0.4;
    t.clock.advance(1499); // fase kasir yang sedang berjalan tetap 1,5 detik
    assert.equal(t.phaseOf('a'), PHASES.AT_GATE);
    t.clock.advance(1);
    assert.equal(t.phaseOf('a'), PHASES.PAYING);
    t.clock.advance(600);
    assert.equal(t.phaseOf('a'), PHASES.TO_SEAT);
  });
});

describe('DineInManager: gift', () => {
  it('salip satu posisi per coin dari gift itu', () => {
    const t = create();
    t.joinMany(6);
    const effects = t.dinein.gift(user('u6'), 2);
    assert.deepEqual(types(effects), [EFFECTS.OVERTAKE, EFFECTS.TIP]);
    assert.deepEqual(effects[0].data, { entryId: t.dinein.find('u6').entry.id, positions: 2 });
    assert.deepEqual(t.cashier(), ['u1', 'u2', 'u3', 'u6', 'u4', 'u5']);
    t.dinein.gift(user('u6'), 1); // hitungan per gift, bukan akumulasi
    assert.deepEqual(t.cashier(), ['u1', 'u2', 'u6', 'u3', 'u4', 'u5']);
  });

  it('salip berhenti di belakang pelanggan yang sedang di kasir', () => {
    const t = create();
    t.joinMany(4);
    const effects = t.dinein.gift(user('u4'), 18);
    assert.equal(effects[0].data.positions, 2);
    assert.deepEqual(t.cashier(), ['u1', 'u4', 'u2', 'u3']);
    assert.deepEqual(types(t.dinein.gift(user('u4'), 1)), [EFFECTS.TIP]);
  });

  it('gift dari yang belum antre: join dengan menu acak, menyalip, tip', () => {
    const t = create();
    t.joinMany(3);
    const effects = t.dinein.gift(user('baru'), 1);
    assert.deepEqual(types(effects), [EFFECTS.JOIN, EFFECTS.OVERTAKE, EFFECTS.TIP]);
    assert.equal(effects[0].data.order.mode, 'dinein');
    assert.deepEqual(t.cashier(), ['u1', 'u2', 'baru', 'u3']);
  });

  it('yang sudah lebih jauh dari antrean hanya mendapat tip atau spotlight', () => {
    const t = create();
    t.join('a');
    t.until(() => t.phaseOf('a') === PHASES.SEATED);
    assert.deepEqual(types(t.dinein.gift(user('a'), 5)), [EFFECTS.TIP]);
    assert.deepEqual(types(t.dinein.gift(user('a'), 50)), [EFFECTS.SPOTLIGHT]);
    assert.equal(t.phaseOf('a'), PHASES.SEATED);
    assert.equal(t.room().visible.length, 0);
  });

  it('VVIP dari antrean: pindah ke ruang VVIP dengan pesanannya, tanpa traktir', () => {
    const t = create();
    t.join('a');
    t.join('b');
    t.join('c', 'takeaway', 13);
    const effects = t.dinein.gift(user('c'), 20);
    assert.deepEqual(types(effects), [EFFECTS.SPOTLIGHT]);
    assert.deepEqual(effects[0].data, { coins: 20 });
    const [guest] = t.room().visible;
    assert.equal(guest.userId, 'c');
    assert.equal(guest.order.no, 13);
    assert.equal(guest.paid, true);
    assert.equal(guest.phase, PHASES.TO_SEAT);
    assert.equal(t.dinein.find('b').entry.paid, false);
  });

  it('tamu VVIP disajikan, tinggal 15 detik, lalu pergi', () => {
    const t = create();
    t.dinein.gift(user('sultan'), 30);
    t.clock.advance(1500);
    assert.equal(t.phaseOf('sultan'), PHASES.SEATED);
    t.clock.advance(1500);
    assert.equal(t.room().visible[0].served, true);
    t.clock.advance(13499);
    assert.equal(t.phaseOf('sultan'), PHASES.SEATED);
    t.clock.advance(1);
    assert.equal(t.phaseOf('sultan'), PHASES.EXITING);
    t.clock.advance(1000);
    assert.equal(t.dinein.size, 0);
  });

  it('ruang VVIP 2 tamu, berikutnya menunggu giliran', () => {
    const t = create();
    for (const id of ['v1', 'v2', 'v3']) t.dinein.gift(user(id), 25);
    assert.equal(t.room().visible.length, 2);
    assert.equal(t.room().waiting, 1);
    assert.equal(t.phaseOf('v3'), PHASES.QUEUED);
    t.until(() => t.phaseOf('v1') === null);
    assert.notEqual(t.phaseOf('v3'), PHASES.QUEUED);
  });

  it('akumulasi berjenjang sama dengan PARIS: mencapai 100 coin memicu Big Spender', () => {
    const t = create();
    assert.deepEqual(types(t.dinein.gift(user('a'), 10)), [EFFECTS.JOIN, EFFECTS.TIP]);
    t.dinein.clear();
    const effects = t.dinein.gift(user('a'), 90);
    assert.deepEqual(types(effects), [EFFECTS.SPOTLIGHT, EFFECTS.BATCH_TREAT]);
    assert.equal(effects[0].data.coins, 100);
    assert.deepEqual(t.dinein.ledger.totals.get('a'), { total: 0, vvip: false });
  });
});

describe('DineInManager: Big Spender', () => {
  const { walkMs, cheerMs } = DINAPOS.rules.bigSpender;
  const sequence = (t) => t.dinein.sequenceSnapshot();

  /** 3 orang sudah duduk, lalu 2 antre di kasir. */
  const busy = () => {
    const t = create();
    t.joinMany(3, 's');
    t.until(() => t.occupants().length === 3 && t.occupants().every((entry) => entry.served));
    t.join('q1');
    t.join('q2', 'takeaway');
    return t;
  };

  it('walking, cheering, lalu meja bubar dan pengirim masuk ruang VVIP', () => {
    const t = busy();
    const [spotlight, treat] = t.dinein.gift(user('sultan'), 100);
    const idOf = (id) => t.dinein.find(id).entry.id;
    assert.equal(spotlight.data.coins, 100);
    assert.deepEqual(treat.data, {
      entryIds: [idOf('q1'), idOf('q2')],
      seatedEntryIds: [idOf('s1'), idOf('s2'), idOf('s3')],
      dialog: 'Semuanya aku traktir hari ini',
      walkMs,
      cheerMs,
    });
    assert.deepEqual(sequence(t), { type: 'big_spender', userId: 'sultan', phase: 'walking', endsAt: t.clock.time + walkMs });
    assert.equal(t.dinein.find('sultan'), null);
    assert.deepEqual(t.join('sultan'), []);

    t.clock.advance(walkMs - 1);
    assert.equal(t.phaseOf('q1'), PHASES.AT_GATE); // kasir tidak maju
    assert.equal(t.dinein.find('q1').entry.paid, false);
    t.clock.advance(1);
    assert.equal(sequence(t).phase, 'cheering');
    assert.ok(['q1', 'q2', 's1'].every((id) => t.dinein.find(id).entry.paid));
    assert.equal(t.room().visible.length, 0);
    assert.deepEqual(t.emittedOf(EFFECTS.BATCH_END), []);

    t.clock.advance(cheerMs);
    assert.equal(sequence(t), null);
    assert.equal(t.dining().batch.phase, 'dispersing');
    assert.equal(t.emittedOf(EFFECTS.BATCH_END)[0].data.reason, 'big_spender');
    assert.equal(t.emittedOf(EFFECTS.BATCH_END)[0].data.entryIds.length, 3);
    assert.equal(t.room().visible[0].userId, 'sultan');
    assert.equal(t.room().visible[0].phase, PHASES.TO_SEAT);
    t.clock.advance(1500);
    assert.equal(t.phaseOf('q1'), PHASES.WAITING_SEAT); // lunas, tanpa bayar
  });

  it('pengirim yang antre pindah ke VVIP dengan pesanannya setelah urutan', () => {
    const t = busy();
    const { id } = t.dinein.find('q2').entry;
    const treat = t.dinein.gift(user('q2'), 100)[1];
    assert.equal(treat.data.entryIds.includes(id), false);
    assert.equal(t.dinein.find('q2'), null);
    t.clock.advance(walkMs + cheerMs);
    assert.equal(t.room().visible[0].id, id);
    assert.equal(t.room().visible[0].order.mode, 'takeaway');
  });

  it('pengirim yang sudah duduk tidak dipindah', () => {
    const t = busy();
    t.dinein.gift(user('s1'), 100);
    t.clock.advance(walkMs + cheerMs);
    assert.equal(t.room().visible.length, 0);
    assert.equal(t.phaseOf('s1'), PHASES.EXITING);
  });

  it('meja yang sedang makan tidak bubar sendiri selama urutan', () => {
    const t = create();
    t.dinein.applySettings({ eatSec: 5 });
    t.joinMany(8);
    t.until(() => t.dining().batch.phase === 'eating');
    t.clock.advance(7000); // sisa waktu makan (ditambah tur) lebih pendek dari urutan
    t.dinein.gift(user('sultan'), 100);
    assert.equal(t.dining().batch.endsAt, t.clock.time + walkMs + cheerMs);
    t.clock.advance(walkMs + cheerMs - 1);
    assert.equal(t.dining().batch.phase, 'eating');
    t.clock.advance(1);
    assert.equal(t.dining().batch.phase, 'dispersing');
  });

  it('gift selama urutan diakumulasi, efeknya berurutan setelah selesai', () => {
    const t = busy();
    t.dinein.gift(user('sultan'), 100);
    assert.deepEqual(t.dinein.gift(user('q1'), 3), []);
    assert.deepEqual(t.dinein.gift(user('juragan'), 100), []);
    assert.deepEqual(t.dinein.gift(user('q1'), 2), []);
    assert.equal(t.dinein.ledger.totals.get('q1').total, 5);

    t.clock.advance(walkMs + cheerMs);
    assert.equal(sequence(t).userId, 'juragan');
    assert.deepEqual(types(t.emitted.filter((e) => e.type !== EFFECTS.BATCH_END && e.type !== EFFECTS.BATCH_TOUR)), [
      EFFECTS.TIP,
      EFFECTS.SPOTLIGHT,
      EFFECTS.BATCH_TREAT,
    ]);
    t.clock.advance(walkMs + cheerMs);
    assert.equal(sequence(t), null);
    assert.equal(t.emitted.at(-1).type, EFFECTS.TIP);
  });

  it('clear menghentikan urutan dan membuang gift yang ditahan', () => {
    const t = busy();
    t.dinein.gift(user('sultan'), 100);
    t.dinein.gift(user('juragan'), 100);
    t.dinein.clear();
    assert.equal(sequence(t), null);
    assert.equal(t.clock.timers.size, 0);
    assert.equal(t.dinein.size, 0);
    assert.equal(t.emittedOf(EFFECTS.BATCH_END)[0].data.reason, 'clear');
  });

  it('pengirim diblokir: urutan batal dan layanan lanjut', () => {
    const t = busy();
    t.dinein.gift(user('sultan'), 100);
    assert.equal(t.dinein.remove('sultan'), true);
    assert.equal(sequence(t), null);
    t.until(() => t.phaseOf('q1') === PHASES.SEATED);
    assert.equal(t.dinein.find('sultan'), null);
  });
});

describe('DineInManager: tur spotlight dan batch_end', () => {
  const tours = (t) => t.emittedOf(EFFECTS.BATCH_TOUR);
  const seat = (t, count) => {
    t.joinMany(count);
    t.until(() => t.occupants().filter((entry) => entry.phase === PHASES.SEATED).length === count);
  };

  it('berkala selama ada minimal 3 penghuni', () => {
    const t = create();
    t.dinein.applySettings({ idleStaySec: 180 });
    seat(t, 2);
    t.clock.advance(50000);
    assert.equal(tours(t).length, 0);
    t.join('c');
    t.until(() => t.phaseOf('c') === PHASES.SEATED);
    t.clock.advance(39999);
    assert.equal(tours(t).length, 0);
    t.clock.advance(1);
    assert.deepEqual(tours(t)[0].data, {
      entryIds: t.occupants().map((entry) => entry.id),
      summary: '3: u1, u2',
      stopMs: 1000,
    });
    t.clock.advance(40000);
    assert.equal(tours(t).length, 2);
  });

  it('batch penuh mendapat minimal satu tur sebelum bubar, dan tidak bubar di tengah tur', () => {
    const t = create();
    t.dinein.applySettings({ eatSec: 5 });
    t.joinMany(8);
    t.until(() => t.dining().batch.phase === 'eating');
    assert.equal(tours(t).length, 1);
    assert.equal(tours(t)[0].data.entryIds.length, 8);
    t.clock.advance(7999);
    assert.equal(t.dining().batch.phase, 'eating');
    t.clock.advance(1);
    assert.equal(t.dining().batch.phase, 'dispersing');
    assert.equal(t.emittedOf(EFFECTS.BATCH_END)[0].data.reason, 'full');
  });

  it('batas santai mengirim batch_end idle', () => {
    const t = create();
    seat(t, 2);
    t.until(() => t.dining().batch.phase === 'dispersing');
    assert.equal(t.emittedOf(EFFECTS.BATCH_END)[0].data.reason, 'idle');
  });

  it('tour_now butuh 3 penghuni, tidak menumpuk, dan tidak jalan saat Big Spender', () => {
    const t = create();
    seat(t, 2);
    assert.equal(t.dinein.tour(), false);
    t.join('c');
    t.until(() => t.phaseOf('c') === PHASES.SEATED);
    assert.equal(t.dinein.tour(), true);
    assert.equal(t.dinein.tour(), false);
    t.clock.advance(3000);
    assert.equal(t.dinein.tour(), true);
    t.clock.advance(3000);
    t.dinein.gift(user('sultan'), 100);
    assert.equal(t.dinein.tour(), false);
    t.clock.advance(100000);
    assert.equal(tours(t).length, 2);
  });
});

describe('DineInManager: clear dan remove', () => {
  it('clear mengosongkan semua blok dan menghentikan timer', () => {
    const t = create();
    t.joinMany(10);
    t.dinein.gift(user('sultan'), 25);
    t.clock.advance(12000);
    t.dinein.clear();
    assert.equal(t.dinein.size, 0);
    assert.equal(t.clock.timers.size, 0);
    assert.ok(t.dining().seats.every((seat) => seat.state === 'free'));
  });

  it('remove pelanggan di kasir, area tunggu, kursi, dan ruang VVIP', () => {
    const t = create();
    t.dinein.applySettings({ capacity: 4, eatSec: 60 });
    t.joinMany(6);
    t.until(() => t.dining().waitingArea.visible.length === 2);
    t.join('kasir');
    t.dinein.gift(user('sultan'), 25);
    for (const id of ['kasir', 'u5', 'u1', 'sultan']) assert.equal(t.dinein.remove(id), true, id);
    assert.equal(t.dinein.remove('tidak-ada'), false);
    assert.equal(t.phaseOf('u6'), PHASES.TO_SEAT); // mengisi kursi u1
    assert.equal(t.dinein.size, 4);
    t.until(() => t.dining().batch.phase === 'eating');
    assert.equal(t.occupants().length, 4);
  });
});

describe('MenuRotator', () => {
  const createRotator = () => {
    const clock = new FakeClock();
    let rotations = 0;
    const theme = DINAPOS.themes[THEMES.TRUCK_CAFE];
    const rotator = new MenuRotator({
      items: theme.menu,
      slots: theme.menuSlots,
      everyMs: DINAPOS.rules.menu.everyMs,
      everySecRange: DINAPOS.rules.menu.everySecRange,
      onRotate: () => (rotations += 1),
      schedule: clock.schedule,
      cancel: clock.cancel,
      now: clock.now,
    });
    return { rotator, clock, rotations: () => rotations };
  };

  const counts = (visible) => visible.reduce((all, { category }) => ({ ...all, [category]: (all[category] ?? 0) + 1 }), {});

  it('komposisi per kategori, urut nomor, semua menu bergiliran tampil', () => {
    const { rotator } = createRotator();
    const seen = new Set();
    for (let i = 0; i < MENU.length; i += 1) {
      const visible = rotator.visible();
      assert.deepEqual(counts(visible), { Makanan: 2, Snack: 1, Minuman: 2 });
      assert.deepEqual(visible.map((item) => item.no), visible.map((item) => item.no).sort((a, b) => a - b));
      assert.equal(new Set(visible.map((item) => item.no)).size, 5);
      for (const item of visible) seen.add(item.no);
      rotator.rotate();
    }
    assert.equal(seen.size, MENU.length);
  });

  it('berputar tiap interval, interval baru berlaku langsung', () => {
    const { rotator, clock, rotations } = createRotator();
    assert.equal(rotator.snapshot().rotatesAt, 180000);
    clock.advance(179999);
    assert.equal(rotations(), 0);
    clock.advance(1);
    assert.equal(rotations(), 1);
    clock.advance(30000);
    assert.equal(rotator.setIntervalSec(60), true);
    assert.equal(rotator.snapshot().rotatesAt, 240000);
    clock.advance(30000);
    assert.equal(rotations(), 2);
  });

  it('interval di luar rentang diabaikan', () => {
    const { rotator } = createRotator();
    for (const value of [59, 601, 90.5, '120']) assert.equal(rotator.setIntervalSec(value), false);
    assert.equal(rotator.snapshot().everySec, 180);
  });
});

describe('Engine: Dinapos dine-in', () => {
  const createEngine = () => {
    const clock = new FakeClock();
    const effects = [];
    const alerts = [];
    const states = [];
    const engine = new Engine({
      emitState: (state) => states.push(state),
      emitEffect: (effect) => effects.push(effect),
      emitAlert: (alert) => alerts.push(alert),
      queueOptions: { schedule: clock.schedule, cancel: clock.cancel, now: clock.now, random: () => 0.5 },
    });
    engine.applySetup({ product: 'dinapos' });
    const comment = (userId, value) => engine.handleEvent({ type: 'comment', userId, username: userId, avatarUrl: '', value });
    const override = (action, value) => engine.override({ action, value });
    return { engine, clock, effects, alerts, states, comment, override };
  };

  it('state memuat menu dan dining, komentar takeaway masuk antrean kasir', () => {
    const t = createEngine();
    t.comment('u1', '13 bungkus');
    t.comment('u1', '2'); // pesanan kedua diabaikan
    const { menu, dining, sequence, lanes } = t.engine.getState();
    t.engine.dispose();
    assert.equal(menu.visible.length, 5);
    assert.equal(menu.total, 16);
    assert.equal(menu.everySec, 180);
    assert.equal(dining.seats.length, 8);
    assert.equal(sequence, null);
    assert.equal(lanes.regular.visible.length, 1);
    assert.equal(lanes.regular.visible[0].order.mode, 'takeaway');
    assert.equal(t.effects.length, 1);
  });

  it('menu yang tidak sedang tampil tetap bisa dipesan', () => {
    const t = createEngine();
    const shown = new Set(t.engine.getState().menu.visible.map((item) => item.no));
    const hidden = MENU.find((item) => !shown.has(item.no));
    t.comment('u1', String(hidden.no));
    assert.equal(t.engine.getState().lanes.regular.visible[0].order.name, hidden.name);
    t.engine.dispose();
  });

  it('override: rotate_menu, interval menu, dan pengaturan dine-in', () => {
    const t = createEngine();
    const before = t.engine.getState().menu.visible;
    t.override('rotate_menu');
    assert.notDeepEqual(t.states.at(-1).menu.visible, before);
    t.override('set_menu_interval_sec', 60);
    t.override('set_batch_capacity', 6);
    t.override('set_eat_sec', 20);
    t.override('set_idle_stay_sec', 30);
    t.override('set_tour_interval_sec', 50);
    t.override('set_eat_sec', 999);
    t.override('tour_now');
    const { menu, dining } = t.engine.getState();
    t.engine.dispose();
    assert.equal(menu.everySec, 60);
    assert.deepEqual(dining.settings, { capacity: 6, eatSec: 20, idleStaySec: 30, tourEverySec: 50 });
  });

  it('override Dinapos diabaikan di PARIS', () => {
    const engine = new Engine();
    for (const action of ['set_batch_capacity', 'set_menu_interval_sec', 'rotate_menu', 'tour_now']) {
      engine.override({ action, value: 6 });
    }
    assert.equal('dining' in engine.getState(), false);
    engine.dispose();
  });

  it('ganti Truck Cafe ke Restoran tidak mengosongkan; menu ikut tema, interval dipertahankan', () => {
    const t = createEngine();
    t.comment('u1', '13');
    t.override('set_menu_interval_sec', 90);
    t.engine.applySetup({ theme: 'restoran' });
    const state = t.engine.getState();
    assert.equal(state.lanes.regular.visible[0].order.name, 'STMJ');
    assert.equal(state.menu.total, 23);
    assert.equal(state.menu.everySec, 90);
    t.comment('u2', '23');
    assert.equal(t.engine.queue.size, 2);
    t.engine.applySetup({ theme: 'minimarket' });
    assert.equal(t.engine.queue.size, 0);
    assert.equal(t.engine.getState().dining, null);
    assert.equal(t.engine.getState().menu.total, 10);
    t.engine.dispose();
  });

  it('simulasi gift atas nama pelanggan antre menyalip', () => {
    const t = createEngine();
    for (let i = 1; i <= 4; i += 1) t.comment(`u${i}`, '1');
    t.engine.simulate({ kind: 'gift', value: { coins: 1, userId: 'u4' } });
    assert.deepEqual(t.engine.getState().lanes.regular.visible.map((entry) => entry.userId), ['u1', 'u2', 'u4', 'u3']);
    t.engine.dispose();
  });

  it('user diblokir keluar dari kursi, clear_queue mengosongkan semuanya', () => {
    const t = createEngine();
    t.comment('u1', '1');
    t.clock.advance(5000);
    t.override('block_user', 'u1');
    assert.equal(t.engine.queue.size, 0);
    t.comment('u2', '1');
    t.clock.advance(5000);
    t.override('clear_queue');
    assert.equal(t.engine.queue.size, 0);
    t.engine.dispose();
  });

  it('queue_overload dihitung dari semua blok', () => {
    const t = createEngine();
    for (let i = 1; i <= 8; i += 1) t.comment(`u${i}`, '1');
    t.clock.advance(60000);
    const queued = 50 - t.engine.queue.size;
    for (let i = 0; i <= queued; i += 1) t.comment(`x${i}`, '1');
    t.engine.dispose();
    assert.deepEqual(t.alerts.map((alert) => alert.code), [ALERT_CODES.QUEUE_OVERLOAD]);
    assert.match(t.alerts[0].message, /pelanggan/);
  });

  it('sequence ada di state sepanjang Big Spender; state dikirim sebelum effect', () => {
    const t = createEngine();
    const log = [];
    t.engine.emitState = (state) => log.push(['state', state.sequence?.phase ?? null]);
    t.engine.emitEffect = (effect) => log.push(['effect', effect.type]);
    t.engine.simulate({ kind: 'gift', value: { coins: 100 } });
    assert.deepEqual(log, [['state', 'walking'], ['effect', 'spotlight'], ['effect', 'batch_treat']]);
    t.clock.advance(6000);
    // Stage yang di-refresh di tengah urutan mendapat keadaan yang sama dari getState().
    assert.equal(t.engine.getState().sequence.phase, 'cheering');
    assert.equal(t.engine.getState().lanes.vvip.visible.length, 0);
    t.clock.advance(2000);
    assert.equal(t.engine.getState().sequence, null);
    assert.equal(t.engine.getState().lanes.vvip.visible.length, 1);
    t.engine.dispose();
  });

  it('tour_now dan tur berkala mengirim rangkuman dari template TTS tema', () => {
    const t = createEngine();
    for (let i = 1; i <= 3; i += 1) t.comment(`u${i}`, '1');
    t.clock.advance(12000);
    t.override('tour_now');
    const tour = t.effects.find((effect) => effect.type === EFFECTS.BATCH_TOUR);
    assert.equal(tour.data.summary, 'Batch ini ada 3 pelanggan, ada u1, u2, dan lainnya.');
    t.engine.dispose();
  });

  it('rotasi menu mengirim menu_rotate dengan menu yang baru', () => {
    const t = createEngine();
    t.override('rotate_menu');
    assert.deepEqual(t.effects, [{ type: EFFECTS.MENU_ROTATE, data: { visible: t.states.at(-1).menu.visible } }]);
    t.engine.dispose();
  });

  it('komentar bebas: bubble jika avatarnya di layar, pejalan kaki jika tidak', () => {
    const t = createEngine();
    for (let i = 1; i <= 8; i += 1) t.comment(`u${i}`, '1');
    t.effects.length = 0;
    t.comment('u1', 'enak nih');
    t.comment('u1', '13'); // angka menu dari yang sudah punya pesanan: diabaikan
    t.comment('tamu', 'halo semua');
    t.comment('u8', 'masih antre'); // di luar 6 yang tampil
    t.engine.dispose();
    assert.deepEqual(t.effects.map((effect) => effect.type), [EFFECTS.CHAT_BUBBLE, EFFECTS.CHAT_WALKER, EFFECTS.CHAT_WALKER]);
    assert.deepEqual(t.effects[0].data, {
      entryId: t.engine.queue.find('u1').entry.id,
      text: 'enak nih',
      speak: false,
    });
  });

  it('chat_bubble speak hanya jika TTS chat diizinkan operator', () => {
    const t = createEngine();
    t.override('set_chat_tts', true);
    t.comment('u1', '1');
    t.effects.length = 0;
    t.comment('u1', 'enak nih');
    t.engine.dispose();
    assert.equal(t.effects[0].data.speak, true);
  });

  it('log sesi mencatat produk dan tema untuk replay', async () => {
    const logged = [];
    const callbacks = {};
    const engine = new Engine({
      eventLog: { start() {}, stop() {}, write: (event) => logged.push(event) },
      createTikTok: (handlers) => Object.assign(callbacks, handlers) && {
        status: 'disconnected',
        connect: async () => {},
        disconnect: async () => {},
      },
    });
    engine.applySetup({ product: 'dinapos', username: 'akun_uji' });
    logged.length = 0;
    await engine.connectTikTok();
    callbacks.onEvent({ type: 'comment', userId: 'tt-1', username: 'a', avatarUrl: '', value: '13 bungkus' });
    engine.dispose();
    assert.deepEqual(logged[0], { type: 'setup', product: 'dinapos', theme: 'truck-cafe' });
    assert.equal(logged[1].value, '13 bungkus');
  });

  it('dispose menghentikan semua timer', () => {
    const t = createEngine();
    for (let i = 1; i <= 10; i += 1) t.comment(`u${i}`, '1');
    t.engine.simulate({ kind: 'gift', value: { coins: 25 } });
    t.clock.advance(12000);
    t.engine.dispose();
    assert.equal(t.clock.timers.size, 0);
  });
});
