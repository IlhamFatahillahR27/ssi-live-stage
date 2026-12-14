// Menyatukan setup, antrean, penyaringan, dan pengiriman state/effect.
// Satu Engine = satu sesi siaran. Server hanya meneruskan event socket ke sini.

import {
  CONNECTION,
  EFFECTS,
  GATE_MODES,
  SIMULATE_KINDS,
  THEMES,
} from '../shared/events.js';
import { DEFAULT_SETUP, PARIS } from '../shared/products.js';
import { normalizeSimulated } from './eventNormalizer.js';
import { QueueManager } from './queueManager.js';
import { SimulatedUsers } from './simulation.js';
import { sanitizeUsername } from './usernameFilter.js';

const USERNAME_LIMIT = 50;

export class Engine {
  /**
   * @param {object} options
   * @param {(state: object) => void} options.emitState kirim `state:update` ke stage dan control
   * @param {(effect: object) => void} options.emitEffect kirim `stage:effect` ke stage
   * @param {object} [options.queueOptions] diteruskan ke QueueManager (untuk test)
   */
  constructor({ emitState = () => {}, emitEffect = () => {}, product = PARIS, queueOptions = {} } = {}) {
    this.product = product;
    this.emitState = emitState;
    this.emitEffect = emitEffect;
    this.setup = { ...DEFAULT_SETUP };
    this.connection = CONNECTION.DISCONNECTED;
    this.simulated = new SimulatedUsers(queueOptions.random);
    // userId -> URL foto profil asli. Dipakai /api/avatar (Tahap 2).
    this.avatarSources = new Map();
    this.queue = new QueueManager({
      product,
      getGateMode: () => this.setup.gateMode,
      onChange: () => this.emitState(this.getState()),
      ...queueOptions,
    });
  }

  /** Snapshot penuh sesuai ROADMAP bagian 5.2. */
  getState() {
    return {
      setup: { ...this.setup },
      connection: this.connection,
      lanes: this.queue.snapshot(),
      fever: { active: false, likes: 0, target: this.product.rules.likeTarget, endsAt: null },
      muted: false,
      npcEnabled: true,
    };
  }

  /** `control:setup`. Field yang tidak valid diabaikan. */
  applySetup(payload) {
    const next = { ...this.setup };
    if (typeof payload?.username === 'string') {
      next.username = payload.username.trim().replace(/^@/, '').slice(0, USERNAME_LIMIT);
    }
    if (Object.values(THEMES).includes(payload?.theme)) next.theme = payload.theme;
    if (Object.values(GATE_MODES).includes(payload?.gateMode)) next.gateMode = payload.gateMode;
    this.setup = next;
    this.emitState(this.getState());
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

  /** Proses satu event dalam format normalizer. */
  handleEvent(event) {
    const user = this._cleanUser(event);

    switch (event.type) {
      case SIMULATE_KINDS.COMMENT: {
        const command = this.product.commands.find((item) => item.key === event.value.trim());
        if (command) this._send(this.queue.join(user, command.vehicle));
        break;
      }
      case SIMULATE_KINDS.GIFT:
        this._send(this.queue.gift(user, event.value));
        break;
      case SIMULATE_KINDS.FOLLOW:
        this._send([{ type: EFFECTS.FOLLOW, user: effectUser(user), data: {} }]);
        break;
      case SIMULATE_KINDS.SHARE:
        this._send([{ type: EFFECTS.SHARE, user: effectUser(user), data: {} }]);
        break;
      default:
        // like: akumulasi dan Fever Mode dikerjakan di Tahap 3.
        break;
    }
  }

  dispose() {
    this.queue.dispose();
  }

  /** Username disaring di sini supaya tampilan dan TTS sama-sama bersih. */
  _cleanUser(event) {
    const userId = String(event.userId);
    // Foto profil lewat proxy supaya URL TikTok yang kedaluwarsa tidak sampai ke stage.
    const source = event.avatarUrl ?? '';
    let avatarUrl = '';
    if (source.startsWith('/')) {
      avatarUrl = source; // sudah lewat proxy (event berasal dari kendaraan yang sedang antre)
    } else if (source) {
      this.avatarSources.set(userId, source);
      avatarUrl = `/api/avatar?u=${encodeURIComponent(userId)}`;
    }
    return {
      userId,
      username: sanitizeUsername(event.username, this.product.rules.usernameMaxLength),
      avatarUrl,
    };
  }

  _send(effects) {
    for (const effect of effects) this.emitEffect(effect);
  }
}

const effectUser = ({ username, avatarUrl }) => ({ username, avatarUrl });
