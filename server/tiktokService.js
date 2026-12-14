// Koneksi TikTok Live tanpa login: sambung berdasarkan username, ubah event jadi format
// eventNormalizer, dan pulihkan koneksi sendiri dengan jeda bertahap.
//
// Service ini tidak tahu soal antrean. Hasilnya lewat callback:
//   onEvent(event)          event dalam format eventNormalizer
//   onStatus(connection)    nilai CONNECTION (disconnected/connecting/connected/reconnecting)
//   onAlert({code,message}) untuk panel kontrol (alert:operator)

import {
  ControlEvent,
  InvalidResponseCompositeError,
  InvalidUniqueIdError,
  SignatureRateLimitError,
  TikTokLiveConnection,
  UserOfflineError,
  WebcastEvent,
} from 'tiktok-live-connector';
import { ALERT_CODES, CONNECTION } from '../shared/events.js';
import { normalizeTikTok } from './eventNormalizer.js';

// Nama event library -> nama event eventNormalizer.
const WATCHED = [
  [WebcastEvent.CHAT, 'chat'],
  [WebcastEvent.GIFT, 'gift'],
  [WebcastEvent.FOLLOW, 'follow'],
  [WebcastEvent.SHARE, 'share'],
  [WebcastEvent.LIKE, 'like'],
];

export const RETRY_DELAYS_MS = [5000, 10000, 20000, 40000, 60000];
const SEEN_LIMIT = 5000;

export const FAILURE = {
  OFFLINE: 'offline',
  INVALID_USERNAME: 'invalid_username',
  RATE_LIMIT: 'rate_limit',
  UNKNOWN: 'unknown',
};

/** Bedakan penyebab gagal sambung supaya operator tahu harus berbuat apa. */
export function classifyError(error) {
  for (let current = error, depth = 0; current && depth < 4; current = current.cause ?? current.exception, depth += 1) {
    if (current instanceof UserOfflineError) return FAILURE.OFFLINE;
    // Semua sumber Room ID gagal: akun tidak ada, atau TikTok menolak permintaan kita.
    if (current instanceof InvalidUniqueIdError || current instanceof InvalidResponseCompositeError) return FAILURE.INVALID_USERNAME;
    if (current instanceof SignatureRateLimitError) return FAILURE.RATE_LIMIT;
  }
  const text = String(error?.message ?? '');
  if (/rate.?limit|too many requests|429/i.test(text)) return FAILURE.RATE_LIMIT;
  if (/not.*(live|online)|offline/i.test(text)) return FAILURE.OFFLINE;
  if (/invalid.*(unique|user)|user.*not found/i.test(text)) return FAILURE.INVALID_USERNAME;
  return FAILURE.UNKNOWN;
}

const FAILURE_MESSAGE = {
  [FAILURE.OFFLINE]: (name) => `Akun @${name} tidak sedang live. Mulai live dulu, lalu sambungkan lagi.`,
  [FAILURE.INVALID_USERNAME]: (name) => `Room @${name} tidak ditemukan. Periksa penulisan username di Setup. Jika sudah benar, TikTok mungkin sedang membatasi akses, coba lagi beberapa menit.`,
  [FAILURE.RATE_LIMIT]: () => 'Kena rate limit dari TikTok. Tunggu beberapa menit sebelum menyambung lagi.',
  [FAILURE.UNKNOWN]: (name, error) => `Gagal tersambung ke @${name}: ${error?.message || 'kesalahan tidak dikenal'}.`,
};

// Salah username atau akun tidak live saat pertama kali menyambung tidak dicoba ulang otomatis,
// karena hasilnya sama sampai operator mengubah sesuatu. Rate limit dan galat jaringan dicoba ulang.
const FATAL_ON_FIRST_CONNECT = new Set([FAILURE.OFFLINE, FAILURE.INVALID_USERNAME]);

export class TikTokService {
  /**
   * @param {object} options
   * @param {(event: object) => void} options.onEvent
   * @param {(connection: string) => void} [options.onStatus]
   * @param {(alert: {code: string, message: string}) => void} [options.onAlert]
   * @param {(username: string) => object} [options.createConnection] untuk test
   * @param {number[]} [options.retryDelaysMs]
   * @param {(message: string) => void} [options.log]
   */
  constructor({
    onEvent,
    onStatus = () => {},
    onAlert = () => {},
    createConnection = (username) => new TikTokLiveConnection(username, {}),
    retryDelaysMs = RETRY_DELAYS_MS,
    log = (message) => console.log(`[tiktok] ${message}`),
  }) {
    this.onEvent = onEvent;
    this.onStatus = onStatus;
    this.onAlert = onAlert;
    this.createConnection = createConnection;
    this.retryDelaysMs = retryDelaysMs;
    this.log = log;

    this.status = CONNECTION.DISCONNECTED;
    this.username = '';
    this.connection = null;
    this.attempt = 0;
    this.timer = null;
    this.session = 0; // naik setiap connect()/disconnect() supaya callback sesi lama diabaikan
    this.everConnected = false;
    this.lastAlertKey = '';
    this.seen = new Set();
  }

  /** Mulai sesi baru ke `username`. Sesi sebelumnya (jika ada) diputus dulu. */
  async connect(username) {
    const name = String(username ?? '').trim().replace(/^@/, '');
    if (!name) {
      this._alert(ALERT_CODES.ERROR, 'Username TikTok belum diisi. Isi di Setup, simpan, lalu sambungkan.');
      return;
    }
    await this._teardown();
    this.session += 1;
    this.username = name;
    this.attempt = 0;
    this.everConnected = false;
    this.lastAlertKey = '';
    this.seen.clear();
    this._setStatus(CONNECTION.CONNECTING);
    await this._attempt(this.session);
  }

  /** Putus atas permintaan operator. Tidak ada reconnect setelah ini. */
  async disconnect() {
    this.session += 1;
    await this._teardown();
    this._setStatus(CONNECTION.DISCONNECTED);
  }

  async _attempt(session) {
    const connection = this.createConnection(this.username);
    this.connection = connection;

    for (const [libraryEvent, name] of WATCHED) {
      connection.on(libraryEvent, (data) => this._handle(session, name, data));
    }
    connection.on(ControlEvent.ERROR, ({ info, exception } = {}) => {
      // Galat saat sudah tersambung (mis. pesan rusak) tidak memutus koneksi, cukup dicatat.
      this.log(`error: ${info ?? ''} ${exception?.message ?? ''}`.trim());
    });
    connection.on(ControlEvent.DISCONNECTED, ({ code, reason } = {}) => {
      if (session !== this.session) return;
      this.log(`terputus (code ${code ?? '?'} ${reason ?? ''})`.trim());
      this._onDropped(session);
    });

    try {
      const state = await connection.connect();
      if (session !== this.session) return;
      this.attempt = 0;
      this.everConnected = true;
      this.lastAlertKey = '';
      this.log(`tersambung ke @${this.username}, roomId ${state?.roomId ?? '?'}`);
      this._setStatus(CONNECTION.CONNECTED);
    } catch (error) {
      if (session !== this.session) return;
      this._onFailed(session, error);
    }
  }

  _onFailed(session, error) {
    const failure = classifyError(error);
    this._alert(ALERT_CODES.ERROR, FAILURE_MESSAGE[failure](this.username, error), failure);
    this.log(`gagal sambung: ${failure} (${error?.message ?? error})`);

    if (!this.everConnected && FATAL_ON_FIRST_CONNECT.has(failure)) {
      this._discardConnection();
      this._setStatus(CONNECTION.DISCONNECTED);
      return;
    }
    this._scheduleRetry(session);
  }

  _onDropped(session) {
    if (this.status === CONNECTION.CONNECTED) {
      this._alert(ALERT_CODES.DISCONNECT, 'Koneksi TikTok terputus. Mencoba menyambung ulang otomatis.');
    }
    this._scheduleRetry(session);
  }

  _scheduleRetry(session) {
    this._discardConnection();
    if (this.timer) return;
    const delays = this.retryDelaysMs;
    const delay = delays[Math.min(this.attempt, delays.length - 1)];
    this.attempt += 1;
    this._setStatus(CONNECTION.RECONNECTING);
    this.log(`coba lagi dalam ${delay} ms (percobaan ${this.attempt})`);
    this.timer = setTimeout(() => {
      this.timer = null;
      if (session !== this.session) return;
      this._attempt(session);
    }, delay);
  }

  _handle(session, name, data) {
    if (session !== this.session) return;

    // Pesan lama bisa terkirim dua kali saat baru tersambung.
    const msgId = data?.common?.msgId;
    if (msgId !== undefined && msgId !== null) {
      const key = String(msgId);
      if (this.seen.has(key)) return;
      this.seen.add(key);
      if (this.seen.size > SEEN_LIMIT) this.seen.delete(this.seen.values().next().value);
    }

    let event;
    try {
      event = normalizeTikTok(name, data);
    } catch (error) {
      this.log(`event ${name} diabaikan: ${error.message}`);
      return;
    }
    if (!event) return;
    try {
      this.onEvent(event);
    } catch (error) {
      console.error(`Gagal memproses event ${name}: ${error.message}`);
    }
  }

  _discardConnection() {
    const { connection } = this;
    this.connection = null;
    if (!connection) return;
    connection.removeAllListeners?.();
    // Listener dilepas, jadi galat saat memutus tidak boleh jadi unhandled.
    connection.on?.(ControlEvent.ERROR, () => {});
    Promise.resolve(connection.disconnect?.()).catch(() => {});
  }

  async _teardown() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this._discardConnection();
  }

  _setStatus(status) {
    if (this.status === status) return;
    this.status = status;
    this.onStatus(status);
  }

  /** Pesan yang sama berturut-turut hanya dikirim sekali supaya panel tidak dibanjiri. */
  _alert(code, message, key = '') {
    const signature = `${code}|${key}|${message}`;
    if (signature === this.lastAlertKey) return;
    this.lastAlertKey = signature;
    this.onAlert({ code, message });
  }
}
