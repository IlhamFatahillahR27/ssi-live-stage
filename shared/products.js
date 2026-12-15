// Definisi produk. Semua angka, teks, dan path aset diatur di sini, bukan di kode.
// Path aset relatif terhadap client/public/. File yang belum ada harus dilewati tanpa error.

import { GATE_MODES, THEMES, VEHICLES } from './events.js';

const GLOBAL_SFX = '/assets/audio/sfx/global';
const PARIS_SFX = '/assets/audio/sfx/paris';
const ALERT_SFX = '/assets/audio/alert';

export const PARIS = {
  id: 'paris',
  name: 'PARIS',
  tagline: 'Parking Management System',
  logo: '/assets/logos/paris.png',
  companyLogo: '/assets/logos/ssi.png',
  // TODO: isi URL landing page SSI sebelum siaran.
  landingPageUrl: '',
  palette: { primary: '#FAF50A', asphalt: '#1E242B' },

  themes: {
    [THEMES.RUKO]: {
      label: 'Ruko',
      background: '/assets/backgrounds/paris/ruko.webp',
      // Minimal 8 variasi per tema, dibacakan bergilir saat idle.
      announcements: [
        'Mampir parkir di ruko kami, yuk! Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.',
        'Gerbang keluar lagi lengang. Siapa mau lewat duluan?',
        'Habis belanja di ruko? Ketik angka kendaraanmu, langsung kami antar ke gerbang.',
        'Sistem parkir PARIS siap melayani 24 jam! Ketik 1, 2, atau 3 di komentar sekarang.',
        'Tap-tap layar untuk isi Palang Kilat! Penuh 500 like, semua palang melaju super cepat.',
        'Mau bebas antre lewat Jalur VVIP? Kirim gift minimal 20 koin dan langsung jadi prioritas!',
        'Bayar parkir makin praktis dengan QRIS dan E-Money di gerbang otomatis PARIS.',
        'Ruko ramai, parkir tetap rapi dan tertib bersama PARIS dari Solusi Sistem Informasi.',
      ],
    },
    [THEMES.KAMPUS]: {
      label: 'Kampus',
      background: '/assets/backgrounds/paris/kampus.webp',
      announcements: [
        'Kuliah sudah selesai! Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.',
        'Parkiran kampus siap melayani. Siapa yang mau pulang duluan?',
        'Jangan lupa pulang, ya. Ketik angka kendaraanmu sekarang.',
        'Habis nongkrong di kantin atau perpustakaan? Yuk keluar bareng, ketik 1, 2, atau 3!',
        'Ayo teman-teman mahasiswa, tap like bareng supaya Palang Kilat kampus aktif!',
        'Lagi buru-buru kejar jadwal berikutnya? Pakai Jalur VVIP dengan gift 20 koin biar bebas antre!',
        'Keluar parkiran kampus makin cepat tanpa antre panjang, cukup scan QRIS atau tap E-Money.',
        'Parkiran kampus modern, rapi, dan anti macet dengan sistem parkir PARIS.',
      ],
    },
    [THEMES.RUMAH_SAKIT]: {
      label: 'Rumah Sakit',
      background: '/assets/backgrounds/paris/rumah-sakit.webp',
      announcements: [
        'Selamat datang. Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.',
        'Semoga lekas sembuh. Gerbang keluar siap melayani dengan tenang.',
        'Silakan ketik angka kendaraan Anda untuk keluar parkir.',
        'Mohon menjaga ketenangan area rumah sakit dan tidak membunyikan klakson.',
        'Terima kasih telah berkunjung. Ketik angka kendaraan Anda, palang siap dibuka dengan nyaman.',
        'Pembayaran non-tunai QRIS dan E-Money tersedia untuk mempercepat akses keluar rumah sakit.',
        'Bantu aktifkan Palang Kilat dengan tap like agar arus keluar parkir semakin lancar.',
        'Semoga Anda dan keluarga selalu diberi kesehatan. Hati-hati di perjalanan pulang.',
      ],
    },
  },

  gateModes: {
    [GATE_MODES.OPERATOR]: { label: 'Petugas Operator', paySfx: ['operatorPay'] },
    [GATE_MODES.MANLESS]: { label: 'Manless (QRIS / E-Money)', paySfx: ['qrisSuccess', 'emoneyTap'] },
  },

  // Menu komentar. `vehicle` juga menjadi kunci ke `vehicles`.
  commands: [
    { key: '1', vehicle: VEHICLES.MOTOR, label: 'Motor' },
    { key: '2', vehicle: VEHICLES.MOBIL, label: 'Mobil' },
    { key: '3', vehicle: VEHICLES.BUS, label: 'Bus / Truk' },
  ],

  // Sprite: /assets/vehicles/paris-{vehicle}-{color}.svg
  vehicles: {
    [VEHICLES.MOTOR]: { label: 'motor', colors: ['red', 'blue', 'green', 'white'], exitSfx: 'motor' },
    [VEHICLES.MOBIL]: { label: 'mobil', colors: ['red', 'blue', 'green', 'white'], exitSfx: 'mobil' },
    [VEHICLES.BUS]: { label: 'bus', colors: ['red', 'blue', 'green', 'white'], exitSfx: 'bus' },
    [VEHICLES.VVIP]: { label: 'mobil VVIP', colors: ['gold'], exitSfx: 'mobil' },
  },

  rules: {
    // Jumlah kendaraan yang tampil per jalur. Sisanya menjadi "+N menunggu".
    maxVisible: { regular: 6, vvip: 2 },
    // Lama tiap phase dalam milidetik.
    serviceMs: {
      [GATE_MODES.OPERATOR]: { at_gate: 1000, paying: 2000, exiting: 1000 },
      [GATE_MODES.MANLESS]: { at_gate: 1000, paying: 1200, exiting: 1000 },
    },
    coins: { vvipMin: 20, batchMin: 100 },
    likeTarget: 500,
    // Selama fever, lama tiap phase dikalikan serviceMultiplier.
    fever: { durationMs: 20000, serviceMultiplier: 0.4 },
    idle: { afterMs: 30000, npcEveryMs: 12000, announcementEveryMs: 45000 },
    spotlightMs: 5000,
    // Pejalan kaki dari komentar bebas. Teks dipotong ke maxLength karakter. Satu user maksimal satu
    // pejalan kaki per perUserCooldownMs; user lain tidak ditahan. cooldownMs hanya untuk alert
    // suspicious_chat per user.
    chatWalker: { maxLength: 45, cooldownMs: 8000, perUserCooldownMs: 60000, displayMs: 6000, maxBackgroundWalkers: 3 },
    // Alert operator jika total antrean melebihi angka ini.
    queueOverload: 50,
    usernameMaxLength: 15,
  },

  npcNames: ['Pak Budi', 'Bu Sari', 'Mas Joko', 'Mbak Rina', 'Bang Ucok', 'Kak Dewi'],

  // Teks TTS per jenis stage:effect. Placeholder: {username}, {vehicle}.
  // `announcement` memakai data.text, diambil dari themes.*.announcements.
  tts: {
    lang: 'id-ID',
    join: '{username} masuk antrean dengan {vehicle}.',
    tip: 'Terima kasih {username} atas tipnya!',
    spotlight: 'Perhatian! {username} masuk lewat jalur VVIP.',
    treat: '{username} mentraktir parkir kendaraan di depannya. Terima kasih!',
    batch_treat: 'Luar biasa! {username} mentraktir parkir semuanya!',
    follow: 'Selamat datang {username}, member baru PARIS!',
    share: 'Terima kasih {username} sudah membagikan siaran.',
    fever_start: 'Palang Kilat aktif!',
    fever_end: 'Palang Kilat selesai. Terima kasih semuanya.',
  },

  sfx: {
    giftSmall: `${GLOBAL_SFX}/gift-small.mp3`,
    giftVip: `${GLOBAL_SFX}/gift-vip.mp3`,
    bigSpender: `${GLOBAL_SFX}/big-spender.mp3`,
    follow: `${GLOBAL_SFX}/follow.mp3`,
    share: `${GLOBAL_SFX}/share.mp3`,
    feverStart: `${GLOBAL_SFX}/fever-start.mp3`,
    inFeverMode: `${GLOBAL_SFX}/in-fever-mode.mp3`,
    gateOpen: `${PARIS_SFX}/gate-open.mp3`,
    gateClose: `${PARIS_SFX}/gate-close.mp3`,
    qrisSuccess: `${PARIS_SFX}/qris-success.mp3`,
    emoneyTap: `${PARIS_SFX}/emoney-tap.mp3`,
    operatorPay: `${PARIS_SFX}/operator-pay.mp3`,
    motor: `${PARIS_SFX}/motor.mp3`,
    mobil: `${PARIS_SFX}/mobil.mp3`,
    bus: `${PARIS_SFX}/bus.mp3`,
  },

  // Hanya diputar di panel kontrol. Kunci sama dengan `code` pada alert:operator.
  alertSfx: {
    disconnect: `${ALERT_SFX}/disconnect.mp3`,
    error: `${ALERT_SFX}/error.mp3`,
    queue_overload: `${ALERT_SFX}/queue-overload.mp3`,
  },
};

export const PRODUCTS = { [PARIS.id]: PARIS };

export const DEFAULT_SETUP = {
  username: '',
  theme: THEMES.RUKO,
  gateMode: GATE_MODES.MANLESS,
};
