// Kontrak antar track (docs/ROADMAP.md bagian 5, diperluas docs/dinapos/kontrak.md untuk Dinapos).
// Dibaca server dan client.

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
  // control -> server. Payload: { username, product?, theme, gateMode? }
  //   product default produk saat ini. gateMode diabaikan jika produk tidak punya mode gate.
  //   Ganti produk, atau ganti ke tema dengan flow berbeda, mengosongkan antrean dan akumulasi gift.
  CONTROL_SETUP: 'control:setup',
  // control -> server. Tanpa payload.
  CONTROL_CONNECT: 'control:connect',
  CONTROL_DISCONNECT: 'control:disconnect',
  // control -> server. Payload: { kind, value }
  //   comment: value = '1' | '2' | '3' (PARIS), atau '13' | '13 bungkus' (Dinapos)
  //   gift:    value = { coins, userId? }  (userId = pengirim yang sudah antre, untuk uji traktir)
  //   like:    value = jumlah like
  //   follow, share: tanpa value
  CONTROL_SIMULATE: 'control:simulate',
  // control -> server. Payload: { action, value }
  //   clear_queue: tanpa value
  //   set_npc, set_mute: value = true | false
  //   set_tts: value = true | false. Matikan/nyalakan seluruh TTS, SFX tetap jalan.
  //   set_chat_tts: value = true | false. TTS khusus komentar bebas (chat_walker).
  //   set_chat_cooldown: value = detik (bilangan bulat 0-600). Jeda per user antar chat_walker, 0 = tanpa batas.
  //   block_user: value = userId. Blacklist sesi: user tidak tampil di stage dan tidak dibacakan.
  //   Dinapos (nilai detik bilangan bulat; di luar rentang rules.*Range diabaikan):
  //   set_batch_capacity: value = jumlah kursi, berlaku batch berikutnya.
  //   set_eat_sec, set_idle_stay_sec, set_menu_interval_sec, set_tour_interval_sec: value = detik.
  //   rotate_menu, tour_now: tanpa value.
  CONTROL_OVERRIDE: 'control:override',
  // server -> control. Payload: { code, message }
  //   suspicious_chat menambah { userId, username, text }: komentar yang terdeteksi promosi/judol.
  ALERT_OPERATOR: 'alert:operator',
};

export const PRODUCT_IDS = {
  PARIS: 'paris',
  DINAPOS: 'dinapos',
};

export const THEMES = {
  // PARIS
  RUKO: 'ruko',
  KAMPUS: 'kampus',
  RUMAH_SAKIT: 'rumah-sakit',
  // Dinapos
  TRUCK_CAFE: 'truck-cafe',
  RESTORAN: 'restoran',
  MINIMARKET: 'minimarket',
};

// Alur layanan, ditentukan tema (`theme.flow`, tanpa nilai = lane). 'clinic' dicadangkan untuk Medieva.
export const FLOWS = {
  LANE: 'lane',
  DINEIN: 'dinein',
};

export const ORDER_MODES = {
  DINEIN: 'dinein',
  TAKEAWAY: 'takeaway',
};

// Produk tanpa mode gate (Dinapos) mengirim setup.gateMode = null.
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
  AT_GATE: 'at_gate', // PARIS: di gate. Dinapos: di kasir.
  PAYING: 'paying',
  EXITING: 'exiting', // PARIS: keluar. Dinapos: pergi atau bubar.
  // Dinapos saja:
  HANDOVER: 'handover', // serah terima takeaway
  WAITING_SEAT: 'waiting_seat', // sudah bayar, menunggu kursi di area tunggu
  TO_SEAT: 'to_seat', // berjalan ke kursi atau ruang VVIP
  SEATED: 'seated', // duduk; `served` = makanan sudah diantar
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
  // Komentar bebas (bukan 1/2/3) saat jalur sepi. data: { text, speak }, user: ada.
  CHAT_WALKER: 'chat_walker',
  // Dinapos saja (bentuk data: docs/dinapos/kontrak.md bagian 7).
  OVERTAKE: 'overtake',
  BATCH_TOUR: 'batch_tour',
  BATCH_END: 'batch_end',
  MENU_ROTATE: 'menu_rotate',
  CHAT_BUBBLE: 'chat_bubble',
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
  SET_TTS: 'set_tts',
  SET_CHAT_TTS: 'set_chat_tts',
  SET_CHAT_COOLDOWN: 'set_chat_cooldown',
  BLOCK_USER: 'block_user',
  // Dinapos saja
  SET_BATCH_CAPACITY: 'set_batch_capacity',
  SET_EAT_SEC: 'set_eat_sec',
  SET_IDLE_STAY_SEC: 'set_idle_stay_sec',
  SET_MENU_INTERVAL_SEC: 'set_menu_interval_sec',
  ROTATE_MENU: 'rotate_menu',
  SET_TOUR_INTERVAL_SEC: 'set_tour_interval_sec',
  TOUR_NOW: 'tour_now',
};

export const ALERT_CODES = {
  DISCONNECT: 'disconnect',
  ERROR: 'error',
  QUEUE_OVERLOAD: 'queue_overload',
  SUSPICIOUS_CHAT: 'suspicious_chat',
};
