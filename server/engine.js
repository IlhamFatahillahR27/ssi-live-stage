// Menyatukan setup, antrean, penyaringan, dan pengiriman state/effect.
// Satu Engine = satu sesi siaran. Server hanya meneruskan event socket ke sini.

import {
  ALERT_CODES,
  CONNECTION,
  EFFECTS,
  GATE_MODES,
  LANES,
  OVERRIDE_ACTIONS,
  SIMULATE_KINDS,
} from '../shared/events.js';
import { DEFAULT_PRODUCT_ID, DEFAULT_SETUP, getFlow, getProduct } from '../shared/products/index.js';
import { parseCommand } from './commandParser.js';
import { normalizeSimulated } from './eventNormalizer.js';
import { EventLog } from './eventLog.js';
import { createFlow } from './flowFactory.js';
import { MenuRotator } from './menuRotator.js';
import { SimulatedUsers } from './simulation.js';
import { TikTokService } from './tiktokService.js';
import { analyzeChat } from './chatFilter.js';
import { sanitizeUsername } from './usernameFilter.js';

const USERNAME_LIMIT = 50;
const AVATAR_SOURCE_LIMIT = 5000;
const BLOCKED_LIMIT = 5000;
const FLAGGED_TRACK_LIMIT = 1000;
const CHAT_COOLDOWN_MAX_SEC = 600;

/** Override Dinapos yang diteruskan ke pengaturan dine-in. */
const DINING_SETTINGS = {
  [OVERRIDE_ACTIONS.SET_BATCH_CAPACITY]: 'capacity',
  [OVERRIDE_ACTIONS.SET_EAT_SEC]: 'eatSec',
  [OVERRIDE_ACTIONS.SET_IDLE_STAY_SEC]: 'idleStaySec',
  [OVERRIDE_ACTIONS.SET_TOUR_INTERVAL_SEC]: 'tourEverySec',
};

export class Engine {
  /**
   * @param {object} options
   * @param {(state: object) => void} options.emitState kirim `state:update` ke stage dan control
   * @param {(effect: object) => void} options.emitEffect kirim `stage:effect` ke stage
   * @param {(alert: {code: string, message: string}) => void} [options.emitAlert] kirim `alert:operator` ke control
   * @param {object} [options.product] produk awal; selanjutnya dipilih lewat `control:setup`
   * @param {object} [options.queueOptions] diteruskan ke pengelola antrean (untuk test).
   *   `schedule`, `cancel`, `random`, dan `now` juga dipakai engine untuk Fever dan idle.
   * @param {(callbacks: object) => object} [options.createTikTok] pabrik TikTokService (untuk test)
   * @param {EventLog} [options.eventLog] log event TikTok (untuk debugging dan replay)
   */
  constructor({
    emitState = () => {},
    emitEffect = () => {},
    emitAlert = () => {},
    product = getProduct(DEFAULT_PRODUCT_ID),
    queueOptions = {},
    createTikTok = (callbacks) => new TikTokService(callbacks),
    eventLog = null,
  } = {}) {
    this.product = product;
    this.emitState = emitState;
    this.emitEffect = emitEffect;
    this.emitAlert = emitAlert;
    this.eventLog = eventLog;
    this.setup = { ...DEFAULT_SETUP };
    this.connection = CONNECTION.DISCONNECTED;
    this.random = queueOptions.random ?? Math.random;
    this.schedule = queueOptions.schedule ?? setTimeout;
    this.cancel = queueOptions.cancel ?? clearTimeout;
    this.now = queueOptions.now ?? Date.now;
    this.simulated = new SimulatedUsers(queueOptions.random);
    this.muted = false;
    this.npcEnabled = true;
    this.ttsEnabled = true;
    // Komentar bebas dibacakan hanya jika operator mengizinkan (opt-in).
    this.chatTtsEnabled = false;
    // Jeda per user antar chat_walker (detik). Operator bisa mengubahnya dari panel kontrol.
    this.chatCooldownSec = Math.round(this.product.rules.chatWalker.perUserCooldownMs / 1000);
    // Blacklist sesi (userId). Tidak tampil di stage, tidak dibacakan. Hilang saat server restart.
    this.blocked = new Set();
    this.walkerAt = new Map();
    // userId -> waktu alert suspicious_chat terakhir, supaya spam tidak membanjiri panel.
    this.flaggedAt = new Map();
    // Fever Mode "Palang Kilat". `likes` penuh (= target) selama fever aktif.
    this.fever = { active: false, likes: 0, endsAt: null };
    // userId yang sudah disambut follow pada sesi ini (direset saat operator menyambung).
    this.followed = new Set();
    this.npcCount = 0;
    this.announcementCount = 0;
    this.overloaded = false;
    this.timers = { fever: null, idle: null, npc: null, announcement: null };
    // userId -> URL foto profil asli. Dipakai /api/avatar.
    this.avatarSources = new Map();
    this.tiktok = createTikTok({
      onEvent: (event) => this.handleTikTokEvent(event),
      onStatus: (connection) => this._setConnection(connection),
      onAlert: (alert) => this.emitAlert(alert),
    });
    this.queueOptions = queueOptions;
    // Produk awal selain PARIS (opsi konstruktor) tidak punya tema bawaan.
    if (!Object.hasOwn(product.themes, this.setup.theme)) this.setup.theme = Object.keys(product.themes)[0];
    if (!product.gateModes) this.setup.gateMode = null;
    // Menu berputar, hanya produk dengan `ordering.type = 'menu'`.
    this.menu = null;
    this.menuTheme = null;
    this.queue = this._createQueue();
    this._syncMenu();
    this._restartIdle();
  }

  /**
   * Snapshot penuh sesuai ROADMAP bagian 5.2. Produk selain PARIS menambah field dari kontrak Dinapos
   * bagian 4; tanpa `setup.product` dan `flow` berarti PARIS dengan flow lane.
   */
  getState() {
    const extended = this.product.id !== DEFAULT_PRODUCT_ID;
    return {
      setup: extended ? { ...this.setup, product: this.product.id } : { ...this.setup },
      ...(extended && {
        flow: getFlow(this.product, this.setup.theme),
        menu: this.menu?.snapshot() ?? null,
        dining: this.queue.diningSnapshot?.() ?? null,
        sequence: this.queue.sequenceSnapshot?.() ?? null,
      }),
      connection: this.connection,
      lanes: this.queue.snapshot(),
      fever: { ...this.fever, target: this.product.rules.likeTarget },
      muted: this.muted,
      npcEnabled: this.npcEnabled,
      ttsEnabled: this.ttsEnabled,
      chatTtsEnabled: this.chatTtsEnabled,
      chatCooldownSec: this.chatCooldownSec,
    };
  }

  /**
   * `control:setup`. Field yang tidak valid diabaikan, termasuk tema milik produk lain.
   * Ganti produk atau flow mengosongkan antrean dan akumulasi gift sebelum state dipancarkan.
   */
  applySetup(payload) {
    const previousProduct = this.product;
    const previousFlow = getFlow(previousProduct, this.setup.theme);
    const product = payload?.product === undefined ? previousProduct : getProduct(payload.product);
    // Id produk yang tidak dikenal tidak boleh memindahkan panel ke produk default.
    this.product = product.id === payload?.product ? product : previousProduct;
    const changed = this.product !== previousProduct;

    const next = { ...this.setup };
    if (typeof payload?.username === 'string') {
      next.username = payload.username.trim().replace(/^@/, '').slice(0, USERNAME_LIMIT);
    }
    if (changed) {
      next.theme = Object.keys(this.product.themes)[0];
      next.gateMode = this.product.gateModes ? DEFAULT_SETUP.gateMode : null;
    }
    if (Object.hasOwn(this.product.themes, payload?.theme)) next.theme = payload.theme;
    if (this.product.gateModes && Object.values(GATE_MODES).includes(payload?.gateMode)) next.gateMode = payload.gateMode;
    this.setup = next;

    if (changed || getFlow(this.product, next.theme) !== previousFlow) this._replaceQueue();
    this._syncMenu();
    this._logSetup();
    this.emitState(this.getState());
  }

  /** `control:override`. Aksi atau nilai yang tidak valid diabaikan. */
  override(payload) {
    switch (payload?.action) {
      case OVERRIDE_ACTIONS.CLEAR_QUEUE:
        this.queue.clear();
        break;
      case OVERRIDE_ACTIONS.SET_NPC:
        this._setFlag('npcEnabled', payload.value);
        break;
      case OVERRIDE_ACTIONS.SET_MUTE:
        this._setFlag('muted', payload.value);
        break;
      case OVERRIDE_ACTIONS.SET_TTS:
        this._setFlag('ttsEnabled', payload.value);
        break;
      case OVERRIDE_ACTIONS.SET_CHAT_TTS:
        this._setFlag('chatTtsEnabled', payload.value);
        break;
      case OVERRIDE_ACTIONS.SET_CHAT_COOLDOWN:
        this._setChatCooldown(payload.value);
        break;
      case OVERRIDE_ACTIONS.BLOCK_USER:
        this._blockUser(payload.value);
        break;
      case OVERRIDE_ACTIONS.SET_BATCH_CAPACITY:
      case OVERRIDE_ACTIONS.SET_EAT_SEC:
      case OVERRIDE_ACTIONS.SET_IDLE_STAY_SEC:
      case OVERRIDE_ACTIONS.SET_TOUR_INTERVAL_SEC:
        this.queue.applySettings?.({ [DINING_SETTINGS[payload.action]]: payload.value });
        break;
      case OVERRIDE_ACTIONS.SET_MENU_INTERVAL_SEC:
        if (this.menu?.setIntervalSec(payload.value)) this.emitState(this.getState());
        break;
      case OVERRIDE_ACTIONS.ROTATE_MENU:
        this.menu?.rotate(); // onRotate memancarkan state dan effect
        break;
      case OVERRIDE_ACTIONS.TOUR_NOW:
        this.queue.tour?.();
        break;
      default:
        break;
    }
  }

  /** `control:simulate`: ubah jadi event tunggal lalu proses seperti event asli. */
  simulate(payload) {
    let user;
    // Gift dari pengirim yang sudah antre dipakai untuk menguji traktir.
    if (payload?.kind === SIMULATE_KINDS.GIFT && payload.value?.userId) {
      const found = this.queue.find(String(payload.value.userId));
      if (found) user = { userId: found.entry.userId, username: found.entry.username, avatarUrl: found.entry.avatarUrl };
    }
    const event = normalizeSimulated(payload, user ?? this.simulated.next());
    if (event) this.handleEvent(event);
  }

  /** `control:connect`: sambung ke TikTok memakai username dari setup. */
  async connectTikTok() {
    if (!this.setup.username) {
      await this.tiktok.connect(''); // service mengirim alert username kosong
      return;
    }
    // Sambungan baru = sesi siaran baru: sambutan follow dan akumulasi gift dihitung dari awal.
    if (this.tiktok.status === CONNECTION.DISCONNECTED) {
      this.followed.clear();
      this.queue.resetGifts();
    }
    this.eventLog?.start(this.setup.username);
    this._logSetup();
    await this.tiktok.connect(this.setup.username);
    // Gagal fatal (akun tidak live, username salah): tidak ada sesi, file log ditutup.
    if (this.tiktok.status === CONNECTION.DISCONNECTED) this.eventLog?.stop();
  }

  /** `control:disconnect`. */
  async disconnectTikTok() {
    await this.tiktok.disconnect();
    this.eventLog?.stop();
  }

  /** Event asli dari TikTok. Komentar selain angka menu tidak dicatat ke log (hanya disaring). */
  handleTikTokEvent(event) {
    if (event.type === SIMULATE_KINDS.COMMENT && !this._isMenuComment(event.value)) {
      this.handleEvent(event);
      return;
    }
    this.eventLog?.write(event);
    this.handleEvent(event);
  }

  /** Proses satu event dalam format normalizer. */
  handleEvent(event) {
    // Komentar bebas disaring dulu; foto profil hanya diambil jika benar-benar tampil.
    if (event.type === SIMULATE_KINDS.COMMENT && !this._isMenuComment(event.value)) {
      this._handleFreeChat(event);
      return;
    }
    // User yang diblokir tidak bisa antre, tampil, atau mendapat sambutan. Like tetap dihitung.
    if (event.type !== SIMULATE_KINDS.LIKE && this.blocked.has(String(event.userId))) return;
    const user = this._cleanUser(event);

    switch (event.type) {
      case SIMULATE_KINDS.COMMENT: {
        const order = this._menuCommand(event.value);
        if (!order) break;
        this._restartIdle();
        this._send(this.queue.join(user, order));
        break;
      }
      case SIMULATE_KINDS.GIFT:
        this._restartIdle();
        this._send(this.queue.gift(user, event.value));
        break;
      case SIMULATE_KINDS.FOLLOW:
        this._restartIdle();
        // Satu kali per user per sesi. Follow ulang (unfollow lalu follow lagi) diabaikan.
        if (this.followed.has(user.userId)) break;
        this.followed.add(user.userId);
        this._send([{ type: EFFECTS.FOLLOW, user: effectUser(user), data: {} }]);
        break;
      case SIMULATE_KINDS.SHARE:
        this._restartIdle();
        this._send([{ type: EFFECTS.SHARE, user: effectUser(user), data: {} }]);
        break;
      case SIMULATE_KINDS.LIKE:
        this._restartIdle();
        this._addLikes(event.value);
        break;
      default:
        break;
    }
  }

  dispose() {
    for (const name of Object.keys(this.timers)) this._stopTimer(name);
    this.tiktok.disconnect();
    this.eventLog?.stop();
    this.queue.dispose();
    this.menu?.dispose();
  }

  // ---- Antrean ----

  _createQueue() {
    return createFlow(this.product, this.setup.theme, {
      getGateMode: () => this.setup.gateMode,
      getMenu: () => this.product.themes[this.setup.theme].menu ?? [],
      getVisibleMenu: () => this.menu?.visible() ?? [],
      getServiceMultiplier: () => (this.fever.active ? this.product.rules.fever.serviceMultiplier : 1),
      onChange: () => {
        this.emitState(this.getState());
        this._checkOverload();
      },
      onEffects: (effects) => this._send(effects),
      getTourSummary: (context) => this._tourSummary(context),
      ...this.queueOptions,
    });
  }

  _replaceQueue() {
    const previous = this.queue;
    previous.dispose();
    this.queue = this._createQueue();
    // Id entri tidak boleh terulang: stage mungkin masih menganimasikan entri lama.
    this.queue.nextId = previous.nextId;
    this.overloaded = false;
  }

  /** Buat ulang rotasi menu saat tema berganti. Interval pilihan operator dipertahankan. */
  _syncMenu() {
    const usesMenu = this.product.ordering?.type === 'menu';
    const theme = usesMenu ? this.setup.theme : null;
    if (theme === this.menuTheme) return;
    const everyMs = this.menu?.everyMs;
    this.menu?.dispose();
    this.menu = null;
    this.menuTheme = theme;
    if (!usesMenu) return;
    const { rules, themes } = this.product;
    this.menu = new MenuRotator({
      items: themes[theme].menu,
      slots: themes[theme].menuSlots,
      everyMs: everyMs ?? rules.menu.everyMs,
      everySecRange: rules.menu.everySecRange,
      onRotate: () => {
        this.emitState(this.getState());
        this._send([{ type: EFFECTS.MENU_ROTATE, data: { visible: this.menu.visible() } }]);
      },
      schedule: this.schedule,
      cancel: this.cancel,
      now: this.now,
    });
  }

  // ---- Komentar bebas dan moderasi ----

  _setFlag(name, value) {
    if (typeof value !== 'boolean') return;
    this[name] = value;
    this.emitState(this.getState());
  }

  /** Detik bulat 0-600. Selain itu diabaikan. */
  _setChatCooldown(value) {
    if (!Number.isInteger(value) || value < 0 || value > CHAT_COOLDOWN_MAX_SEC) return;
    this.chatCooldownSec = value;
    this.emitState(this.getState());
  }

  /**
   * Komentar non-menu: promosi/judol/kasar diteruskan ke operator, sisanya jadi pejalan kaki
   * (juga saat ada kendaraan, tanpa TTS), maksimal satu per user per `perUserCooldownMs`.
   * Di Dinapos, pengirim yang avatarnya sudah di layar mendapat bubble di atas avatarnya.
   */
  _handleFreeChat(event) {
    const userId = String(event.userId);
    if (this.blocked.has(userId)) return;
    const { maxLength, cooldownMs } = this.product.rules.chatWalker;
    const perUserCooldownMs = this.chatCooldownSec * 1000;
    const result = analyzeChat(event.value, maxLength);
    if (result.verdict === 'empty') return;

    const username = sanitizeUsername(event.username, this.product.rules.usernameMaxLength);
    const now = this.now();

    if (result.verdict === 'flagged') {
      this._reportFlagged(userId, username, result, now, cooldownMs);
      return;
    }

    if (now - (this.walkerAt.get(userId) ?? -Infinity) < perUserCooldownMs) return;
    this.walkerAt.delete(userId);
    this.walkerAt.set(userId, now);
    if (this.walkerAt.size > FLAGGED_TRACK_LIMIT) this.walkerAt.delete(this.walkerAt.keys().next().value);
    // Pengirim Big Spender sedang digambar stage sebagai aktor sementara, jangan digandakan.
    if (this.queue.sequence?.userId === userId) return;
    const user = effectUser(this._cleanUser(event, { username }));
    const speak = result.speak && this.ttsEnabled && this.chatTtsEnabled;
    const entry = this.queue.onScreenEntry?.(userId);
    // Pejalan kaki hanya dibacakan saat antrean kosong. Untuk bubble, stage memilih yang di-highlight.
    this._send([
      entry
        ? { type: EFFECTS.CHAT_BUBBLE, user, data: { entryId: entry.id, text: result.text, speak } }
        : { type: EFFECTS.CHAT_WALKER, user, data: { text: result.text, speak: speak && this.queue.size === 0 } },
    ]);
  }

  _reportFlagged(userId, username, result, now, cooldownMs) {
    if (now - (this.flaggedAt.get(userId) ?? -Infinity) < cooldownMs) return;
    this.flaggedAt.delete(userId);
    this.flaggedAt.set(userId, now);
    if (this.flaggedAt.size > FLAGGED_TRACK_LIMIT) this.flaggedAt.delete(this.flaggedAt.keys().next().value);
    this.emitAlert({
      code: ALERT_CODES.SUSPICIOUS_CHAT,
      message: `Komentar mencurigakan dari ${username} (${result.reasons.join(', ')}).`,
      userId,
      username,
      text: result.preview,
    });
  }

  /** `block_user`: keluarkan dari antrean dan abaikan semua event berikutnya. */
  _blockUser(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return;
    const userId = String(value);
    if (!userId) return;
    this.blocked.delete(userId);
    this.blocked.add(userId);
    if (this.blocked.size > BLOCKED_LIMIT) this.blocked.delete(this.blocked.values().next().value);
    this.queue.remove(userId);
  }

  // ---- Fever Mode ----

  /** Like selama fever tidak dihitung, jadi fever tidak bisa bertumpuk. */
  _addLikes(count) {
    if (this.fever.active) return;
    const target = this.product.rules.likeTarget;
    this.fever.likes = Math.min(target, this.fever.likes + count);
    if (this.fever.likes >= target) this._startFever();
    else this.emitState(this.getState());
  }

  _startFever() {
    const { durationMs } = this.product.rules.fever;
    this.fever = { active: true, likes: this.product.rules.likeTarget, endsAt: this.now() + durationMs };
    this._startTimer('fever', () => this._endFever(), durationMs);
    this.emitState(this.getState());
    this._send([{ type: EFFECTS.FEVER_START, data: { endsAt: this.fever.endsAt } }]);
  }

  _endFever() {
    this.timers.fever = null;
    this.fever = { active: false, likes: 0, endsAt: null };
    this.emitState(this.getState());
    this._send([{ type: EFFECTS.FEVER_END, data: {} }]);
  }

  // ---- Idle: NPC dan pengumuman ----

  /** Dipanggil tiap ada interaksi nyata: hentikan NPC/pengumuman, hitung 30 detik dari awal. */
  _restartIdle() {
    this._stopTimer('npc');
    this._stopTimer('announcement');
    this._startTimer('idle', () => this._startIdle(), this.product.rules.idle.afterMs);
  }

  _startIdle() {
    this.timers.idle = null;
    this._npcTick();
    this._announcementTick();
  }

  _npcTick() {
    this._spawnNpc();
    this._startTimer('npc', () => this._npcTick(), this.product.rules.idle.npcEveryMs);
  }

  /**
   * NPC hanya masuk jika jalur reguler kosong, jadi penonton asli tidak pernah menunggu NPC.
   * NPC tidak mengirim effect `join`; kehadirannya cukup lewat `isNpc` di state.
   */
  _spawnNpc() {
    const names = this.product.npcNames;
    if (!this.npcEnabled || names.length === 0 || this.queue.lanes[LANES.REGULAR].entries.length > 0) return;
    // NPC yang memesan menu baru dibuat di Tahap 3.
    const { commands } = this.product;
    if (!commands) return;
    this.npcCount += 1;
    const user = {
      userId: `npc-${this.npcCount}`,
      username: names[(this.npcCount - 1) % names.length],
      avatarUrl: '',
      isNpc: true,
    };
    this.queue.join(user, { vehicle: commands[Math.floor(this.random() * commands.length)].vehicle });
  }

  _announcementTick() {
    const texts = this.product.themes[this.setup.theme]?.announcements ?? [];
    if (texts.length > 0) {
      const text = texts[this.announcementCount % texts.length];
      this.announcementCount += 1;
      this._send([{ type: EFFECTS.ANNOUNCEMENT, data: { text } }]);
    }
    this._startTimer('announcement', () => this._announcementTick(), this.product.rules.idle.announcementEveryMs);
  }

  // ---- Alert ----

  /** Alert `queue_overload` sekali saat melewati batas. Reset jika antrean turun ke separuh batas. */
  _checkOverload() {
    const limit = this.product.rules.queueOverload;
    const size = this.queue.size;
    if (!this.overloaded && size > limit) {
      this.overloaded = true;
      this.emitAlert({
        code: ALERT_CODES.QUEUE_OVERLOAD,
        message: `Antrean menumpuk: ${size} ${this.product.ordering?.type === 'menu' ? 'pelanggan' : 'kendaraan'} (batas ${limit}). Pertimbangkan Clear Queue.`,
      });
    } else if (this.overloaded && size <= limit / 2) {
      this.overloaded = false;
    }
  }

  _startTimer(name, fn, ms) {
    this._stopTimer(name);
    const handle = this.schedule(fn, ms);
    handle?.unref?.(); // timer idle tidak boleh menahan proses
    this.timers[name] = handle;
  }

  _stopTimer(name) {
    if (this.timers[name] !== null) this.cancel(this.timers[name]);
    this.timers[name] = null;
  }

  /** Baris pertama log sesi: replay harus memakai produk dan tema yang sama. PARIS tidak perlu. */
  _logSetup() {
    if (this.product.id === DEFAULT_PRODUCT_ID) return;
    this.eventLog?.write({ type: 'setup', product: this.product.id, theme: this.setup.theme });
  }

  /** Kalimat rangkuman tur dari template TTS tema (atau produk). */
  _tourSummary({ count, names }) {
    const theme = this.product.themes[this.setup.theme];
    const template = theme.tts?.batch_tour ?? this.product.tts.batch_tour;
    return template.replace('{count}', String(count)).replace('{names}', () => names);
  }

  _menuCommand(text) {
    return parseCommand(text, this.product, this.setup.theme);
  }

  _isMenuComment(text) {
    return Boolean(this._menuCommand(text));
  }

  _setConnection(connection) {
    if (this.connection === connection) return;
    this.connection = connection;
    this.emitState(this.getState());
  }

  /** Username disaring di sini supaya tampilan dan TTS sama-sama bersih. */
  _cleanUser(event, override = {}) {
    const userId = String(event.userId);
    // Foto profil lewat proxy supaya URL TikTok yang kedaluwarsa tidak sampai ke stage.
    const source = event.avatarUrl ?? '';
    let avatarUrl = '';
    if (source.startsWith('/')) {
      avatarUrl = source; // sudah lewat proxy (event berasal dari kendaraan yang sedang antre)
    } else if (source) {
      this.avatarSources.delete(userId);
      this.avatarSources.set(userId, source);
      if (this.avatarSources.size > AVATAR_SOURCE_LIMIT) {
        this.avatarSources.delete(this.avatarSources.keys().next().value);
      }
      avatarUrl = `/api/avatar?u=${encodeURIComponent(userId)}`;
    }
    return {
      userId,
      username: override.username ?? sanitizeUsername(event.username, this.product.rules.usernameMaxLength),
      avatarUrl,
    };
  }

  _send(effects) {
    for (const effect of effects) this.emitEffect(effect);
  }
}

const effectUser = ({ username, avatarUrl }) => ({ username, avatarUrl });
