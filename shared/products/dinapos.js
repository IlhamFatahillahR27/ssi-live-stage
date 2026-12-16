// Definisi Dinapos (docs/dinapos/spec.md dan kontrak.md bagian 3). Semua angka, teks, dan path aset
// diatur di sini, bukan di kode. Path aset relatif terhadap client/public/. File yang belum ada harus
// dilewati tanpa error. Daftar menu berasal dari docs/dinapos/menu.md lewat scripts/build-menu.js.

import { FLOWS, THEMES } from '../events.js';
import MENUS from './dinapos-menu.json' with { type: 'json' };
import { PARIS } from './paris.js';

const GLOBAL_SFX = '/assets/audio/sfx/global';
const SFX = '/assets/audio/sfx/dinapos';
const BACKGROUNDS = '/assets/backgrounds/dinapos';

const CAFE_SLOTS = { Makanan: 2, Snack: 1, Minuman: 2 };
const MARKET_SLOTS = { Sembako: 2, Snack: 1, Minuman: 2 };

export const DINAPOS = {
  id: 'dinapos',
  name: 'Dinapos',
  tagline: 'Point of Sale System',
  logo: '/assets/logos/dinapos.png',
  companyLogo: '/assets/logos/ssi.png',
  // TODO: isi URL landing page SSI sebelum siaran.
  landingPageUrl: '',
  palette: { primary: '#0E9347', accent: '#FF9100' },
  // Tidak ada `gateModes`: setup.gateMode bernilai null.

  ordering: {
    type: 'menu',
    // Kata setelah nomor menu yang berarti takeaway (tidak peka huruf besar-kecil).
    takeawayWords: ['bungkus', 'take', 'takeaway', 'tw'],
    menuVisible: 5,
  },

  themes: {
    [THEMES.TRUCK_CAFE]: {
      label: 'Truck Cafe',
      flow: FLOWS.DINEIN,
      background: `${BACKGROUNDS}/truck-cafe.webp`,
      vvipBackground: `${BACKGROUNDS}/vvip-room-truck-cafe.webp`,
      // Draf sementara. Teks final ditulis Track B di Tahap 3.
      announcements: [
        'Mampir ke truk kopi kami, yuk! Ketik nomor menunya di komentar, langsung kami siapkan.',
        'Kursi masih ada yang kosong, nih. Siapa mau nongkrong duluan?',
        'Buru-buru? Ketik nomor menu lalu bungkus, pesananmu siap dibawa pulang.',
        'Sore begini enaknya ngopi santai. Pilih menunya, ketik nomornya, ya.',
        'Menu kami bergantian tampil di layar. Nomor yang belum kelihatan juga bisa dipesan.',
        'Tap-tap layar ramai-ramai supaya Happy Hour mulai!',
        'Mau dilayani di ruang VVIP? Kirim gift minimal 20 koin, ya.',
        'Kasir truk ini pakai Dinapos, pesanan tercatat rapi walau antrean panjang.',
      ],
      // Koordinat usulan Track B (kontrak bagian 3.4), dalam piksel latar dunia kecuali `vvipRoom`.
      // Hanya dibaca stage.
      world: {
        size: { width: 1620, height: 1920 },
        viewport: { width: 1080, height: 1280 },
        restView: { x: 0, y: 540, scale: 1 },
        anchors: {
          counter: { x: 760, y: 1450 },
          queueStart: { x: 525, y: 1555 },
          queueDirection: { dx: -78, dy: 4 },
          waitingArea: [
            { x: 152, y: 1392 },
            { x: 248, y: 1392 },
            { x: 344, y: 1392 },
            { x: 440, y: 1392 },
          ],
          // Dua kursi berurutan = satu meja.
          seats: [
            { x: 184, y: 925, flip: false },
            { x: 356, y: 925, flip: true },
            { x: 689, y: 925, flip: false },
            { x: 861, y: 925, flip: true },
            { x: 184, y: 1135, flip: false },
            { x: 356, y: 1135, flip: true },
            { x: 689, y: 1135, flip: false },
            { x: 861, y: 1135, flip: true },
            { x: 1214, y: 925, flip: false },
            { x: 1386, y: 925, flip: true },
            { x: 1214, y: 1135, flip: false },
            { x: 1386, y: 1135, flip: true },
          ],
          // Bukan koordinat dunia: piksel di dalam gambar PiP `vvipBackground` (640×480).
          vvipRoom: [
            { x: 215, y: 276 },
            { x: 425, y: 276 },
          ],
          door: { x: 48, y: 1572 },
        },
        tour: { zoom: 1.28, stopMs: 1000, order: 'left-to-right' },
      },
      menu: MENUS[THEMES.TRUCK_CAFE],
      menuSlots: CAFE_SLOTS,
    },

    [THEMES.RESTORAN]: {
      label: 'Restoran',
      flow: FLOWS.DINEIN,
      background: `${BACKGROUNDS}/restoran.webp`,
      vvipBackground: `${BACKGROUNDS}/vvip-room-restoran.webp`,
      announcements: [
        'Selamat datang di restoran kami. Silakan ketik nomor menu pilihan Anda.',
        'Meja sudah kami siapkan. Kami menantikan pesanan Anda.',
        'Ingin menikmati hidangan di rumah? Ketik nomor menu lalu bungkus.',
        'Silakan pilih hidangan favorit Anda, pramusaji kami siap mengantar.',
        'Menu kami tampil bergantian. Anda boleh memesan nomor mana pun dari daftar.',
        'Ketuk layar bersama untuk membuka Happy Hour.',
        'Ruang VVIP tersedia bagi tamu istimewa dengan gift minimal 20 koin.',
        'Restoran ini memakai Dinapos, sehingga setiap pesanan tercatat dengan rapi.',
      ],
      world: {},
      menu: MENUS[THEMES.RESTORAN],
      menuSlots: CAFE_SLOTS,
      // Gaya sopan: menimpa sebagian `tts` produk.
      tts: {
        join: 'Selamat datang {username}. Pesanan {menu} sedang kami siapkan.',
        tip: 'Terima kasih banyak, {username}, atas kebaikan Anda.',
        spotlight: 'Mohon perhatian. Tamu istimewa kita, {username}, menuju ruang VVIP.',
        batch_treat: 'Sungguh murah hati. {username} mentraktir seluruh tamu.',
        batch_tour: 'Saat ini kami menjamu {count} tamu, di antaranya {names}.',
        follow: 'Selamat bergabung, {username}, member baru Dinapos.',
      },
    },

    [THEMES.MINIMARKET]: {
      label: 'Minimarket',
      flow: FLOWS.LANE,
      background: `${BACKGROUNDS}/minimarket.webp`,
      vvipBackground: `${BACKGROUNDS}/vvip-room-minimarket.webp`,
      announcements: [
        'Selamat datang di minimarket kami. Ketik nomor barang yang mau dibeli, ya.',
        'Kasir lagi lengang, nih. Yuk belanja sekarang!',
        'Stok dapur menipis? Ketik nomornya, kami bantu di kasir.',
        'Barang di layar bergantian tampil. Nomor lain juga boleh diketik.',
        'Jangan lupa camilan dan minumannya sebelum pulang.',
        'Tap-tap layar bareng supaya Happy Hour mulai!',
        'Mau lewat kasir express? Kirim gift minimal 20 koin, ya.',
        'Kasir kami pakai Dinapos, belanjaan terhitung cepat dan rapi.',
      ],
      menu: MENUS[THEMES.MINIMARKET],
      menuSlots: MARKET_SLOTS,
      tts: {
        join: '{username} belanja {menu}.',
        spotlight: 'Perhatian! {username} lewat kasir express.',
        batch_treat: 'Luar biasa! {username} mentraktir belanjaan semuanya!',
      },
    },
  },

  rules: {
    // Jumlah yang tampil per blok. Sisanya menjadi "+N menunggu".
    maxVisible: { regular: 6, waiting: 4, vvip: 2 },
    // Lama tiap phase dalam milidetik. `servePerSeat` dan `clean` adalah waktu pramusaji.
    serviceMs: { at_gate: 1500, paying: 1500, handover: 1000, to_seat: 1500, exiting: 1000, servePerSeat: 1500, clean: 4000 },
    // `*Range` adalah batas [min, max] yang diterima dari operator.
    dining: {
      capacity: 8,
      capacityRange: [4, 12],
      eatMs: 15000,
      eatSecRange: [5, 60],
      idleStayMs: 60000,
      idleStaySecRange: [15, 180],
      tourEveryMs: 40000,
      tourEverySecRange: [15, 180],
      tourMinSeated: 3,
      tourStopMs: 1000,
    },
    menu: { everyMs: 180000, everySecRange: [60, 600] },
    // `overtakeMaxPerGift: null` = tanpa batas.
    gift: { mode: 'overtake', overtakePerCoin: 1, overtakeMaxPerGift: null, vvipTreatsAhead: false },
    coins: { vvipMin: 20, batchMin: 100 },
    bigSpender: { walkMs: 5000, cheerMs: 3000, dialog: 'Semuanya aku traktir hari ini' },
    vvip: { stayMs: 15000 },
    fever: { durationMs: 20000, serviceMultiplier: 0.4, label: 'Happy Hour' },
    likeTarget: PARIS.rules.likeTarget,
    idle: { ...PARIS.rules.idle },
    spotlightMs: PARIS.rules.spotlightMs,
    chatWalker: { ...PARIS.rules.chatWalker },
    queueOverload: PARIS.rules.queueOverload,
    usernameMaxLength: PARIS.rules.usernameMaxLength,
  },

  npcNames: ['Kak Ayu', 'Mas Bagas', 'Mbak Laras', 'Bang Raka', 'Bu Ningsih', 'Pak Harto'],

  // Draf teks TTS, menunggu persetujuan pengguna. Tema boleh menimpa lewat `themes.*.tts`.
  // Placeholder: {username}, {menu}, {count}, {names}. `announcement` memakai data.text.
  tts: {
    lang: 'id-ID',
    join: '{username} pesan {menu}.',
    tip: 'Terima kasih {username} atas tipnya!',
    spotlight: 'Perhatian! {username} masuk ruang VVIP.',
    batch_treat: 'Luar biasa! {username} mentraktir semuanya!',
    batch_tour: 'Batch ini ada {count} pelanggan, ada {names}, dan lainnya.',
    follow: 'Selamat datang {username}, member baru Dinapos!',
    share: 'Terima kasih {username} sudah membagikan siaran.',
    fever_start: 'Happy Hour mulai!',
    fever_end: 'Happy Hour selesai. Terima kasih semuanya.',
  },

  // Daftar dan pemakaian tiap suara ada di docs/dinapos/aset.md bagian 7.
  sfx: {
    giftSmall: `${GLOBAL_SFX}/gift-small.mp3`,
    giftVip: `${GLOBAL_SFX}/gift-vip.mp3`,
    bigSpender: `${GLOBAL_SFX}/big-spender.mp3`,
    follow: `${GLOBAL_SFX}/follow.mp3`,
    share: `${GLOBAL_SFX}/share.mp3`,
    feverStart: `${GLOBAL_SFX}/fever-start.mp3`,
    inFeverMode: `${GLOBAL_SFX}/in-fever-mode.mp3`,
    orderBell: `${SFX}/order-bell.mp3`,
    scan: `${SFX}/scan.mp3`,
    payDone: `${SFX}/pay-done.mp3`,
    bagHandover: `${SFX}/bag-handover.mp3`,
    plateServe: `${SFX}/plate-serve.mp3`,
    chairMove: `${SFX}/chair-move.mp3`,
    cleanTable: `${SFX}/clean-table.mp3`,
    batchBell: `${SFX}/batch-bell.mp3`,
    doorBell: `${SFX}/door-bell.mp3`,
    overtake: `${SFX}/overtake.mp3`,
    cameraTour: `${SFX}/camera-tour.mp3`,
    happyHourLoop: `${SFX}/happy-hour-loop.mp3`,
    eating: `${SFX}/eating.mp3`,
    scannerBeep: `${SFX}/scanner-beep.mp3`,
    storeChime: `${SFX}/store-chime.mp3`,
    expressTick: `${SFX}/express-tick.mp3`,
  },

  // Hanya diputar di panel kontrol, sama dengan PARIS.
  alertSfx: { ...PARIS.alertSfx },
};
