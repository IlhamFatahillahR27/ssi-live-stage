import { EFFECTS, EVENTS, GATE_MODES, PHASES, THEMES, VEHICLES } from '@shared/events.js';
import stageEffectsFixture from '@shared/fixtures/stage-effects.json';
import stateUpdateFixture from '@shared/fixtures/state-update.json';
import { PARIS } from '@shared/products.js';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const PHASE_CYCLE = [PHASES.QUEUED, PHASES.AT_GATE, PHASES.PAYING, PHASES.EXITING];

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
  'Wah seru banget parkirannya!',
  'Halo admin, parkirannya keren nih!',
  'Cara ikut antre ketik angka ya kak?',
  'Coba mode operator dong bang!',
  'Keren banget sistem PARIS ini!',
];

const DEFAULT_VVIP_ENTRY = {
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

export const MOCK_PRESETS = {
  default: () => clone(stateUpdateFixture),
  regular_only: () => {
    const next = clone(stateUpdateFixture);
    next.lanes.vvip = { visible: [], waiting: 0 };
    return next;
  },
  operator: () => {
    const next = clone(stateUpdateFixture);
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
    const next = clone(stateUpdateFixture);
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
    const next = clone(stateUpdateFixture);
    next.lanes.regular.waiting = 12;
    next.lanes.vvip.visible = [
      { ...DEFAULT_VVIP_ENTRY, id: 'v1', phase: PHASES.PAYING },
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
};

/**
 * Server tiruan berbasis shared/fixtures/ untuk pengujian StageView tanpa server aktif.
 * Aktif ketika URL memiliki query `?mock=1`.
 */
export function createMockStageSocket(initialPreset = 'default') {
  const listeners = new Map();
  const timers = new Set();
  const builder = MOCK_PRESETS[initialPreset] || MOCK_PRESETS.default;
  let state = builder();
  let closed = false;
  let mockEntrySeq = 100;
  let mockSocialSeq = 0;
  let mockAnnounceSeq = 0;
  let feverTimerId = null;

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
    const mode = state.setup?.gateMode || GATE_MODES.MANLESS;
    const base = PARIS.rules.serviceMs[mode] || PARIS.rules.serviceMs.manless;
    const mult = state.fever?.active ? PARIS.rules.fever.serviceMultiplier || 0.4 : 1;
    return {
      at_gate: Math.max(250, Math.round(base.at_gate * mult)),
      paying: Math.max(300, Math.round(base.paying * mult)),
      exiting: Math.max(300, Math.round(base.exiting * mult)),
    };
  }

  function startFeverNow() {
    if (feverTimerId) {
      clearTimeout(feverTimerId);
      timers.delete(feverTimerId);
      feverTimerId = null;
    }
    const durationMs = PARIS.rules.fever.durationMs || 20000;
    const endsAt = Date.now() + durationMs;
    const target = state.fever?.target || PARIS.rules.likeTarget;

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
    const target = state.fever?.target || PARIS.rules.likeTarget;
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
      setGateMode(gateMode) {
        updateState((prev) => ({
          ...prev,
          setup: { ...prev.setup, gateMode },
        }));
      },
      setTheme(theme) {
        updateState((prev) => ({
          ...prev,
          setup: { ...prev.setup, theme },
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
          prev.lanes.vvip = hasVvip
            ? { visible: [], waiting: 0 }
            : { visible: [clone(DEFAULT_VVIP_ENTRY)], waiting: 0 };
          return prev;
        });
      },
      cycleRegularFrontPhase() {
        updateState((prev) => {
          const front = prev.lanes.regular.visible[0];
          if (!front) return prev;
          const idx = PHASE_CYCLE.indexOf(front.phase);
          front.phase = PHASE_CYCLE[(idx + 1) % PHASE_CYCLE.length];
          return prev;
        });
      },
      cycleVvipFrontPhase() {
        updateState((prev) => {
          const front = prev.lanes.vvip.visible[0];
          if (!front) return prev;
          const idx = PHASE_CYCLE.indexOf(front.phase);
          front.phase = PHASE_CYCLE[(idx + 1) % PHASE_CYCLE.length];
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
      /**
       * Uji pejalan kaki komentar bebas (`chat_walker`).
       * Otomatis mengosongkan jalur parkir terlebih dahulu sesuai aturan server (hanya saat sepi).
       */
      triggerChatWalker() {
        const needsClear =
          (state.lanes?.regular?.visible?.length || 0) > 0 ||
          (state.lanes?.vvip?.visible?.length || 0) > 0;
        if (needsClear) {
          updateState((prev) => ({
            ...prev,
            lanes: {
              regular: { visible: [], waiting: 0 },
              vvip: { visible: [], waiting: 0 },
            },
          }));
        }
        const idx = mockSocialSeq++;
        const username = MOCK_SOCIAL_NAMES[idx % MOCK_SOCIAL_NAMES.length];
        const text = MOCK_CHAT_WALKER_MESSAGES[idx % MOCK_CHAT_WALKER_MESSAGES.length];
        schedule(() => {
          emit(EVENTS.STAGE_EFFECT, {
            type: EFFECTS.CHAT_WALKER,
            user: { username, avatarUrl: '' },
            data: {
              text,
              speak: state.ttsEnabled !== false && Boolean(state.chatTtsEnabled),
            },
          });
        }, needsClear ? 80 : 0);
      },
      triggerEffect(effectKey) {
        const effect = stageEffectsFixture[effectKey];
        if (!effect) return;
        emit(EVENTS.STAGE_EFFECT, effect);
      },

      /**
       * Jalankan 1 siklus penuh kendaraan reguler: at_gate -> paying -> exiting -> keluar.
       */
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
          data: { vehicle: state.lanes.regular.visible[0]?.vehicle || VEHICLES.MOBIL },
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

      /**
       * Jalankan 1 siklus penuh jalur VVIP: spotlight -> at_gate -> exiting -> keluar.
       */
      runVvipCycle() {
        const timing = getServiceTiming();
        const id = `vv${mockEntrySeq++}`;
        const username = `sultan_${mockEntrySeq - 100}`;

        updateState((prev) => {
          prev.lanes.vvip.visible = [
            {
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
        }, timing.at_gate);

        schedule(() => {
          updateState((prev) => {
            if (prev.lanes.vvip.visible[0]?.id === id) {
              prev.lanes.vvip.visible.shift();
            }
            return prev;
          });
        }, timing.at_gate + timing.exiting);
      },

      /**
       * Uji antrean Spotlight: 3 gift VVIP datang bersamaan.
       */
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

      /**
       * Uji traktir kendaraan di depan pengirim (20-99 coin).
       */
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

      /**
       * Uji Big Spender 100+ coin: Spotlight emas + Traktir 1 Batch + Konfeti + Sorakan.
       */
      triggerBigSpender() {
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

      /**
       * Uji prioritas & pembatasan antrean TTS (Komentar banjir -> Follow -> VVIP).
       */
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

      /**
       * Uji sambutan Follow (member baru PARIS).
       */
      triggerFollow() {
        const username = MOCK_SOCIAL_NAMES[mockSocialSeq++ % MOCK_SOCIAL_NAMES.length];
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.FOLLOW,
          user: { username, avatarUrl: '' },
          data: {},
        });
      },

      /**
       * Uji notifikasi Share singkat.
       */
      triggerShare() {
        const username = MOCK_SOCIAL_NAMES[mockSocialSeq++ % MOCK_SOCIAL_NAMES.length];
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.SHARE,
          user: { username, avatarUrl: '' },
          data: {},
        });
      },

      /**
       * Tambahkan like ke progress bar; otomatis memicu Fever Mode (Palang Kilat) saat penuh.
       */
      addLikes(amount = 100) {
        if (state.fever?.active) return;
        const target = state.fever?.target || PARIS.rules.likeTarget;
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

      /**
       * Toggle Fever Mode (Palang Kilat) secara langsung untuk pengujian.
       */
      toggleFever() {
        if (state.fever?.active) {
          stopFeverNow();
        } else {
          startFeverNow();
        }
      },

      /**
       * Memunculkan kendaraan NPC (`isNpc: true`) langsung di antrean terdepan untuk verifikasi tanda BOT.
       */
      spawnNpcFront() {
        const idx = mockEntrySeq++;
        const npcName = PARIS.npcNames[idx % PARIS.npcNames.length];
        const vehicleTypes = [VEHICLES.MOTOR, VEHICLES.MOBIL, VEHICLES.BUS];
        const vehicle = vehicleTypes[idx % vehicleTypes.length];
        const colors = PARIS.vehicles[vehicle]?.colors || ['white'];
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
            PARIS.rules.maxVisible.regular,
          );
          return prev;
        });
      },

      /**
       * Memutar pengumuman PA bergilir sesuai tema aktif (ruko / kampus / rumah-sakit) lewat TTS + banner.
       */
      triggerAnnouncement() {
        const theme = state.setup?.theme || THEMES.RUKO;
        const list =
          MOCK_ANNOUNCEMENTS_BY_THEME[theme] ||
          PARIS.themes[theme]?.announcements ||
          MOCK_ANNOUNCEMENTS_BY_THEME[THEMES.RUKO];
        const text = list[mockAnnounceSeq++ % list.length];
        emit(EVENTS.STAGE_EFFECT, {
          type: EFFECTS.ANNOUNCEMENT,
          data: { text },
        });
      },

      effectKeys: Object.keys(stageEffectsFixture),
    },
  };
}
