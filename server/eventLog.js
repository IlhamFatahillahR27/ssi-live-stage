// Log event TikTok ke file untuk debugging dan replay (scripts/replay.js).
// Satu baris JSON per event: { t, ...event } dengan `t` = waktu epoch milidetik.
// Berisi data penonton, jadi disimpan sebagai .log (diabaikan git).

import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const safeName = (name) => String(name).replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 50) || 'unknown';

export class EventLog {
  /** @param {string} directory folder log, dibuat jika belum ada */
  constructor(directory, now = Date.now) {
    this.directory = directory;
    this.now = now;
    this.file = null;
    this.failed = false;
  }

  /** Mulai file baru untuk satu sesi siaran. */
  start(username) {
    this.failed = false;
    try {
      mkdirSync(this.directory, { recursive: true });
      this.file = join(this.directory, `events-${safeName(username)}-${this.now()}.log`);
    } catch (error) {
      this._fail(error);
    }
    return this.file;
  }

  write(event) {
    if (!this.file) return;
    try {
      appendFileSync(this.file, `${JSON.stringify({ t: this.now(), ...event })}\n`);
    } catch (error) {
      this._fail(error);
    }
  }

  stop() {
    this.file = null;
  }

  // Gagal menulis log tidak boleh mengganggu siaran.
  _fail(error) {
    this.file = null;
    if (this.failed) return;
    this.failed = true;
    console.error(`Log event dimatikan: ${error.message}`);
  }
}
