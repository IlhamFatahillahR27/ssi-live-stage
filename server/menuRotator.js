// Memilih menu yang tampil di layar (spec 3.3). Tiap kategori punya penunjuk sendiri yang maju sebanyak
// jumlah slotnya setiap pergantian, lalu kembali ke awal. Rotasi hanya mengubah tampilan: nomor menu
// permanen dan pesanan yang sudah masuk tidak berubah.

export class MenuRotator {
  /**
   * @param {object} options
   * @param {{ no: number, name: string, category: string, asset: string }[]} options.items menu tema aktif
   * @param {Record<string, number>} options.slots jumlah slot per kategori
   * @param {number} options.everyMs interval pergantian
   * @param {[number, number]} options.everySecRange rentang interval yang diterima dari operator
   * @param {() => void} [options.onRotate] dipanggil setelah menu yang tampil berganti
   */
  constructor({ items, slots, everyMs, everySecRange, onRotate = () => {}, schedule = setTimeout, cancel = clearTimeout, now = Date.now }) {
    this.items = items;
    this.slots = Object.entries(slots).map(([category, count]) => ({
      count,
      items: items.filter((item) => item.category === category),
      pointer: 0,
    }));
    this.everyMs = everyMs;
    this.everySecRange = everySecRange;
    this.onRotate = onRotate;
    this.schedule = schedule;
    this.cancel = cancel;
    this.now = now;
    this.timer = null;
    this.rotatedAt = now();
    this.rotatesAt = null;
    this._arm();
  }

  /** Menu yang tampil, diurutkan menurut nomor. */
  visible() {
    return this.slots
      .flatMap(({ items, count, pointer }) =>
        Array.from({ length: Math.min(count, items.length) }, (_, i) => items[(pointer + i) % items.length]),
      )
      .sort((a, b) => a.no - b.no)
      .map(({ no, name, category, asset }) => ({ no, name, category, asset }));
  }

  /** Bagian `menu` dari state:update. */
  snapshot() {
    return {
      visible: this.visible(),
      total: this.items.length,
      everySec: this.everyMs / 1000,
      rotatesAt: this.rotatesAt,
    };
  }

  /** Ganti menu sekarang. Hitungan interval dimulai lagi dari saat ini. */
  rotate() {
    for (const slot of this.slots) {
      if (slot.items.length > 0) slot.pointer = (slot.pointer + slot.count) % slot.items.length;
    }
    this.rotatedAt = this.now();
    this._arm();
    this.onRotate();
  }

  /**
   * Ubah interval (detik bulat dalam rentang). Berlaku langsung, dihitung sejak pergantian terakhir.
   * @returns {boolean} false jika nilai ditolak
   */
  setIntervalSec(seconds) {
    const [min, max] = this.everySecRange;
    if (!Number.isInteger(seconds) || seconds < min || seconds > max) return false;
    this.everyMs = seconds * 1000;
    this._arm();
    return true;
  }

  dispose() {
    if (this.timer !== null) this.cancel(this.timer);
    this.timer = null;
  }

  _arm() {
    this.dispose();
    this.rotatesAt = Math.max(this.now(), this.rotatedAt + this.everyMs);
    this.timer = this.schedule(() => {
      this.timer = null;
      this.rotate();
    }, this.rotatesAt - this.now());
    this.timer?.unref?.();
  }
}
