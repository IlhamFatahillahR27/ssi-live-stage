// Alur dine-in Dinapos (spec 2-5, kontrak bagian 4-5): antrean kasir, takeaway, area tunggu, kursi,
// batch, pramusaji, dan ruang VVIP. Server adalah satu-satunya sumber state.
//
// Tiap mutasi diakhiri `_commit()`, yang menggerakkan semua blok (`_reconcile`) lalu memberi tahu engine.
//
// Belum ada di sini (Tahap 2): urutan Big Spender, tur spotlight batch, dan effect `batch_end`.
// Gift yang menembus 100 coin sementara diperlakukan sebagai VVIP.

import { EFFECTS, LANES, ORDER_MODES, PHASES } from '../shared/events.js';
import { DINAPOS } from '../shared/products/index.js';
import { GIFT_TIERS, GiftLedger } from './giftLedger.js';

/** Jumlah varian tampilan chibi (kontrak bagian 5). */
const LOOK_COUNT = 6;

export const BATCH_PHASES = {
  FILLING: 'filling',
  EATING: 'eating',
  DISPERSING: 'dispersing',
  CLEANING: 'cleaning',
};

const SEAT_STATES = {
  FREE: 'free',
  OCCUPIED: 'occupied',
  DIRTY: 'dirty',
};

/** Pengaturan operator -> kunci rentang di rules.dining. */
const SETTING_RANGES = {
  capacity: 'capacityRange',
  eatSec: 'eatSecRange',
  idleStaySec: 'idleStaySecRange',
  tourEverySec: 'tourEverySecRange',
};

const freeSeat = () => ({ entry: null, dirty: false });

export class DineInManager {
  /**
   * @param {object} options
   * @param {object} [options.product] definisi produk (default Dinapos)
   * @param {() => object[]} [options.getMenu] seluruh menu tema aktif
   * @param {() => object[]} [options.getVisibleMenu] menu yang sedang tampil (untuk pesanan acak dari gift)
   * @param {() => number} [options.getServiceMultiplier] pengali lama fase (Happy Hour < 1), dibaca tiap fase baru
   * @param {() => void} [options.onChange] dipanggil setiap state berubah
   * @param {Function} [options.schedule] pengganti setTimeout (untuk test)
   * @param {Function} [options.cancel] pengganti clearTimeout (untuk test)
   * @param {() => number} [options.random] pengganti Math.random (untuk test)
   * @param {() => number} [options.now] pengganti Date.now (untuk test)
   */
  constructor({
    product = DINAPOS,
    getMenu = () => [],
    getVisibleMenu = getMenu,
    getServiceMultiplier = () => 1,
    onChange = () => {},
    schedule = setTimeout,
    cancel = clearTimeout,
    random = Math.random,
    now = Date.now,
  } = {}) {
    this.product = product;
    this.getMenu = getMenu;
    this.getVisibleMenu = getVisibleMenu;
    this.getServiceMultiplier = getServiceMultiplier;
    this.onChange = onChange;
    this.schedule = schedule;
    this.cancel = cancel;
    this.random = random;
    this.now = now;
    this.nextId = 1;
    this.ledger = new GiftLedger();

    const { dining } = product.rules;
    this.settings = {
      capacity: dining.capacity,
      eatSec: dining.eatMs / 1000,
      idleStaySec: dining.idleStayMs / 1000,
      tourEverySec: dining.tourEveryMs / 1000,
    };

    // `regular` = antrean kasir, `vvip` = ruang VVIP.
    this.lanes = {
      [LANES.REGULAR]: { entries: [] },
      [LANES.VVIP]: { entries: [] },
    };
    this.waiting = [];
    this.seats = Array.from({ length: this.settings.capacity }, freeSeat);
    this.batch = { number: 1, phase: BATCH_PHASES.FILLING, endsAt: null };

    // Satu timer per peran: kasir, pramusaji, dan batch. Jalan ke kursi dan VVIP punya timer per entri.
    this.cashierTimer = null;
    this.waiterTimer = null;
    this.serving = null;
    this.batchTimer = null;
    this.entryTimers = new Map();
    // Titik hitung batas santai dan waktu makan, beserta pengali yang berlaku saat itu.
    this.activity = { at: 0, multiplier: 1 };
    this.eating = { at: 0, multiplier: 1 };
  }

  get rules() {
    return this.product.rules;
  }

  /** Jumlah pelanggan di semua blok. */
  get size() {
    return (
      this.lanes[LANES.REGULAR].entries.length +
      this.lanes[LANES.VVIP].entries.length +
      this.waiting.length +
      this._occupants().length
    );
  }

  /** @returns {{ block: 'regular'|'waiting'|'seat'|'vvip', entry: object, index: number } | null} */
  find(userId) {
    const blocks = [
      [LANES.REGULAR, this.lanes[LANES.REGULAR].entries],
      ['waiting', this.waiting],
      ['seat', this.seats.map((seat) => seat.entry)],
      [LANES.VVIP, this.lanes[LANES.VVIP].entries],
    ];
    for (const [block, entries] of blocks) {
      const index = entries.findIndex((entry) => entry?.userId === userId);
      if (index !== -1) return { block, entry: entries[index], index };
    }
    return null;
  }

  /**
   * Komentar menu: masuk antrean kasir. Diabaikan jika user masih punya pesanan aktif di blok mana pun.
   * @param {object} user
   * @param {{ no: number, mode: string }} order hasil commandParser
   * @returns {object[]} stage:effect yang harus dikirim
   */
  join(user, order) {
    const item = this.getMenu().find((candidate) => candidate.no === order?.no);
    if (!item || this.find(user.userId)) return [];
    const entry = this._createEntry(user, toOrder(item, order.mode));
    this.lanes[LANES.REGULAR].entries.push(entry);
    this._commit();
    return [this._effect(EFFECTS.JOIN, user, { order: { ...entry.order } })];
  }

  /** Gift dengan total `coins`: tip dan salip, atau pindah ke ruang VVIP (spec bagian 5). */
  gift(user, coins) {
    if (!Number.isFinite(coins) || coins <= 0) return [];
    const { tier, total } = this.ledger.add(user.userId, coins, this.rules.coins);
    return tier === GIFT_TIERS.TIP ? this._tip(user, coins) : this._vvip(user, total);
  }

  resetGifts() {
    this.ledger.clear();
  }

  /** Keluarkan pesanan user tanpa animasi (mis. user diblokir). */
  remove(userId) {
    const found = this.find(userId);
    if (!found) return false;
    const { block, entry, index } = found;
    this._stopEntryTimer(entry);
    if (block === 'seat') {
      this.seats[index].entry = null;
      if (this.serving === entry) this._stopWaiter();
    } else if (block === 'waiting') {
      this.waiting.splice(index, 1);
    } else {
      this.lanes[block].entries.splice(index, 1);
      if (block === LANES.REGULAR && index === 0) this._stopCashier();
    }
    this._commit();
    return true;
  }

  /** Kosongkan semua blok. Meja langsung bersih. */
  clear() {
    const used = this._occupants().length > 0;
    this.dispose();
    this.lanes[LANES.REGULAR].entries = [];
    this.lanes[LANES.VVIP].entries = [];
    this.waiting = [];
    this.seats = Array.from({ length: this.settings.capacity }, freeSeat);
    this.batch = { number: this.batch.number + (used ? 1 : 0), phase: BATCH_PHASES.FILLING, endsAt: null };
    this._commit();
  }

  /**
   * Ubah pengaturan operator. Nilai harus bilangan bulat dalam rentang config, selain itu diabaikan.
   * `capacity` berlaku mulai batch berikutnya, yang lain langsung.
   */
  applySettings(settings) {
    let changed = false;
    for (const [key, value] of Object.entries(settings)) {
      if (!Object.hasOwn(SETTING_RANGES, key)) continue;
      const [min, max] = this.rules.dining[SETTING_RANGES[key]];
      if (!Number.isInteger(value) || value < min || value > max) continue;
      this.settings[key] = value;
      changed = true;
    }
    if (changed) this._commit();
    return changed;
  }

  /** Hentikan semua timer. */
  dispose() {
    this._stopCashier();
    this._stopWaiter();
    this._stopBatchTimer();
    for (const handle of this.entryTimers.values()) this.cancel(handle);
    this.entryTimers.clear();
  }

  /** Bagian `lanes` dari state:update. */
  snapshot() {
    return Object.fromEntries(
      Object.entries(this.lanes).map(([name, { entries }]) => [name, this._window(entries, this.rules.maxVisible[name])]),
    );
  }

  /** Bagian `dining` dari state:update (kontrak 4.2). */
  diningSnapshot() {
    return {
      // `capacity` = jumlah kursi yang sedang berlaku; perubahan operator muncul di batch berikutnya.
      settings: { ...this.settings, capacity: this.seats.length },
      seats: this.seats.map(({ entry, dirty }, index) => ({
        index,
        state: entry ? SEAT_STATES.OCCUPIED : dirty ? SEAT_STATES.DIRTY : SEAT_STATES.FREE,
        entry: entry ? publicEntry(entry) : null,
      })),
      waitingArea: this._window(this.waiting, this.rules.maxVisible.waiting),
      batch: { ...this.batch },
    };
  }

  // ---- Gift ----

  _tip(user, coins) {
    const effects = [];
    const cashier = this.lanes[LANES.REGULAR].entries;
    let found = this.find(user.userId);
    let changed = false;

    if (!found) {
      // Belum antre: masuk di belakang sebagai dine-in dengan menu acak, lalu langsung menyalip.
      const entry = this._createEntry(user, this._randomOrder());
      cashier.push(entry);
      found = { block: LANES.REGULAR, entry };
      effects.push(this._effect(EFFECTS.JOIN, user, { order: { ...entry.order } }));
      changed = true;
    }
    if (found.block === LANES.REGULAR && found.entry.phase === PHASES.QUEUED) {
      const positions = this._overtake(found.entry, coins);
      if (positions > 0) {
        effects.push(this._effect(EFFECTS.OVERTAKE, user, { entryId: found.entry.id, positions }));
        changed = true;
      }
    }
    effects.push(this._effect(EFFECTS.TIP, user, { coins }));
    if (changed) this._commit();
    return effects;
  }

  /** Naik satu posisi per coin, berhenti di belakang pelanggan yang sedang dilayani kasir. */
  _overtake(entry, coins) {
    const { overtakePerCoin, overtakeMaxPerGift } = this.rules.gift;
    const entries = this.lanes[LANES.REGULAR].entries;
    const index = entries.indexOf(entry);
    const floor = entries[0].phase === PHASES.QUEUED ? 0 : 1;
    const steps = Math.min(Math.floor(coins * overtakePerCoin), overtakeMaxPerGift ?? Infinity);
    const target = Math.max(floor, index - steps);
    entries.splice(index, 1);
    entries.splice(target, 0, entry);
    return index - target;
  }

  /** Pindah ke ruang VVIP. Yang sudah di kasir atau lebih jauh hanya mendapat spotlight. */
  _vvip(user, total) {
    const cashier = this.lanes[LANES.REGULAR].entries;
    const room = this.lanes[LANES.VVIP].entries;
    const found = this.find(user.userId);
    let entry = null;

    if (!found) {
      entry = this._createEntry(user, this._randomOrder());
    } else if (found.block === LANES.REGULAR && found.entry.phase === PHASES.QUEUED) {
      [entry] = cashier.splice(found.index, 1);
    }
    if (entry) {
      entry.paid = true;
      room.push(entry);
      this._commit();
    }
    return [this._effect(EFFECTS.SPOTLIGHT, user, { coins: total })];
  }

  _randomOrder() {
    const visible = this.getVisibleMenu();
    const { no } = visible[Math.floor(this.random() * visible.length)];
    return toOrder(this.getMenu().find((item) => item.no === no), ORDER_MODES.DINEIN);
  }

  // ---- Penggerak ----

  _commit() {
    this._reconcile();
    this.onChange();
  }

  _reconcile() {
    if (this.batch.phase === BATCH_PHASES.FILLING) {
      this._applyCapacity();
      this._seatWaiting();
    }
    this._pumpCashier();
    this._pumpWaiter();
    this._pumpRoom();
    this._evaluateBatch();
  }

  // ---- Kasir ----

  /** Kasir memanggil pelanggan terdepan, kecuali area tunggu penuh (FIFO: takeaway ikut menunggu). */
  _pumpCashier() {
    const front = this.lanes[LANES.REGULAR].entries[0];
    if (front?.phase === PHASES.QUEUED && this.waiting.length < this.rules.maxVisible.waiting) {
      this._atCashier(front, PHASES.AT_GATE);
    }
  }

  _atCashier(entry, phase) {
    this._stopCashier();
    entry.phase = phase;
    this.cashierTimer = this.schedule(() => {
      this.cashierTimer = null;
      this._advanceCashier(entry);
    }, this._duration(this.rules.serviceMs[phase]));
  }

  _advanceCashier(entry) {
    const entries = this.lanes[LANES.REGULAR].entries;
    if (entries[0] !== entry) return;

    if (entry.phase === PHASES.AT_GATE && !entry.paid) {
      this._atCashier(entry, PHASES.PAYING);
    } else if (entry.phase === PHASES.AT_GATE || entry.phase === PHASES.PAYING) {
      entry.paid = true;
      if (entry.order.mode === ORDER_MODES.TAKEAWAY) {
        this._atCashier(entry, PHASES.HANDOVER);
      } else {
        entries.shift();
        entry.phase = PHASES.WAITING_SEAT;
        this.waiting.push(entry);
      }
    } else if (entry.phase === PHASES.HANDOVER) {
      this._atCashier(entry, PHASES.EXITING);
    } else {
      entries.shift();
    }
    this._commit();
  }

  // ---- Kursi dan pramusaji ----

  _occupants() {
    return this.seats.map((seat) => seat.entry).filter(Boolean);
  }

  /** Kapasitas baru hanya dipakai saat batch kosong. */
  _applyCapacity() {
    if (this.seats.length === this.settings.capacity || this._occupants().length > 0) return;
    this.seats = Array.from({ length: this.settings.capacity }, freeSeat);
  }

  _seatWaiting() {
    for (const seat of this.seats) {
      if (this.waiting.length === 0) return;
      if (seat.entry || seat.dirty) continue;
      const entry = this.waiting.shift();
      seat.entry = entry;
      entry.phase = PHASES.TO_SEAT;
      this._touch();
      this._later(entry, this.rules.serviceMs.to_seat, () => {
        entry.phase = PHASES.SEATED;
        this._touch();
      });
    }
  }

  /** Satu pramusaji: mengantar ke penghuni yang belum disajikan, satu per satu. */
  _pumpWaiter() {
    if (this.waiterTimer !== null || this.batch.phase !== BATCH_PHASES.FILLING) return;
    const next = this._occupants().find((entry) => entry.phase === PHASES.SEATED && !entry.served);
    if (!next) return;
    this.serving = next;
    this.waiterTimer = this.schedule(() => {
      this.waiterTimer = null;
      this.serving = null;
      next.served = true;
      this._touch();
      this._commit();
    }, this._duration(this.rules.serviceMs.servePerSeat));
  }

  // ---- Batch ----

  /** Catat aktivitas terakhir di meja: awal hitungan batas santai. */
  _touch() {
    this.activity = { at: this.now(), multiplier: this.getServiceMultiplier() };
  }

  /** Tentukan apakah batch sedang makan, menunggu batas santai, atau belum punya tenggat. */
  _evaluateBatch() {
    const { phase } = this.batch;
    if (phase !== BATCH_PHASES.FILLING && phase !== BATCH_PHASES.EATING) return;

    const occupants = this._occupants();
    const full = occupants.length === this.seats.length;
    if (full && occupants.every((entry) => entry.phase === PHASES.SEATED && entry.served)) {
      if (phase !== BATCH_PHASES.EATING) {
        this.batch.phase = BATCH_PHASES.EATING;
        this.eating = { at: this.now(), multiplier: this.getServiceMultiplier() };
      }
      this._disperseAt(this.eating.at + Math.round(this.settings.eatSec * 1000 * this.eating.multiplier));
      return;
    }

    this.batch.phase = BATCH_PHASES.FILLING;
    const relaxing = occupants.length > 0 && !full && this.lanes[LANES.REGULAR].entries.length === 0;
    if (relaxing) {
      this._disperseAt(this.activity.at + Math.round(this.settings.idleStaySec * 1000 * this.activity.multiplier));
    } else {
      this._stopBatchTimer();
      this.batch.endsAt = null;
    }
  }

  _disperseAt(endsAt) {
    if (this.batchTimer !== null && this.batch.endsAt === endsAt) return;
    this._batchStep(this.batch.phase, endsAt, () => this._disperse());
  }

  /** Masuk `phase` yang selesai pada `endsAt`. */
  _batchStep(phase, endsAt, next) {
    this._stopBatchTimer();
    this.batch.phase = phase;
    this.batch.endsAt = endsAt;
    this.batchTimer = this.schedule(() => {
      this.batchTimer = null;
      next();
    }, Math.max(0, endsAt - this.now()));
  }

  /** Seluruh penghuni berdiri dan keluar bersama, lalu meja dibersihkan, lalu batch baru. */
  _disperse() {
    this._stopWaiter();
    for (const entry of this._occupants()) {
      this._stopEntryTimer(entry);
      entry.phase = PHASES.EXITING;
    }
    const exitMs = this._duration(this.rules.serviceMs.exiting);
    this._batchStep(BATCH_PHASES.DISPERSING, this.now() + exitMs, () => this._cleanTables());
    this._commit();
  }

  _cleanTables() {
    this.seats = this.seats.map((seat) => ({ entry: null, dirty: seat.entry !== null || seat.dirty }));
    const cleanMs = this._duration(this.rules.serviceMs.clean);
    this._batchStep(BATCH_PHASES.CLEANING, this.now() + cleanMs, () => this._nextBatch());
    this._commit();
  }

  _nextBatch() {
    this.seats = this.seats.map(freeSeat);
    this.batch = { number: this.batch.number + 1, phase: BATCH_PHASES.FILLING, endsAt: null };
    this._commit();
  }

  // ---- Ruang VVIP ----

  /** Tamu terdepan masuk selama ruang belum penuh; sisanya tetap `queued`. */
  _pumpRoom() {
    const room = this.lanes[LANES.VVIP].entries;
    let active = room.filter((entry) => entry.phase !== PHASES.QUEUED).length;
    for (const entry of room) {
      if (active >= this.rules.maxVisible.vvip) return;
      if (entry.phase !== PHASES.QUEUED) continue;
      active += 1;
      this._hostGuest(entry);
    }
  }

  /** Jalan ke ruang, disajikan pelayan VVIP, tinggal `stayMs` sejak duduk, lalu pergi. */
  _hostGuest(entry) {
    const { serviceMs, vvip } = this.rules;
    entry.phase = PHASES.TO_SEAT;
    this._later(entry, serviceMs.to_seat, () => {
      entry.phase = PHASES.SEATED;
      this._later(entry, serviceMs.servePerSeat, () => {
        entry.served = true;
        this._later(entry, vvip.stayMs - serviceMs.servePerSeat, () => {
          entry.phase = PHASES.EXITING;
          this._later(entry, serviceMs.exiting, () => {
            const room = this.lanes[LANES.VVIP].entries;
            room.splice(room.indexOf(entry), 1);
          });
        });
      });
    });
  }

  // ---- Timer ----

  _duration(ms) {
    return Math.round(ms * this.getServiceMultiplier());
  }

  /** Timer milik satu entri. Setelah `fn`, state di-commit. */
  _later(entry, ms, fn) {
    this._stopEntryTimer(entry);
    const handle = this.schedule(() => {
      this.entryTimers.delete(entry.id);
      fn();
      this._commit();
    }, this._duration(ms));
    this.entryTimers.set(entry.id, handle);
  }

  _stopEntryTimer(entry) {
    if (!this.entryTimers.has(entry.id)) return;
    this.cancel(this.entryTimers.get(entry.id));
    this.entryTimers.delete(entry.id);
  }

  _stopCashier() {
    if (this.cashierTimer !== null) this.cancel(this.cashierTimer);
    this.cashierTimer = null;
  }

  _stopWaiter() {
    if (this.waiterTimer !== null) this.cancel(this.waiterTimer);
    this.waiterTimer = null;
    this.serving = null;
  }

  _stopBatchTimer() {
    if (this.batchTimer !== null) this.cancel(this.batchTimer);
    this.batchTimer = null;
  }

  // ---- Bentuk data ----

  _createEntry(user, order) {
    return {
      id: `e${this.nextId++}`,
      userId: user.userId,
      username: user.username,
      avatarUrl: user.avatarUrl ?? '',
      phase: PHASES.QUEUED,
      paid: false,
      isNpc: Boolean(user.isNpc),
      order,
      look: 1 + Math.floor(this.random() * LOOK_COUNT),
      served: false,
    };
  }

  _window(entries, max) {
    return { visible: entries.slice(0, max).map(publicEntry), waiting: Math.max(0, entries.length - max) };
  }

  _effect(type, user, data) {
    return { type, user: { username: user.username, avatarUrl: user.avatarUrl ?? '' }, data };
  }
}

const toOrder = ({ no, name, category, asset }, mode) => ({ no, name, category, asset, mode });

function publicEntry({ id, userId, username, avatarUrl, phase, paid, isNpc, order, look, served }) {
  return { id, userId, username, avatarUrl, phase, paid, isNpc, order: { ...order }, look, served };
}
