// Memilih pengelola antrean sesuai produk dan flow tema (docs/dinapos/kontrak.md bagian 9.1).

import { FLOWS, LANES } from '../shared/events.js';
import { getFlow } from '../shared/products/index.js';
import { QueueManager } from './queueManager.js';

/**
 * Pengganti sementara untuk flow yang belum dibangun (Dinapos dine-in: Tahap 1, Minimarket: Tahap 6).
 * Menerima perintah yang sama dengan QueueManager tetapi antreannya selalu kosong.
 */
class PendingFlow {
  constructor() {
    this.nextId = 1;
    this.lanes = { [LANES.REGULAR]: { entries: [] }, [LANES.VVIP]: { entries: [] } };
  }

  get size() {
    return 0;
  }

  join() {
    return [];
  }

  gift() {
    return [];
  }

  find() {
    return null;
  }

  remove() {
    return false;
  }

  snapshot() {
    return { [LANES.REGULAR]: { visible: [], waiting: 0 }, [LANES.VVIP]: { visible: [], waiting: 0 } };
  }

  clear() {}

  resetGifts() {}

  dispose() {}
}

/**
 * @param {object} product definisi produk
 * @param {string} theme tema aktif
 * @param {object} deps opsi QueueManager (getGateMode, onChange, penjadwal, random)
 * @throws jika flow tema belum dikenal (mis. `clinic`)
 */
export function createFlow(product, theme, deps = {}) {
  const flow = getFlow(product, theme);
  if (!Object.values(FLOWS).includes(flow)) throw new Error(`Flow tidak dikenal: ${flow}`);
  if (product.ordering?.type === 'menu') return new PendingFlow();
  return new QueueManager({ ...deps, product });
}
