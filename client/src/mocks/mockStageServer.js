import { EVENTS, GATE_MODES, PHASES, THEMES } from '@shared/events.js';
import stageEffectsFixture from '@shared/fixtures/stage-effects.json';
import stateUpdateFixture from '@shared/fixtures/state-update.json';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const PHASE_CYCLE = [PHASES.QUEUED, PHASES.AT_GATE, PHASES.PAYING, PHASES.EXITING];

const DEFAULT_VVIP_ENTRY = {
  id: 'e7',
  userId: 'u7',
  username: 'sultan',
  avatarUrl: '/api/avatar?u=u7',
  vehicle: 'vvip',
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
        vehicle: 'vvip',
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
  }),
};

/**
 * Server tiruan berbasis shared/fixtures/ untuk pengujian StageView tanpa server aktif.
 * Aktif ketika URL memiliki query `?mock=1`.
 */
export function createMockStageSocket(initialPreset = 'default') {
  const listeners = new Map();
  const builder = MOCK_PRESETS[initialPreset] || MOCK_PRESETS.default;
  let state = builder();
  let closed = false;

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
        const builder = MOCK_PRESETS[presetKey];
        if (!builder) return;
        updateState(() => builder());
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
      triggerEffect(effectKey) {
        const effect = stageEffectsFixture[effectKey];
        if (!effect) return;
        emit(EVENTS.STAGE_EFFECT, effect);
      },
      effectKeys: Object.keys(stageEffectsFixture),
    },
  };
}
