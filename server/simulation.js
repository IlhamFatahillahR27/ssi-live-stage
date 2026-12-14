// Penonton tiruan untuk tombol simulasi di panel kontrol.

const FIRST_NAMES = [
  'budi', 'siti', 'andi', 'rina', 'dewi', 'joko', 'wati', 'agus', 'maya', 'dimas',
  'putri', 'fajar', 'nisa', 'rizky', 'lestari', 'bayu', 'citra', 'eko', 'tika', 'hendra',
];

export class SimulatedUsers {
  constructor(random = Math.random) {
    this.random = random;
    this.counter = 0;
  }

  /** Penonton baru. `avatarUrl` kosong sehingga stage menampilkan fallback inisial. */
  next() {
    this.counter += 1;
    const name = FIRST_NAMES[Math.floor(this.random() * FIRST_NAMES.length)];
    return { userId: `sim-${this.counter}`, username: `${name}_${this.counter}`, avatarUrl: '' };
  }
}
