// GET /api/avatar?u={userId}: proxy dan cache foto profil.
// URL foto dari TikTok bisa kedaluwarsa, jadi stage tidak pernah memakainya langsung.
// Gagal mengambil foto = 404 (stage menampilkan inisial).

const MAX_BYTES = 1024 * 1024;
const FETCH_TIMEOUT_MS = 5000;

/** Hanya https ke host bernama. Alamat IP dan localhost ditolak. */
function isAllowedUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  const host = url.hostname;
  if (host === 'localhost' || host.endsWith('.localhost') || host.includes(':')) return false;
  return !/^\d+(\.\d+){3}$/.test(host);
}

export class AvatarProxy {
  /**
   * @param {object} options
   * @param {(userId: string) => string|undefined} options.getSource URL asli foto profil
   * @param {typeof fetch} [options.fetchImpl]
   * @param {number} [options.ttlMs] umur cache sebelum diambil ulang
   * @param {number} [options.maxEntries]
   */
  constructor({ getSource, fetchImpl = fetch, ttlMs = 60 * 60 * 1000, maxEntries = 500, now = Date.now }) {
    this.getSource = getSource;
    this.fetchImpl = fetchImpl;
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.now = now;
    this.cache = new Map(); // userId -> { buffer, type, at }
    this.pending = new Map(); // userId -> Promise, supaya permintaan bersamaan hanya satu fetch
  }

  /** @returns {Promise<{buffer: Buffer, type: string}|null>} */
  async get(userId) {
    const cached = this.cache.get(userId);
    if (cached && this.now() - cached.at < this.ttlMs) return cached;

    if (!this.pending.has(userId)) {
      const job = this._fetch(userId).finally(() => this.pending.delete(userId));
      this.pending.set(userId, job);
    }
    const fresh = await this.pending.get(userId);
    // Ambil ulang gagal (URL kedaluwarsa): foto lama lebih baik daripada inisial.
    return fresh ?? cached ?? null;
  }

  async _fetch(userId) {
    const source = this.getSource(userId);
    if (!source || !isAllowedUrl(source)) return null;
    try {
      const response = await this.fetchImpl(source, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      const type = response.headers.get('content-type') ?? '';
      if (!response.ok || !type.startsWith('image/')) return null;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length === 0 || buffer.length > MAX_BYTES) return null;
      const entry = { buffer, type, at: this.now() };
      this.cache.delete(userId);
      this.cache.set(userId, entry);
      if (this.cache.size > this.maxEntries) this.cache.delete(this.cache.keys().next().value);
      return entry;
    } catch {
      return null;
    }
  }

  /** Handler Express. */
  handler = async (req, res) => {
    const userId = typeof req.query.u === 'string' ? req.query.u : '';
    const avatar = userId ? await this.get(userId) : null;
    if (!avatar) {
      res.status(404).end();
      return;
    }
    res.set({ 'Content-Type': avatar.type, 'Cache-Control': 'public, max-age=3600' });
    res.send(avatar.buffer);
  };
}
