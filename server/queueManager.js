// Antrean kendaraan: jalur reguler (FIFO) dan jalur VVIP, sliding window, siklus layanan,
// traktir, dan anti-duplikat. Server adalah satu-satunya sumber state (ROADMAP bagian 5).

import { EFFECTS, GATE_MODES, LANES, PHASES, VEHICLES } from '../shared/events.js';
import { PARIS, resolveServiceMs } from '../shared/products/index.js';

const REGULAR_VEHICLES = [VEHICLES.MOTOR, VEHICLES.MOBIL, VEHICLES.BUS];
const GIFT_TRACK_LIMIT = 5000;

export class QueueManager {
  /**
   * @param {object} options
   * @param {object} [options.product] definisi produk (default PARIS)
   * @param {() => string} [options.getGateMode] mode gate saat ini, menentukan lama tiap phase
   * @param {() => number} [options.getServiceMultiplier] pengali lama phase (Fever Mode < 1), dibaca tiap phase baru
   * @param {() => void} [options.onChange] dipanggil setiap state antrean berubah
   * @param {Function} [options.schedule] pengganti setTimeout (untuk test)
   * @param {Function} [options.cancel] pengganti clearTimeout (untuk test)
   * @param {() => number} [options.random] pengganti Math.random (untuk test)
   */
  constructor({
    product = PARIS,
    getGateMode = () => GATE_MODES.MANLESS,
    getServiceMultiplier = () => 1,
    onChange = () => {},
    schedule = setTimeout,
    cancel = clearTimeout,
    random = Math.random,
  } = {}) {
    this.product = product;
    this.getGateMode = getGateMode;
    this.getServiceMultiplier = getServiceMultiplier;
    this.onChange = onChange;
    this.schedule = schedule;
    this.cancel = cancel;
    this.random = random;
    this.nextId = 1;
    // Akumulasi coin per user dalam satu sesi live: userId -> { total, vvip }. `vvip` true jika
    // siklus 100 coin ini sudah memicu VVIP.
    this.giftTotals = new Map();
    this.lanes = {
      [LANES.REGULAR]: { name: LANES.REGULAR, entries: [], timer: null },
      [LANES.VVIP]: { name: LANES.VVIP, entries: [], timer: null },
    };
  }

  get rules() {
    return this.product.rules;
  }

  /** Kendaraan aktif milik user (di jalur mana pun), atau null. */
  find(userId) {
    for (const lane of Object.values(this.lanes)) {
      const index = lane.entries.findIndex((entry) => entry.userId === userId);
      if (index !== -1) return { lane, entry: lane.entries[index], index };
    }
    return null;
  }

  /** Jumlah seluruh kendaraan yang antre atau sedang dilayani. */
  get size() {
    return Object.values(this.lanes).reduce((total, lane) => total + lane.entries.length, 0);
  }

  /**
   * Komentar menu: user masuk antrean reguler. Diabaikan jika user sudah punya kendaraan aktif.
   * @param {object} user
   * @param {{ vehicle: string } | string} order hasil commandParser, atau nama kendaraan
   * @returns {object[]} stage:effect yang harus dikirim
   */
  join(user, order) {
    const vehicle = typeof order === 'string' ? order : order?.vehicle;
    if (!REGULAR_VEHICLES.includes(vehicle) || this.find(user.userId)) return [];
    this._add(LANES.REGULAR, user, vehicle);
    this._changed();
    return [this._effect(EFFECTS.JOIN, user, { vehicle })];
  }

  /**
   * Gift dengan total `coins` (coin per gift x jumlah combo, dihitung saat combo selesai).
   * Coin diakumulasi per user dalam satu sesi, berjenjang per siklus `batchMin`:
   * - akumulasi < vvipMin: tip (coin gift ini).
   * - akumulasi mencapai vvipMin (sekali per siklus), atau satu gift >= vvipMin: VVIP dan spotlight.
   * - akumulasi mencapai batchMin: VVIP, spotlight, dan traktir batch. Akumulasi menjadi sisanya
   *   (`total % batchMin`) dan status VVIP siklus direset.
   * Spotlight membawa total akumulasi yang tercapai.
   */
  gift(user, coins) {
    if (!Number.isFinite(coins) || coins <= 0) return [];
    const { vvipMin, batchMin } = this.rules.coins;
    const previous = this._takeGiftTotal(user.userId);
    const total = previous.total + coins;

    if (total >= batchMin) {
      this._setGiftTotal(user.userId, { total: total % batchMin, vvip: false });
      return this._vvip(user, total, true);
    }
    if (coins >= vvipMin || (total >= vvipMin && !previous.vvip)) {
      this._setGiftTotal(user.userId, { total, vvip: true });
      return this._vvip(user, total, false);
    }
    this._setGiftTotal(user.userId, { total, vvip: previous.vvip });
    return this._tip(user, coins);
  }

  /** Mulai sesi live baru: akumulasi gift semua user dikosongkan. */
  resetGifts() {
    this.giftTotals.clear();
  }

  _takeGiftTotal(userId) {
    return this.giftTotals.get(userId) ?? { total: 0, vvip: false };
  }

  _setGiftTotal(userId, value) {
    this.giftTotals.delete(userId);
    this.giftTotals.set(userId, value);
    if (this.giftTotals.size > GIFT_TRACK_LIMIT) this.giftTotals.delete(this.giftTotals.keys().next().value);
  }

  /** Keluarkan kendaraan user dari antrean tanpa animasi layanan (mis. user diblokir). */
  remove(userId) {
    const found = this.find(userId);
    if (!found) return false;
    const { lane, index } = found;
    lane.entries.splice(index, 1);
    if (index === 0) {
      this._stopTimer(lane);
      this._pump(lane);
    }
    this._changed();
    return true;
  }

  /** Kosongkan semua jalur. */
  clear() {
    for (const lane of Object.values(this.lanes)) {
      this._stopTimer(lane);
      lane.entries = [];
    }
    this._changed();
  }

  /** Hentikan semua timer. Dipanggil saat server berhenti atau test selesai. */
  dispose() {
    for (const lane of Object.values(this.lanes)) this._stopTimer(lane);
  }

  /** Bagian `lanes` dari state:update. */
  snapshot() {
    const result = {};
    for (const lane of Object.values(this.lanes)) {
      const max = this.rules.maxVisible[lane.name];
      result[lane.name] = {
        visible: lane.entries.slice(0, max).map(publicEntry),
        waiting: Math.max(0, lane.entries.length - max),
      };
    }
    return result;
  }

  // ---- Gift ----

  _tip(user, coins) {
    const effects = [];
    if (!this.find(user.userId)) {
      const vehicle = REGULAR_VEHICLES[Math.floor(this.random() * REGULAR_VEHICLES.length)];
      this._add(LANES.REGULAR, user, vehicle);
      effects.push(this._effect(EFFECTS.JOIN, user, { vehicle }));
      this._changed();
    }
    effects.push(this._effect(EFFECTS.TIP, user, { coins }));
    return effects;
  }

  _vvip(user, coins, isBatch) {
    const effects = [];
    const existing = this.find(user.userId);
    let ahead = [];

    if (!existing) {
      this._add(LANES.VVIP, user, VEHICLES.VVIP);
    } else if (existing.lane.name === LANES.REGULAR && existing.entry.phase === PHASES.QUEUED) {
      // Kendaraan di depannya ditraktir, lalu pengirim pindah ke gate VVIP tanpa antre.
      ahead = existing.lane.entries.slice(0, existing.index);
      this._moveToVvip(existing);
    }
    // Pengirim yang sudah di jalur VVIP atau sudah di gate hanya mendapat spotlight.

    effects.push(this._effect(EFFECTS.SPOTLIGHT, user, { coins }));

    const targets = isBatch ? this._onScreen(user.userId, ahead) : ahead;
    const treated = targets.filter((entry) => this._markPaid(entry)).map((entry) => entry.id);
    if (treated.length > 0) {
      effects.push(this._effect(isBatch ? EFFECTS.BATCH_TREAT : EFFECTS.TREAT, user, { entryIds: treated }));
    }

    this._changed();
    return effects;
  }

  /** Semua kendaraan yang tampil di layar (kedua jalur) ditambah `extra`, tanpa pengirim. */
  _onScreen(senderId, extra) {
    const onScreen = Object.values(this.lanes).flatMap((lane) =>
      lane.entries.slice(0, this.rules.maxVisible[lane.name]),
    );
    return [...new Set([...onScreen, ...extra])].filter((entry) => entry.userId !== senderId);
  }

  // ---- Antrean ----

  _add(laneName, user, vehicle) {
    const colors = this.product.vehicles[vehicle].colors;
    const entry = {
      id: `e${this.nextId++}`,
      userId: user.userId,
      username: user.username,
      avatarUrl: user.avatarUrl ?? '',
      vehicle,
      color: colors[Math.floor(this.random() * colors.length)],
      phase: PHASES.QUEUED,
      paid: false,
      isNpc: Boolean(user.isNpc),
    };
    const lane = this.lanes[laneName];
    lane.entries.push(entry);
    this._pump(lane);
    return entry;
  }

  _moveToVvip({ lane, entry, index }) {
    lane.entries.splice(index, 1);
    this.lanes[LANES.VVIP].entries.push(entry);
    this._pump(this.lanes[LANES.VVIP]);
  }

  // ---- Siklus layanan: queued -> at_gate -> paying -> exiting -> keluar ----

  /** Kendaraan terdepan yang masih antre masuk ke gate jika gate kosong. */
  _pump(lane) {
    const front = lane.entries[0];
    if (front?.phase === PHASES.QUEUED) this._enter(lane, front, PHASES.AT_GATE);
  }

  _enter(lane, entry, phase) {
    this._stopTimer(lane);
    entry.phase = phase;
    const base = resolveServiceMs(this.product, { gateMode: this.getGateMode() }, phase);
    const ms = Math.round(base * this.getServiceMultiplier());
    lane.timer = this.schedule(() => this._advance(lane, entry), ms);
  }

  _advance(lane, entry) {
    lane.timer = null;
    if (lane.entries[0] !== entry) return;

    if (entry.phase === PHASES.AT_GATE) {
      // Yang sudah lunas (ditraktir) tidak perlu bayar.
      this._enter(lane, entry, entry.paid ? PHASES.EXITING : PHASES.PAYING);
    } else if (entry.phase === PHASES.PAYING) {
      this._enter(lane, entry, PHASES.EXITING);
    } else {
      lane.entries.shift();
      this._pump(lane);
    }
    this._changed();
  }

  /** Traktir: tandai lunas. Yang sedang membayar langsung lanjut keluar. */
  _markPaid(entry) {
    if (entry.paid || entry.phase === PHASES.EXITING) return false;
    entry.paid = true;
    if (entry.phase === PHASES.PAYING) {
      const lane = Object.values(this.lanes).find((candidate) => candidate.entries[0] === entry);
      if (lane) this._enter(lane, entry, PHASES.EXITING);
    }
    return true;
  }

  _stopTimer(lane) {
    if (lane.timer !== null) this.cancel(lane.timer);
    lane.timer = null;
  }

  _changed() {
    this.onChange();
  }

  _effect(type, user, data) {
    return { type, user: { username: user.username, avatarUrl: user.avatarUrl ?? '' }, data };
  }
}

function publicEntry({ id, userId, username, avatarUrl, vehicle, color, phase, paid, isNpc }) {
  return { id, userId, username, avatarUrl, vehicle, color, phase, paid, isNpc };
}
