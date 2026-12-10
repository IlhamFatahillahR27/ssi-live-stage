// Kontrak antar track (docs/ROADMAP.md bagian 5). Dibaca server dan client.

/**
 * Client menyebutkan perannya saat tersambung: io({ auth: { role: ROLES.STAGE } }).
 * Server memakainya untuk mengirim `alert:operator` ke panel kontrol saja.
 */
export const ROLES = {
  STAGE: 'stage',
  CONTROL: 'control',
};

export const EVENTS = {
  // server -> stage, control. Payload: snapshot penuh (fixtures/state-update.json)
  STATE_UPDATE: 'state:update',
  // server -> stage. Payload: { type, user?, data } (fixtures/stage-effects.json)
  STAGE_EFFECT: 'stage:effect',
  // control -> server. Payload: { username, theme, gateMode }
  CONTROL_SETUP: 'control:setup',
  // control -> server. Tanpa payload.
  CONTROL_CONNECT: 'control:connect',
  CONTROL_DISCONNECT: 'control:disconnect',
  // control -> server. Payload: { kind, value }
  //   comment: value = '1' | '2' | '3'
  //   gift:    value = { coins, userId? }  (userId = pengirim yang sudah antre, untuk uji traktir)
  //   like:    value = jumlah like
  //   follow, share: tanpa value
  CONTROL_SIMULATE: 'control:simulate',
  // control -> server. Payload: { action, value }
  //   clear_queue: tanpa value
  //   set_npc, set_mute: value = true | false
  CONTROL_OVERRIDE: 'control:override',
  // server -> control. Payload: { code, message }
  ALERT_OPERATOR: 'alert:operator',
};

export const THEMES = {
  RUKO: 'ruko',
  KAMPUS: 'kampus',
  RUMAH_SAKIT: 'rumah-sakit',
};

export const GATE_MODES = {
  OPERATOR: 'operator',
  MANLESS: 'manless',
};

export const CONNECTION = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
};

export const LANES = {
  REGULAR: 'regular',
  VVIP: 'vvip',
};

export const VEHICLES = {
  MOTOR: 'motor',
  MOBIL: 'mobil',
  BUS: 'bus',
  VVIP: 'vvip',
};

export const PHASES = {
  QUEUED: 'queued',
  AT_GATE: 'at_gate',
  PAYING: 'paying',
  EXITING: 'exiting',
};

export const EFFECTS = {
  JOIN: 'join',
  TIP: 'tip',
  SPOTLIGHT: 'spotlight',
  TREAT: 'treat',
  BATCH_TREAT: 'batch_treat',
  FOLLOW: 'follow',
  SHARE: 'share',
  FEVER_START: 'fever_start',
  FEVER_END: 'fever_end',
  ANNOUNCEMENT: 'announcement',
};

export const SIMULATE_KINDS = {
  COMMENT: 'comment',
  GIFT: 'gift',
  FOLLOW: 'follow',
  SHARE: 'share',
  LIKE: 'like',
};

export const OVERRIDE_ACTIONS = {
  CLEAR_QUEUE: 'clear_queue',
  SET_NPC: 'set_npc',
  SET_MUTE: 'set_mute',
};

export const ALERT_CODES = {
  DISCONNECT: 'disconnect',
  ERROR: 'error',
  QUEUE_OVERLOAD: 'queue_overload',
};
