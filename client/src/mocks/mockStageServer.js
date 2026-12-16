import {
  EFFECTS,
  EVENTS,
  FLOWS,
  GATE_MODES,
  ORDER_MODES,
  PHASES,
  PRODUCT_IDS,
  THEMES,
  VEHICLES,
} from '@shared/events.js';
import dinaposEffectsFixture from '@shared/fixtures/dinapos/stage-effects.json';
import dinaposDineinEatingFixture from '@shared/fixtures/dinapos/state-dinein-eating.json';
import dinaposDineinSequenceFixture from '@shared/fixtures/dinapos/state-dinein-sequence.json';
import dinaposDineinFixture from '@shared/fixtures/dinapos/state-dinein.json';
import dinaposMinimarketFixture from '@shared/fixtures/dinapos/state-minimarket.json';
import parisEffectsFixture from '@shared/fixtures/stage-effects.json';
import parisStateFixture from '@shared/fixtures/state-update.json';
import { DEFAULT_PRODUCT_ID, getFlow, getProduct, resolveServiceMs } from '@shared/products.js';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const PARIS_PHASE_CYCLE = [PHASES.QUEUED, PHASES.AT_GATE, PHASES.PAYING, PHASES.EXITING];
const DINAPOS_CASHIER_CYCLE = [
  PHASES.QUEUED,
  PHASES.AT_GATE,
  PHASES.PAYING,
  PHASES.HANDOVER,
  PHASES.EXITING,
];

const MOCK_ANNOUNCEMENTS_BY_THEME = {
  [THEMES.RUKO]: [
    'Mampir parkir di ruko kami, yuk! Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.',
    'Gerbang keluar lagi lengang. Siapa mau lewat duluan?',
    'Habis belanja di ruko? Ketik angka kendaraanmu, langsung kami antar ke gerbang.',
    'Sistem parkir PARIS siap melayani 24 jam! Ketik 1, 2, atau 3 di komentar sekarang.',
    'Tap-tap layar untuk isi Palang Kilat! Penuh 500 like, semua palang melaju super cepat.',
    'Mau bebas antre lewat Jalur VVIP? Kirim gift minimal 20 koin dan langsung jadi prioritas!',
    'Bayar parkir makin praktis dengan QRIS dan E-Money di gerbang otomatis PARIS.',
    'Ruko ramai, parkir tetap rapi dan tertib bersama PARIS dari Solusi Sistem Informasi.',
  ],
  [THEMES.KAMPUS]: [
    'Kuliah sudah selesai! Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.',
    'Parkiran kampus siap melayani. Siapa yang mau pulang duluan?',
    'Jangan lupa pulang, ya. Ketik angka kendaraanmu sekarang.',
    'Habis nongkrong di kantin atau perpustakaan? Yuk keluar bareng, ketik 1, 2, atau 3!',
    'Ayo teman-teman mahasiswa, tap like bareng supaya Palang Kilat kampus aktif!',
    'Lagi buru-buru kejar jadwal berikutnya? Pakai Jalur VVIP dengan gift 20 koin biar bebas antre!',
    'Keluar parkiran kampus makin cepat tanpa antre panjang, cukup scan QRIS atau tap E-Money.',
    'Parkiran kampus modern, rapi, dan anti macet dengan sistem parkir PARIS.',
  ],
  [THEMES.RUMAH_SAKIT]: [
    'Selamat datang. Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.',
    'Semoga lekas sembuh. Gerbang keluar siap melayani dengan tenang.',
    'Silakan ketik angka kendaraan Anda untuk keluar parkir.',
    'Mohon menjaga ketenangan area rumah sakit dan tidak membunyikan klakson.',
    'Terima kasih telah berkunjung. Ketik angka kendaraan Anda, palang siap dibuka dengan nyaman.',
    'Pembayaran non-tunai QRIS dan E-Money tersedia untuk mempercepat akses keluar rumah sakit.',
    'Bantu aktifkan Palang Kilat dengan tap like agar arus keluar parkir semakin lancar.',
    'Semoga Anda dan keluarga selalu diberi kesehatan. Hati-hati di perjalanan pulang.',
  ],
};

const MOCK_SOCIAL_NAMES = [
  'rina_cantik',
  'dimas_kuy',
  'putri_azzahra',
  'fajar_pratama',
  'nabila_id',
  'reza_gaming',
];

const MOCK_CHAT_WALKER_MESSAGES = [
  'Wah seru banget tempatnya!',
  'Halo admin, tampilannya keren nih!',
  'Cara ikut antre ketik angka ya kak?',
  'Pesan kopi dulu biar semangat!',
  'Keren banget sistem dari SSI ini!',
];

const DEFAULT_PARIS_VVIP_ENTRY = {
  id: 'e7',
  userId: 'u7',
  username: 'sultan',
  avatarUrl: '/api/avatar?u=u7',
  vehicle: VEHICLES.VVIP,
  color: 'gold',
  phase: PHASES.AT_GATE,
  paid: true,
  isNpc: false,
};

const DEFAULT_DINAPOS_VVIP_ENTRY = {
  id: 'e30',
  userId: 'u30',
  username: 'sultan',
  avatarUrl: '/api/avatar?u=u30',
  phase: PHASES.SEATED,
  paid: true,
  isNpc: false,
  order: {
    no: 11,
    name: 'Latte Art',
    category: 'Minuman',
    asset: 'latte-art',
    mode: ORDER_MODES.DINEIN,
  },
  look: 6,
  served: true,
};

function buildDinaposEmpty(theme = THEMES.TRUCK_CAFE) {
  const base = clone(dinaposDineinFixture);
  base.setup.theme = theme;
  base.flow = getFlow(getProduct(PRODUCT_IDS.DINAPOS), theme);
  base.lanes.regular = { visible: [], waiting: 0 };
  base.lanes.vvip = { visible: [], waiting: 0 };
  if (base.dining) {
    base.dining.seats = base.dining.seats.map((seat) => ({
      index: seat.index,
      state: 'free',
      entry: null,
    }));
    base.dining.waitingArea = { visible: [], waiting: 0 };
    base.dining.batch = { number: 1, phase: 'filling', endsAt: null };
  }
  base.fever = { active: false, likes: 0, target: 500, endsAt: null };
  return base;
}

export const MOCK_PRESETS = {
  // PARIS presets (perilaku identik PARIS v1)
  default: () => clone(parisStateFixture),
  regular_only: () => {
    const next = clone(parisStateFixture);
    next.lanes.vvip = { visible: [], waiting: 0 };
    return next;
  },
  operator: () => {
    const next = clone(parisStateFixture);
    next.setup.gateMode = GATE_MODES.OPERATOR;
    if (next.lanes.regular.visible[0]) {
      next.lanes.regular.visible[0].phase = PHASES.PAYING;
    }
    if (next.lanes.vvip.visible[0]) {
      next.lanes.vvip.visible[0].phase = PHASES.AT_GATE;
    }
    return next;
  },
  exiting: () => {
    const next = clone(parisStateFixture);
    if (next.lanes.regular.visible[0]) {
      next.lanes.regular.visible[0].phase = PHASES.EXITING;
      next.lanes.regular.visible[0].paid = true;
    }
    if (next.lanes.vvip.visible[0]) {
      next.lanes.vvip.visible[0].phase = PHASES.EXITING;
    }
    return next;
  },
  busy: () => {
    const next = clone(parisStateFixture);
    next.lanes.regular.waiting = 12;
    next.lanes.vvip.visible = [
      { ...DEFAULT_PARIS_VVIP_ENTRY, id: 'v1', phase: PHASES.PAYING },
      {
        id: 'v2',
        userId: 'u8',
        username: 'bos_parkir',
        avatarUrl: '/api/avatar?u=u8',
        vehicle: VEHICLES.VVIP,
        color: 'gold',
        phase: PHASES.QUEUED,
        paid: true,
        isNpc: false,
      },
    ];
    next.lanes.vvip.waiting = 3;
    next.fever = {
      active: true,
      likes: 500,
      target: 500,
      endsAt: Date.now() + 18000,
    };
    return next;
  },
  empty: () => ({
    setup: { username: 'akun_uji', theme: THEMES.RUKO, gateMode: GATE_MODES.MANLESS },
    connection: 'connected',
    lanes: {
      regular: { visible: [], waiting: 0 },
      vvip: { visible: [], waiting: 0 },
    },
    fever: { active: false, likes: 0, target: 500, endsAt: null },
    muted: false,
    npcEnabled: true,
    ttsEnabled: true,
    chatTtsEnabled: false,
  }),

  // Dinapos presets (membaca shared/fixtures/dinapos/)
  dinapos_dinein: () => clone(dinaposDineinFixture),
  dinapos_eating: () => {
    const next = clone(dinaposDineinEatingFixture);
    if (next.dining?.batch) {
      next.dining.batch.endsAt = Date.now() + 15000;
    }
    return next;
  },
  dinapos_sequence: () => {
    const next = clone(dinaposDineinSequenceFixture);
    if (next.sequence) {
      next.sequence.endsAt = Date.now() + 5000;
    }
    return next;
  },
  dinapos_vvip_full: () => {
    const next = clone(dinaposDineinFixture);
    next.lanes.vvip = {
      visible: [
        clone(DEFAULT_DINAPOS_VVIP_ENTRY),
        {
          ...clone(DEFAULT_DINAPOS_VVIP_ENTRY),
          id: 'e31',
          userId: 'u31',
          username: 'bos_kopi',
          avatarUrl: '/api/avatar?u=u31',
          look: 4,
          order: {
            no: 1,
            name: 'Burger',
            category: 'Makanan',
            asset: 'burger',
            mode: ORDER_MODES.DINEIN,
          },
        },
      ],
      waiting: 2,
    };
    return next;
  },
  dinapos_empty: () => buildDinaposEmpty(THEMES.TRUCK_CAFE),
  dinapos_minimarket: () => clone(dinaposMinimarketFixture),
};

function buildInitialMockState(initialPreset, options = {}) {
  const reqProduct = options.product || null;
  const reqTheme = options.theme || null;

  if (reqProduct === PRODUCT_IDS.DINAPOS) {
    if (initialPreset && MOCK_PRESETS[initialPreset] && initialPreset.startsWith('dinapos_')) {
      const next = MOCK_PRESETS[initialPreset]();
      if (reqTheme && Object.hasOwn(getProduct(PRODUCT_IDS.DINAPOS).themes, reqTheme)) {
        next.setup.theme = reqTheme;
        next.flow = getFlow(getProduct(PRODUCT_IDS.DINAPOS), reqTheme);
      }
      return next;
    }
    if (reqTheme === THEMES.MINIMARKET) {
      return MOCK_PRESETS.dinapos_minimarket();
    }
    const next = MOCK_PRESETS.dinapos_dinein();
    if (reqTheme && Object.hasOwn(getProduct(PRODUCT_IDS.DINAPOS).themes, reqTheme)) {
      next.setup.theme = reqTheme;
      next.flow = getFlow(getProduct(PRODUCT_IDS.DINAPOS), reqTheme);
    }
    return next;
  }

  const builder = MOCK_PRESETS[initialPreset] || MOCK_PRESETS.default;
  const next = builder();
  if (reqTheme && Object.hasOwn(getProduct(next.setup?.product || DEFAULT_PRODUCT_ID).themes, reqTheme)) {
    next.setup.theme = reqTheme;
  }
  return next;
}

/**
 * Server tiruan berbasis shared/fixtures/ untuk pengujian StageView tanpa server aktif.
 * Aktif ketika URL memiliki query `?mock=1`.
 * Mendukung `/stage?mock=1&product=dinapos&theme=truck-cafe`.
 */
export function createMockStageSocket(initialPreset = 'default', options = {}) {
  const listeners = new Map();
  const timers = new Set();
  let state = buildInitialMockState(initialPreset, options);
  let closed = false;
  let mockEntrySeq = 100;
  let mockSocialSeq = 0;
  let mockAnnounceSeq = 0;
  let mockMenuOffset = 0;
  let feverTimerId = null;

  function getActiveProduct() {
    return getProduct(state.setup?.product || DEFAULT_PRODUCT_ID);
  }

  function isDinaposActive() {
    return getActiveProduct().id === PRODUCT_IDS.DINAPOS;
  }

  function schedule(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!closed) fn();
    }, ms);
    timers.add(id);
    return id;
  }

  function clearAllTimers() {
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
    feverTimerId = null;
  }

  function getServiceTiming() {
    const product = getActiveProduct();
    const setup = {
      ...state.setup,
      gateMode: state.setup?.gateMode || GATE_MODES.MANLESS,
    };
    const mult = state.fever?.active ? product.rules?.fever?.serviceMultiplier || 0.4 : 1;
    return {
      at_gate: Math.max(250, Math.round((resolveServiceMs(product, setup, 'at_gate') || 1500) * mult)),
      paying: Math.max(300, Math.round((resolveServiceMs(product, setup, 'paying') || 1500) * mult)),
      exiting: Math.max(300, Math.round((resolveServiceMs(product, setup, 'exiting') || 1000) * mult)),
    };
  }

  function startFeverNow() {
    if (feverTimerId) {
      clearTimeout(feverTimerId);
      timers.delete(feverTimerId);
      feverTimerId = null;
    }
    const product = getActiveProduct();
    const durationMs = product.rules?.fever?.durationMs || 20000;
    const endsAt = Date.now() + durationMs;
    const target = state.fever?.target || product.rules?.likeTarget || 500;

    updateState((prev) => ({
      ...prev,
      fever: {
        active: true,
        likes: target,
        target,
        endsAt,
      },
    }));

    emit(EVENTS.STAGE_EFFECT, {
      type: EFFECTS.FEVER_START,
      data: { endsAt },
    });

    feverTimerId = schedule(() => {
      feverTimerId = null;
      updateState((prev) => ({
        ...prev,
        fever: {
          active: false,
          likes: 0,
          target,
          endsAt: null,
        },
      }));
      emit(EVENTS.STAGE_EFFECT, {
        type: EFFECTS.FEVER_END,
        data: {},
      });
    }, durationMs);
  }

  function stopFeverNow() {
    if (feverTimerId) {
      clearTimeout(feverTimerId);
      timers.delete(feverTimerId);
      feverTimerId = null;
    }
    const product = getActiveProduct();
    const target = state.fever?.target || product.rules?.likeTarget || 500;
    updateState((prev) => ({
      ...prev,
      fever: {
        active: false,
        likes: 0,
        target,
        endsAt: null,
      },
    }));
    emit(EVENTS.STAGE_EFFECT, {
      type: EFFECTS.FEVER_END,
      data: {},
    });
  }

  function emit(event, payload) {
    if (closed) return;
    const handlers = listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(clone(payload));
    }
  }

  function updateState(updater) {
    if (closed) return;
    state = updater(clone(state));
    emit(EVENTS.STATE_UPDATE, state);
  }

  return {
    isMock: true,

    on(event, handler) {
      if (!listeners.has(event)) {
        listeners.set(event, new Set());
      }
      listeners.get(event).add(handler);

      if (event === EVENTS.STATE_UPDATE) {
        queueMicrotask(() => {
          if (!closed && listeners.get(event)?.has(handler)) {
            handler(clone(state));
          }
        });
      }
      return this;
    },

    off(event, handler) {
      listeners.get(event)?.delete(handler);
      return this;
    },

    disconnect() {
      closed = true;
      clearAllTimers();
      listeners.clear();
    },

    controls: {
      getState: () => clone(state),

      setProduct(productId, themeId) {
        clearAllTimers();
        if (productId === PRODUCT_IDS.DINAPOS) {
          const next = buildInitialMockState('dinapos_dinein', {
            product: PRODUCT_IDS.DINAPOS,
            theme: themeId || THEMES.TRUCK_CAFE,
          });
          updateState(() => next);
        } else {
          const next = MOCK_PRESETS.default();
          if (themeId && Object.hasOwn(getProduct(PRODUCT_IDS.PARIS).themes, themeId)) {
            next.setup.theme = themeId;
          }
          updateState(() => next);
        }
      },

      setGateMode(gateMode) {
        updateState((prev) => ({
          ...prev,
          setup: { ...prev.setup, gateMode },
        }));
      },

      setTheme(theme) {
        const product = getActiveProduct();
        const nextFlow = getFlow(product, theme);
        if (isDinaposActive() && nextFlow === FLOWS.LANE) {
          clearAllTimers();
          updateState(() => MOCK_PRESETS.dinapos_minimarket());
          return;
        }
        if (isDinaposActive() && state.flow === FLOWS.LANE && nextFlow === FLOWS.DINEIN) {
          clearAllTimers();
          const next = MOCK_PRESETS.dinapos_dinein();
          next.setup.theme = theme;
          next.flow = nextFlow;
          updateState(() => next);
          return;
        }
        updateState((prev) => ({
          ...prev,
          setup: { ...prev.setup, theme },
          ...(isDinaposActive() ? { flow: nextFlow } : {}),
        }));
      },

      loadPreset(presetKey) {
        const nextBuilder = MOCK_PRESETS[presetKey];
        if (!nextBuilder) return;
        clearAllTimers();
        updateState(() => nextBuilder());
      },

      toggleVvip() {
        updateState((prev) => {
          const hasVvip =
            (prev.lanes.vvip.visible?.length || 0) > 0 || prev.lanes.vvip.waiting > 0;
          const entry = isDinaposActive()
            ? clone(DEFAULT_DINAPOS_VVIP_ENTRY)
            : clone(DEFAULT_PARIS_VVIP_ENTRY);
          prev.lanes.vvip = hasVvip
            ? { visible: [], waiting: 0 }
            : { visible: [entry], waiting: 0 };
          return prev;
        });
      },

      cycleRegularFrontPhase() {
        const cycle = isDinaposActive() ? DINAPOS_CASHIER_CYCLE : PARIS_PHASE_CYCLE;
        updateState((prev) => {
          const front = prev.lanes.regular.visible[0];
          if (!front) return prev;
          const idx = cycle.indexOf(front.phase);
          front.phase = cycle[(idx + 1) % cycle.length];
          return prev;
        });
      },

      cycleVvipFrontPhase() {
        const cycle = isDinaposActive()
          ? [PHASES.TO_SEAT, PHASES.SEATED, PHASES.EXITING]
          : PARIS_PHASE_CYCLE;
        updateState((prev) => {
          const front = prev.lanes.vvip.visible[0];
          if (!front) return prev;
          const idx = cycle.indexOf(front.phase);
          front.phase = cycle[(idx + 1) % cycle.length];
          return prev;
        });
      },

      rotateMenu() {
        if (!isDinaposActive()) return;
        const product = getActiveProduct();
        const themeId = state.setup?.theme || THEMES.TRUCK_CAFE;
        const allMenu = product.themes?.[themeId]?.menu || [];
        if (allMenu.length === 0) return;

        mockMenuOffset = (mockMenuOffset + 1) % allMenu.length;
        const picked = [];
        for (let i = 0; i < Math.min(5, allMenu.length); i += 1) {
          const item = allMenu[(mockMenuOffset * 2 + i * 3) % allMenu.length];
          if (!picked.some((p) => p.no === item.no)) {
            picked.push({
              no: item.no,
              name: item.name,
              category: item.category,
              asset: item.asset,
            });
          }
        }
        picked.sort((a, b) => a.no - b.no);

        updateState((prev) => ({
          ...prev,
          menu: {
            ...(prev.menu || { total: allMenu.length, everySec: 180 }),
            visible: picked,
            rotatesAt: Date.now() + 180000,
          },
        }));

        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.MENU_ROTATE,
          data: { visible: picked },
        });
      },

      toggleSeatCapacity() {
        if (!isDinaposActive() || !state.dining) return;
        const steps = [4, 6, 8, 10, 12];
        updateState((prev) => {
          const currentCap = prev.dining.settings.capacity || 8;
          const idx = steps.indexOf(currentCap);
          const nextCap = steps[(idx + 1) % steps.length];
          prev.dining.settings.capacity = nextCap;
          const nextSeats = [];
          for (let i = 0; i < nextCap; i += 1) {
            nextSeats.push(
              prev.dining.seats[i] || { index: i, state: 'free', entry: null },
            );
          }
          prev.dining.seats = nextSeats;
          return prev;
        });
      },

      toggleMute() {
        updateState((prev) => ({ ...prev, muted: !prev.muted }));
      },

      toggleTts() {
        updateState((prev) => ({
          ...prev,
          ttsEnabled: prev.ttsEnabled === false ? true : false,
        }));
      },

      toggleChatTts() {
        updateState((prev) => ({
          ...prev,
          chatTtsEnabled: !prev.chatTtsEnabled,
        }));
      },

      triggerChatWalker() {
        const idx = mockSocialSeq++;
        const username = MOCK_SOCIAL_NAMES[idx % MOCK_SOCIAL_NAMES.length];
        const text = MOCK_CHAT_WALKER_MESSAGES[idx % MOCK_CHAT_WALKER_MESSAGES.length];
        const isIdle =
          (state.lanes?.regular?.visible?.length || 0) === 0 &&
          (state.lanes?.vvip?.visible?.length || 0) === 0;
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.CHAT_WALKER,
          user: { username, avatarUrl: '' },
          data: {
            text,
            speak: isIdle && state.ttsEnabled !== false && Boolean(state.chatTtsEnabled),
          },
        });
      },

      triggerEffect(effectKey) {
        const fixture = isDinaposActive() ? dinaposEffectsFixture : parisEffectsFixture;
        const effect = fixture[effectKey] || parisEffectsFixture[effectKey];
        if (!effect) return;
        emit(EVENTS.STAGE_EFFECT, effect);
      },

      runRegularCycle() {
        const timing = getServiceTiming();

        if (state.lanes.regular.visible.length === 0) {
          const id = `m${mockEntrySeq++}`;
          updateState((prev) => {
            prev.lanes.regular.visible.push({
              id,
              userId: id,
              username: `penonton_${mockEntrySeq}`,
              avatarUrl: '',
              vehicle: VEHICLES.MOBIL,
              color: 'blue',
              phase: PHASES.AT_GATE,
              paid: false,
              isNpc: false,
            });
            return prev;
          });
        } else {
          updateState((prev) => {
            prev.lanes.regular.visible[0].phase = PHASES.AT_GATE;
            prev.lanes.regular.visible[0].paid = false;
            return prev;
          });
        }

        const activeId = state.lanes.regular.visible[0]?.id;
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.JOIN,
          user: {
            username: state.lanes.regular.visible[0]?.username || 'budi',
            avatarUrl: '',
          },
          data: isDinaposActive()
            ? { order: state.lanes.regular.visible[0]?.order }
            : { vehicle: state.lanes.regular.visible[0]?.vehicle || VEHICLES.MOBIL },
        });

        schedule(() => {
          updateState((prev) => {
            const front = prev.lanes.regular.visible[0];
            if (front && front.id === activeId) front.phase = PHASES.PAYING;
            return prev;
          });
        }, timing.at_gate);

        schedule(() => {
          updateState((prev) => {
            const front = prev.lanes.regular.visible[0];
            if (front && front.id === activeId) {
              front.phase = PHASES.EXITING;
              front.paid = true;
            }
            return prev;
          });
        }, timing.at_gate + timing.paying);

        schedule(() => {
          updateState((prev) => {
            if (prev.lanes.regular.visible[0]?.id === activeId) {
              prev.lanes.regular.visible.shift();
              if (prev.lanes.regular.visible[0]) {
                prev.lanes.regular.visible[0].phase = PHASES.AT_GATE;
              }
            }
            return prev;
          });
        }, timing.at_gate + timing.paying + timing.exiting);
      },

      runVvipCycle() {
        const timing = getServiceTiming();
        const id = `vv${mockEntrySeq++}`;
        const username = `sultan_${mockEntrySeq - 100}`;

        updateState((prev) => {
          prev.lanes.vvip.visible = [
            isDinaposActive()
              ? {
                  ...clone(DEFAULT_DINAPOS_VVIP_ENTRY),
                  id,
                  userId: id,
                  username,
                  avatarUrl: '',
                  phase: PHASES.SEATED,
                }
              : {
                  id,
                  userId: id,
                  username,
                  avatarUrl: '',
                  vehicle: VEHICLES.VVIP,
                  color: 'gold',
                  phase: PHASES.AT_GATE,
                  paid: true,
                  isNpc: false,
                },
          ];
          return prev;
        });

        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.SPOTLIGHT,
          user: { username, avatarUrl: '' },
          data: { coins: 50 },
        });

        schedule(() => {
          updateState((prev) => {
            if (prev.lanes.vvip.visible[0]?.id === id) {
              prev.lanes.vvip.visible[0].phase = PHASES.EXITING;
            }
            return prev;
          });
        }, isDinaposActive() ? 5000 : timing.at_gate);

        schedule(() => {
          updateState((prev) => {
            if (prev.lanes.vvip.visible[0]?.id === id) {
              prev.lanes.vvip.visible.shift();
            }
            return prev;
          });
        }, (isDinaposActive() ? 5000 : timing.at_gate) + timing.exiting);
      },

      triggerSpotlightQueue() {
        [
          { username: 'sultan_pertama', coins: 25 },
          { username: 'bos_kedua', coins: 60 },
          { username: 'raja_ketiga', coins: 120 },
        ].forEach((item) => {
          emit(EVENTS.STAGE_EFFECT, {
            type: EFFECTS.SPOTLIGHT,
            user: { username: item.username, avatarUrl: '' },
            data: { coins: item.coins },
          });
        });
      },

      triggerTreat() {
        const targets = state.lanes.regular.visible.slice(0, 2).map((e) => e.id);
        updateState((prev) => {
          prev.lanes.regular.visible.slice(0, 2).forEach((entry) => {
            entry.paid = true;
            if (entry.phase === PHASES.PAYING) {
              entry.phase = PHASES.EXITING;
            }
          });
          return prev;
        });
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.TREAT,
          user: { username: 'sultan_baik', avatarUrl: '' },
          data: { entryIds: targets },
        });
      },

      triggerBigSpender() {
        if (isDinaposActive()) {
          const walkMs = 4500;
          const cheerMs = 3000;
          const dialog =
            getActiveProduct().rules?.bigSpender?.dialog || 'Semuanya aku traktir hari ini';
          const queueIds = [
            ...(state.lanes?.regular?.visible || []).map((e) => e.id),
            ...(state.dining?.waitingArea?.visible || []).map((e) => e.id),
          ];
          const seatedIds = (state.dining?.seats || [])
            .filter((s) => s.state === 'occupied' && s.entry)
            .map((s) => s.entry.id);
          const sultanUser = { username: 'sultan_agung', avatarUrl: '' };

          // t0: sequence walking + spotlight + batch_treat
          updateState((prev) => ({
            ...prev,
            sequence: {
              type: 'big_spender',
              userId: 'u-sultan',
              phase: 'walking',
              endsAt: Date.now() + walkMs,
            },
          }));
          emit(EVENTS.STAGE_EFFECT, {
            type: EFFECTS.SPOTLIGHT,
            user: sultanUser,
            data: { coins: 150 },
          });
          emit(EVENTS.STAGE_EFFECT, {
            type: EFFECTS.BATCH_TREAT,
            user: sultanUser,
            data: {
              entryIds: queueIds,
              seatedEntryIds: seatedIds,
              dialog,
              walkMs,
              cheerMs,
            },
          });

          // t0 + walkMs: sequence cheering, semua lunas
          schedule(() => {
            updateState((prev) => {
              if (!prev.sequence) return prev;
              prev.sequence = {
                ...prev.sequence,
                phase: 'cheering',
                endsAt: Date.now() + cheerMs,
              };
              (prev.lanes?.regular?.visible || []).forEach((e) => {
                e.paid = true;
              });
              (prev.dining?.waitingArea?.visible || []).forEach((e) => {
                e.paid = true;
              });
              (prev.dining?.seats || []).forEach((s) => {
                if (s.entry) s.entry.paid = true;
              });
              return prev;
            });
          }, walkMs);

          // t0 + walkMs + cheerMs: batch_end dispersing, pengirim masuk VVIP, sequence null
          schedule(() => {
            const vvipId = `vv-bs-${mockEntrySeq++}`;
            updateState((prev) => {
              prev.sequence = null;
              if (prev.dining) {
                prev.dining.batch = {
                  ...prev.dining.batch,
                  phase: 'dispersing',
                  endsAt: Date.now() + 1400,
                };
                prev.dining.seats.forEach((s) => {
                  if (s.entry) {
                    s.entry.phase = PHASES.EXITING;
                  }
                });
              }
              prev.lanes.vvip.visible = [
                {
                  ...clone(DEFAULT_DINAPOS_VVIP_ENTRY),
                  id: vvipId,
                  userId: 'u-sultan',
                  username: sultanUser.username,
                  avatarUrl: '',
                  phase: PHASES.TO_SEAT,
                  served: false,
                },
                ...(prev.lanes.vvip.visible || []),
              ].slice(0, 2);
              return prev;
            });
            emit(EVENTS.STAGE_EFFECT, {
              type: EFFECTS.BATCH_END,
              data: { entryIds: seatedIds, reason: 'big_spender' },
            });

            // Tamu VVIP duduk & disajikan
            schedule(() => {
              updateState((prev) => {
                const v = prev.lanes.vvip.visible.find((x) => x.id === vvipId);
                if (v) {
                  v.phase = PHASES.SEATED;
                  v.served = true;
                }
                return prev;
              });
            }, 1300);

            // Kursi menjadi dirty -> cleaning
            schedule(() => {
              updateState((prev) => {
                if (!prev.dining) return prev;
                prev.dining.batch = {
                  ...prev.dining.batch,
                  phase: 'cleaning',
                  endsAt: Date.now() + 3200,
                };
                prev.dining.seats = prev.dining.seats.map((s) => ({
                  index: s.index,
                  state: s.entry ? 'dirty' : s.state === 'dirty' ? 'dirty' : 'free',
                  entry: null,
                }));
                return prev;
              });
            }, 1500);

            // Meja bersih kembali ke filling
            schedule(() => {
              updateState((prev) => {
                if (!prev.dining) return prev;
                prev.dining.batch = {
                  number: (prev.dining.batch?.number || 1) + 1,
                  phase: 'filling',
                  endsAt: null,
                };
                prev.dining.seats = prev.dining.seats.map((s) => ({
                  index: s.index,
                  state: 'free',
                  entry: null,
                }));
                return prev;
              });
            }, 4700);
          }, walkMs + cheerMs);
          return;
        }

        const targets = [
          ...state.lanes.regular.visible.map((e) => e.id),
          ...state.lanes.vvip.visible.map((e) => e.id),
        ];
        updateState((prev) => {
          prev.lanes.regular.visible.forEach((entry) => {
            entry.paid = true;
            if (entry.phase === PHASES.PAYING) entry.phase = PHASES.EXITING;
          });
          return prev;
        });
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.SPOTLIGHT,
          user: { username: 'sultan_agung', avatarUrl: '' },
          data: { coins: 150 },
        });
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.BATCH_TREAT,
          user: { username: 'sultan_agung', avatarUrl: '' },
          data: { entryIds: targets },
        });
      },

      runDinaposDineInCycle() {
        if (!isDinaposActive()) return;
        const id = `di-${mockEntrySeq++}`;
        const username = MOCK_SOCIAL_NAMES[mockSocialSeq++ % MOCK_SOCIAL_NAMES.length];
        const menuList = state.menu?.visible || [];
        const picked = menuList[mockEntrySeq % Math.max(1, menuList.length)] || {
          no: 3,
          name: 'Nasi Goreng',
          category: 'Makanan',
          asset: 'nasi-goreng',
        };
        const entry = {
          id,
          userId: id,
          username,
          avatarUrl: '',
          phase: PHASES.AT_GATE,
          paid: false,
          isNpc: false,
          order: { ...picked, mode: ORDER_MODES.DINEIN },
          look: (mockEntrySeq % 6) + 1,
          served: false,
        };

        // 1. Masuk antrean depan kasir
        updateState((prev) => {
          const rest = (prev.lanes.regular.visible || []).map((e) => ({
            ...e,
            phase: PHASES.QUEUED,
          }));
          prev.lanes.regular.visible = [entry, ...rest].slice(0, 6);
          return prev;
        });
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.JOIN,
          user: { username, avatarUrl: '' },
          data: { order: entry.order },
        });

        // 2. Bayar (tap/scan)
        schedule(() => {
          updateState((prev) => {
            const front = prev.lanes.regular.visible.find((e) => e.id === id);
            if (front) front.phase = PHASES.PAYING;
            return prev;
          });
        }, 1400);

        // 3. Jalan ke kursi (`to_seat`)
        schedule(() => {
          updateState((prev) => {
            prev.lanes.regular.visible = prev.lanes.regular.visible.filter((e) => e.id !== id);
            if (prev.lanes.regular.visible[0]) {
              prev.lanes.regular.visible[0].phase = PHASES.AT_GATE;
            }
            if (prev.dining) {
              let freeIdx = prev.dining.seats.findIndex((s) => s.state === 'free');
              if (freeIdx === -1) freeIdx = prev.dining.seats.length - 1;
              prev.dining.seats[freeIdx] = {
                index: freeIdx,
                state: 'occupied',
                entry: { ...entry, phase: PHASES.TO_SEAT, paid: true, served: false },
              };
            }
            return prev;
          });
        }, 2900);

        // 4. Duduk (`seated`), menunggu pramusaji
        schedule(() => {
          updateState((prev) => {
            const seat = prev.dining?.seats?.find((s) => s.entry?.id === id);
            if (seat?.entry) seat.entry.phase = PHASES.SEATED;
            return prev;
          });
        }, 4300);

        // 5. Pramusaji menyajikan makanan (`served: true`) + fase makan
        schedule(() => {
          updateState((prev) => {
            const seat = prev.dining?.seats?.find((s) => s.entry?.id === id);
            if (seat?.entry) seat.entry.served = true;
            if (prev.dining) {
              prev.dining.batch = {
                ...prev.dining.batch,
                phase: 'eating',
                endsAt: Date.now() + 4000,
              };
            }
            return prev;
          });
        }, 5900);

        // 6. Bubar bersama (`dispersing`)
        schedule(() => {
          const allSeatedIds = (state.dining?.seats || [])
            .filter((s) => s.entry)
            .map((s) => s.entry.id);
          updateState((prev) => {
            if (!prev.dining) return prev;
            prev.dining.batch = {
              ...prev.dining.batch,
              phase: 'dispersing',
              endsAt: Date.now() + 1400,
            };
            prev.dining.seats.forEach((s) => {
              if (s.entry) s.entry.phase = PHASES.EXITING;
            });
            return prev;
          });
          emit(EVENTS.STAGE_EFFECT, {
            type: EFFECTS.BATCH_END,
            data: { entryIds: allSeatedIds, reason: 'full' },
          });
        }, 9800);

        // 7. Pramusaji membersihkan meja (`cleaning`)
        schedule(() => {
          updateState((prev) => {
            if (!prev.dining) return prev;
            prev.dining.batch = {
              ...prev.dining.batch,
              phase: 'cleaning',
              endsAt: Date.now() + 3000,
            };
            prev.dining.seats = prev.dining.seats.map((s) => ({
              index: s.index,
              state: s.entry ? 'dirty' : s.state === 'dirty' ? 'dirty' : 'free',
              entry: null,
            }));
            return prev;
          });
        }, 11300);

        // 8. Meja bersih kembali ke `filling`
        schedule(() => {
          updateState((prev) => {
            if (!prev.dining) return prev;
            prev.dining.batch = {
              number: (prev.dining.batch?.number || 1) + 1,
              phase: 'filling',
              endsAt: null,
            };
            prev.dining.seats = prev.dining.seats.map((s) => ({
              index: s.index,
              state: 'free',
              entry: null,
            }));
            return prev;
          });
        }, 14300);
      },

      runDinaposTakeawayCycle() {
        if (!isDinaposActive()) return;
        const id = `tw-${mockEntrySeq++}`;
        const username = MOCK_SOCIAL_NAMES[mockSocialSeq++ % MOCK_SOCIAL_NAMES.length];
        const entry = {
          id,
          userId: id,
          username,
          avatarUrl: '',
          phase: PHASES.AT_GATE,
          paid: false,
          isNpc: false,
          order: {
            no: 13,
            name: 'STMJ',
            category: 'Minuman',
            asset: 'stmj',
            mode: ORDER_MODES.TAKEAWAY,
          },
          look: (mockEntrySeq % 6) + 1,
          served: false,
        };

        updateState((prev) => {
          const rest = (prev.lanes.regular.visible || []).map((e) => ({
            ...e,
            phase: PHASES.QUEUED,
          }));
          prev.lanes.regular.visible = [entry, ...rest].slice(0, 6);
          return prev;
        });
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.JOIN,
          user: { username, avatarUrl: '' },
          data: { order: entry.order },
        });

        schedule(() => {
          updateState((prev) => {
            const front = prev.lanes.regular.visible.find((e) => e.id === id);
            if (front) front.phase = PHASES.PAYING;
            return prev;
          });
        }, 1300);

        schedule(() => {
          updateState((prev) => {
            const front = prev.lanes.regular.visible.find((e) => e.id === id);
            if (front) {
              front.paid = true;
              front.phase = PHASES.HANDOVER;
            }
            return prev;
          });
        }, 2800);

        schedule(() => {
          updateState((prev) => {
            const front = prev.lanes.regular.visible.find((e) => e.id === id);
            if (front) front.phase = PHASES.EXITING;
            return prev;
          });
        }, 4000);

        schedule(() => {
          updateState((prev) => {
            prev.lanes.regular.visible = prev.lanes.regular.visible.filter((e) => e.id !== id);
            if (prev.lanes.regular.visible[0]) {
              prev.lanes.regular.visible[0].phase = PHASES.AT_GATE;
            }
            return prev;
          });
        }, 5200);
      },

      triggerDinaposOvertake() {
        if (!isDinaposActive()) return;
        const list = state.lanes?.regular?.visible || [];
        if (list.length < 3) return;
        const fromIdx = Math.min(list.length - 1, 3);
        const toIdx = 1;
        const mover = list[fromIdx];
        const positions = fromIdx - toIdx;
        if (!mover || positions <= 0) return;

        updateState((prev) => {
          const arr = [...prev.lanes.regular.visible];
          const [picked] = arr.splice(fromIdx, 1);
          arr.splice(toIdx, 0, picked);
          prev.lanes.regular.visible = arr;
          return prev;
        });
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.OVERTAKE,
          user: { username: mover.username, avatarUrl: mover.avatarUrl || '' },
          data: { entryId: mover.id, positions },
        });
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.TIP,
          user: { username: mover.username, avatarUrl: mover.avatarUrl || '' },
          data: { coins: positions },
        });
      },

      triggerDinaposBatchTour() {
        if (!isDinaposActive()) return;
        const seated = (state.dining?.seats || [])
          .filter((s) => s.state === 'occupied' && s.entry && s.entry.phase === PHASES.SEATED)
          .map((s) => s.entry);
        const targets = seated.length > 0 ? seated : [];
        if (targets.length === 0) return;
        const names = targets
          .slice(0, 2)
          .map((e) => e.username)
          .join(', ');
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.BATCH_TOUR,
          data: {
            entryIds: targets.map((e) => e.id),
            summary: `Batch ini ada ${targets.length} pelanggan, ada ${names}, dan lainnya.`,
            stopMs: 1200,
          },
        });
      },

      triggerDinaposChatBubble() {
        if (!isDinaposActive()) return;
        const seatedEntries = (state.dining?.seats || [])
          .filter((s) => s.state === 'occupied' && s.entry && s.entry.phase === PHASES.SEATED)
          .map((s) => s.entry);
        const queueEntries = state.lanes?.regular?.visible || [];
        const pool = seatedEntries.length > 0 ? seatedEntries : queueEntries;
        if (pool.length === 0) return;
        const idx = mockSocialSeq++;
        const target = pool[idx % pool.length];
        const text = MOCK_CHAT_WALKER_MESSAGES[idx % MOCK_CHAT_WALKER_MESSAGES.length];
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.CHAT_BUBBLE,
          user: { username: target.username, avatarUrl: target.avatarUrl || '' },
          data: {
            entryId: target.id,
            text,
            speak: state.ttsEnabled !== false && Boolean(state.chatTtsEnabled),
          },
        });
      },

      triggerTtsPriorityTest() {
        for (let i = 1; i <= 5; i += 1) {
          emit(EVENTS.STAGE_EFFECT, {
            type: EFFECTS.JOIN,
            user: { username: `user_${i}`, avatarUrl: '' },
            data: { vehicle: VEHICLES.MOTOR },
          });
        }
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.FOLLOW,
          user: { username: 'member_baru', avatarUrl: '' },
          data: {},
        });
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.SPOTLIGHT,
          user: { username: 'sultan_vip', avatarUrl: '' },
          data: { coins: 88 },
        });
      },

      triggerFollow() {
        const username = MOCK_SOCIAL_NAMES[mockSocialSeq++ % MOCK_SOCIAL_NAMES.length];
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.FOLLOW,
          user: { username, avatarUrl: '' },
          data: {},
        });
      },

      triggerShare() {
        const username = MOCK_SOCIAL_NAMES[mockSocialSeq++ % MOCK_SOCIAL_NAMES.length];
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.SHARE,
          user: { username, avatarUrl: '' },
          data: {},
        });
      },

      addLikes(amount = 100) {
        if (state.fever?.active) return;
        const product = getActiveProduct();
        const target = state.fever?.target || product.rules?.likeTarget || 500;
        const nextLikes = Math.min(target, (state.fever?.likes || 0) + amount);
        if (nextLikes >= target) {
          startFeverNow();
        } else {
          updateState((prev) => ({
            ...prev,
            fever: { ...prev.fever, likes: nextLikes, target },
          }));
        }
      },

      toggleFever() {
        if (state.fever?.active) {
          stopFeverNow();
        } else {
          startFeverNow();
        }
      },

      spawnNpcFront() {
        const product = getActiveProduct();
        const idx = mockEntrySeq++;
        const npcName = product.npcNames[idx % product.npcNames.length];
        if (isDinaposActive()) {
          const themeId = state.setup?.theme || THEMES.TRUCK_CAFE;
          const menuList = product.themes?.[themeId]?.menu || [];
          const menuItem = menuList[idx % Math.max(1, menuList.length)] || {
            no: 1,
            name: 'Burger',
            category: 'Makanan',
            asset: 'burger',
          };
          const npcEntry = {
            id: `npc-${idx}`,
            userId: `npc-${idx}`,
            username: npcName,
            avatarUrl: '',
            phase: PHASES.AT_GATE,
            paid: false,
            isNpc: true,
            order: {
              no: menuItem.no,
              name: menuItem.name,
              category: menuItem.category,
              asset: menuItem.asset,
              mode: idx % 2 === 0 ? ORDER_MODES.DINEIN : ORDER_MODES.TAKEAWAY,
            },
            look: (idx % 6) + 1,
            served: false,
          };
          updateState((prev) => {
            const rest = prev.lanes.regular.visible.map((item) => ({
              ...item,
              phase: PHASES.QUEUED,
            }));
            prev.lanes.regular.visible = [npcEntry, ...rest].slice(
              0,
              product.rules.maxVisible.regular,
            );
            return prev;
          });
          return;
        }

        const vehicleTypes = [VEHICLES.MOTOR, VEHICLES.MOBIL, VEHICLES.BUS];
        const vehicle = vehicleTypes[idx % vehicleTypes.length];
        const colors = product.vehicles[vehicle]?.colors || ['white'];
        const color = colors[idx % colors.length];
        const npcEntry = {
          id: `npc-${idx}`,
          userId: `npc-${idx}`,
          username: npcName,
          avatarUrl: '',
          vehicle,
          color,
          phase: PHASES.AT_GATE,
          paid: false,
          isNpc: true,
        };

        updateState((prev) => {
          const rest = prev.lanes.regular.visible.map((item) => ({
            ...item,
            phase: PHASES.QUEUED,
          }));
          prev.lanes.regular.visible = [npcEntry, ...rest].slice(
            0,
            product.rules.maxVisible.regular,
          );
          return prev;
        });
      },

      triggerAnnouncement() {
        const product = getActiveProduct();
        const theme = state.setup?.theme || Object.keys(product.themes)[0];
        const list =
          product.themes?.[theme]?.announcements ||
          MOCK_ANNOUNCEMENTS_BY_THEME[theme] ||
          MOCK_ANNOUNCEMENTS_BY_THEME[THEMES.RUKO];
        const text = list[mockAnnounceSeq++ % list.length];
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.ANNOUNCEMENT,
          data: { text },
        });
      },

      getEffectKeys: () =>
        Object.keys(isDinaposActive() ? dinaposEffectsFixture : parisEffectsFixture),
      effectKeys: Object.keys(parisEffectsFixture),
    },
  };
}
