// Akumulasi coin per user dalam satu sesi live, berjenjang per siklus `batchMin`.
// Dipakai bersama oleh QueueManager dan DineInManager supaya aturannya tidak berbeda.

const TRACK_LIMIT = 5000;

export const GIFT_TIERS = {
  TIP: 'tip',
  VVIP: 'vvip',
  BATCH: 'batch',
};

export class GiftLedger {
  constructor() {
    // userId -> { total, vvip }. `vvip` true jika siklus 100 coin ini sudah memicu VVIP.
    this.totals = new Map();
  }

  /**
   * Catat satu gift (coin per gift x jumlah combo).
   * - akumulasi < vvipMin: tip.
   * - akumulasi mencapai vvipMin (sekali per siklus), atau satu gift >= vvipMin: VVIP.
   * - akumulasi mencapai batchMin: batch. Akumulasi menjadi sisanya (`total % batchMin`) dan status
   *   VVIP siklus direset.
   * @returns {{ tier: string, total: number }} `total` = akumulasi yang tercapai (untuk spotlight)
   */
  add(userId, coins, { vvipMin, batchMin }) {
    const previous = this.totals.get(userId) ?? { total: 0, vvip: false };
    const total = previous.total + coins;

    if (total >= batchMin) {
      this._set(userId, { total: total % batchMin, vvip: false });
      return { tier: GIFT_TIERS.BATCH, total };
    }
    if (coins >= vvipMin || (total >= vvipMin && !previous.vvip)) {
      this._set(userId, { total, vvip: true });
      return { tier: GIFT_TIERS.VVIP, total };
    }
    this._set(userId, { total, vvip: previous.vvip });
    return { tier: GIFT_TIERS.TIP, total };
  }

  clear() {
    this.totals.clear();
  }

  _set(userId, value) {
    this.totals.delete(userId);
    this.totals.set(userId, value);
    if (this.totals.size > TRACK_LIMIT) this.totals.delete(this.totals.keys().next().value);
  }
}
