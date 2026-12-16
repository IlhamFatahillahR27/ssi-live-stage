import { STAGE_HEIGHT, STAGE_WIDTH } from '../StageCanvas.jsx';

/**
 * Usulan koordinat `world` dan `anchors` untuk tema Truck Cafe (kontrak.md bagian 3.4 & aset.md bagian 9).
 * Dipakai sebagai fallback di Tahap 1B sampai Track A memasukkannya ke `shared/products/dinapos.js`.
 *
 * Latar dunia: 1620×1920 px (`truck-cafe.webp`):
 * - y 0..705    : langit sore, pepohonan, lampu hias, pagar kayu
 * - y 705..1255 : teras kayu area makan outdoor (6 meja × 2 kursi = 12 kursi)
 * - y 1255..1320: pembatas batu antara teras makan dan halaman plaza
 * - y 1320..1920: halaman plaza paving untuk area tunggu, truk kopi besar, gerbang masuk, dan antrean kasir
 *
 * Posisi kamera diam (`restView`): potongan 1080×1280 pada skala 1 dari (x: 0, y: 540),
 * menampilkan truk besar + kasir + bubble ucapan kasir, antrean 6 pelanggan besar di depan truk,
 * gerbang masuk kiri, area tunggu 4 titik, dan sebagian area makan (4 meja / 8 kursi kiri-tengah;
 * 2 meja kanan tampil saat tur kamera atau kapasitas > 8).
 */
/**
 * Koordinat dunia Truck Cafe (1620×1920, restView x=0..1080, y=540..1820):
 * - Tata letak & ukuran meja/kursi/karakter duduk bersifat DINAMIS menyesuaikan `dining.settings.capacity`
 *   (4–12 kursi -> 2–6 meja), seluruhnya tampil utuh di dalam tampilan awal `restView`.
 * - Makin sedikit kapasitas kursi batch, meja & karakter duduk otomatis makin besar;
 *   saat kapasitas 12 (6 meja = 3 kolom × 2 baris), proporsi tetap besar & terbaca jelas di layar HP.
 * - Area tunggu (`waitingArea`) disesuaikan ukurannya agar proporsional di bawah teras makan.
 */
export const TRUCK_CAFE_WORLD_FALLBACK = {
  size: { width: 1620, height: 1920 },
  viewport: { width: STAGE_WIDTH, height: STAGE_HEIGHT },
  restView: { x: 0, y: 540, scale: 1 },
  anchors: {
    counter: { x: 910, y: 1410 },
    queueStart: { x: 790, y: 1676 },
    queueDirection: { dx: -119, dy: 0 },
    waitingArea: [
      { x: 96, y: 1386 },
      { x: 214, y: 1386 },
      { x: 332, y: 1386 },
      { x: 450, y: 1386 },
    ],
    // Fallback statis 12 kursi (6 meja: 3 kolom × 2 baris, x=180/540/900, y=890/1122).
    seats: [
      { x: 76, y: 890, flip: false },
      { x: 284, y: 890, flip: true },
      { x: 436, y: 890, flip: false },
      { x: 644, y: 890, flip: true },
      { x: 796, y: 890, flip: false },
      { x: 1004, y: 890, flip: true },
      { x: 76, y: 1122, flip: false },
      { x: 284, y: 1122, flip: true },
      { x: 436, y: 1122, flip: false },
      { x: 644, y: 1122, flip: true },
      { x: 796, y: 1122, flip: false },
      { x: 1004, y: 1122, flip: true },
    ],
    // Koordinat dalam PiP `vvip-room-truck-cafe.webp` (640×480)
    vvipRoom: [
      { x: 215, y: 276 },
      { x: 425, y: 276 },
    ],
    door: { x: 66, y: 1674 },
  },
  tour: { zoom: 1.92, stopMs: 1200, order: 'left-to-right' },
};

/**
 * Menghitung tata letak & proporsi meja, kursi, dan karakter duduk secara DINAMIS
 * berdasarkan `capacity` batch aktif (4–12 kursi → 2–6 meja), seluruhnya muat rapi di `0..1080`:
 * - 4 kursi (2 meja)   : 2 kolom × 1 baris besar (`guestWidth: 152`, `table: 244×154`)
 * - 5–6 kursi (3 meja) : 2 atas + 1 tengah bawah (`guestWidth: 144`, `table: 232×146`)
 * - 7–8 kursi (4 meja) : 2 kolom × 2 baris (`guestWidth: 138`, `table: 224×142`)
 * - 9–10 kursi (5 meja): 3 atas + 2 tengah bawah (`guestWidth: 122`, `table: 198×126`)
 * - 11–12 kursi (6 meja): 3 kolom × 2 baris (`guestWidth: 122`, `table: 198×126`)
 */
export function buildDynamicDiningLayout(capacity = 8) {
  const safeCap = Math.max(2, Math.min(12, Math.round(Number(capacity) || 8)));
  const tableCount = Math.ceil(safeCap / 2);

  let tableSpecs;
  let metrics;
  let waiterHome;

  if (tableCount <= 2) {
    tableSpecs = [
      { x: 290, y: 1020, umbrella: true },
      { x: 790, y: 1020, umbrella: true },
    ].slice(0, tableCount);
    metrics = {
      seatOffsetX: 132,
      guestWidth: 152,
      tableW: 244,
      tableH: 154,
      chairW: 100,
      chairH: 122,
      umbrellaW: 264,
      umbrellaH: 236,
      dishSize: 52,
      plateW: 64,
      plateH: 28,
      dishLeft: 34,
      dishRight: 144,
      tourZoom: 1.68,
      tourRingW: 424,
      tourRingH: 236,
      tourCardOffsetY: 60,
    };
    waiterHome = { x: 540, y: 980 };
  } else if (tableCount === 3) {
    tableSpecs = [
      { x: 285, y: 895, umbrella: true },
      { x: 795, y: 895, umbrella: true },
      { x: 540, y: 1126, umbrella: false },
    ];
    metrics = {
      seatOffsetX: 126,
      guestWidth: 144,
      tableW: 232,
      tableH: 146,
      chairW: 94,
      chairH: 114,
      umbrellaW: 248,
      umbrellaH: 222,
      dishSize: 48,
      plateW: 60,
      plateH: 26,
      dishLeft: 32,
      dishRight: 138,
      tourZoom: 1.74,
      tourRingW: 404,
      tourRingH: 224,
      tourCardOffsetY: 56,
    };
    waiterHome = { x: 540, y: 900 };
  } else if (tableCount === 4) {
    tableSpecs = [
      { x: 280, y: 892, umbrella: true },
      { x: 800, y: 892, umbrella: true },
      { x: 280, y: 1118, umbrella: false },
      { x: 800, y: 1118, umbrella: false },
    ];
    metrics = {
      seatOffsetX: 122,
      guestWidth: 138,
      tableW: 224,
      tableH: 142,
      chairW: 90,
      chairH: 110,
      umbrellaW: 236,
      umbrellaH: 212,
      dishSize: 46,
      plateW: 58,
      plateH: 25,
      dishLeft: 30,
      dishRight: 134,
      tourZoom: 1.78,
      tourRingW: 392,
      tourRingH: 216,
      tourCardOffsetY: 54,
    };
    waiterHome = { x: 540, y: 970 };
  } else if (tableCount === 5) {
    tableSpecs = [
      { x: 180, y: 890, umbrella: true },
      { x: 540, y: 890, umbrella: true },
      { x: 900, y: 890, umbrella: true },
      { x: 330, y: 1122, umbrella: false },
      { x: 750, y: 1122, umbrella: false },
    ];
    metrics = {
      seatOffsetX: 104,
      guestWidth: 122,
      tableW: 198,
      tableH: 126,
      chairW: 82,
      chairH: 100,
      umbrellaW: 214,
      umbrellaH: 194,
      dishSize: 42,
      plateW: 52,
      plateH: 22,
      dishLeft: 26,
      dishRight: 118,
      tourZoom: 1.92,
      tourRingW: 344,
      tourRingH: 194,
      tourCardOffsetY: 48,
    };
    waiterHome = { x: 540, y: 1020 };
  } else {
    // 6 meja (11–12 kursi): 3 kolom × 2 baris berukuran besar & terbaca jelas di layar HP.
    tableSpecs = [
      { x: 180, y: 890, umbrella: true },
      { x: 540, y: 890, umbrella: true },
      { x: 900, y: 890, umbrella: true },
      { x: 180, y: 1122, umbrella: false },
      { x: 540, y: 1122, umbrella: false },
      { x: 900, y: 1122, umbrella: false },
    ];
    metrics = {
      seatOffsetX: 104,
      guestWidth: 122,
      tableW: 198,
      tableH: 126,
      chairW: 82,
      chairH: 100,
      umbrellaW: 214,
      umbrellaH: 194,
      dishSize: 42,
      plateW: 52,
      plateH: 22,
      dishLeft: 26,
      dishRight: 118,
      tourZoom: 1.92,
      tourRingW: 344,
      tourRingH: 194,
      tourCardOffsetY: 48,
    };
    waiterHome = { x: 360, y: 970 };
  }

  const tables = [];
  const seatAnchors = [];

  for (let t = 0; t < tableSpecs.length; t += 1) {
    const spec = tableSpecs[t];
    const leftIdx = t * 2;
    const rightIdx = t * 2 + 1;
    const seatIndices = [];

    if (leftIdx < safeCap) {
      seatIndices.push(leftIdx);
      seatAnchors[leftIdx] = {
        x: spec.x - metrics.seatOffsetX,
        y: spec.y,
        flip: false,
      };
    }
    if (rightIdx < safeCap) {
      seatIndices.push(rightIdx);
      seatAnchors[rightIdx] = {
        x: spec.x + metrics.seatOffsetX,
        y: spec.y,
        flip: true,
      };
    }

    tables.push({
      id: `t${t}`,
      x: spec.x,
      y: spec.y,
      variant: t % 2 === 0 ? 'a' : 'b',
      umbrella: spec.umbrella,
      seatIndices,
    });
  }

  return { tables, seatAnchors, metrics, waiterHome };
}

/**
 * Menghitung transform kamera GPU (`translate3d` + `scale`) agar titik fokus dunia `(focusX, focusY)`
 * berada pada target viewport `(viewportX, viewportY)` tanpa pernah memperlihatkan tepi kosong dunia.
 * Mengembalikan pula posisi akhir titik fokus di layar viewport (`focusVx`, `focusVy`) untuk vignette sorotan.
 */
export function computeClampedCameraTransform(
  world,
  focusX,
  focusY,
  scale = 1,
  viewportX = null,
  viewportY = null,
) {
  const worldW = world?.size?.width || 1620;
  const worldH = world?.size?.height || 1920;
  const vpW = world?.viewport?.width || STAGE_WIDTH;
  const vpH = world?.viewport?.height || STAGE_HEIGHT;
  const safeScale = Math.max(1, Number(scale) || 1);

  const targetVx = viewportX ?? Math.round(vpW * 0.5);
  const targetVy = viewportY ?? Math.round(vpH * 0.44);

  const rawTx = targetVx - focusX * safeScale;
  const rawTy = targetVy - focusY * safeScale;

  const minTx = Math.min(0, vpW - worldW * safeScale);
  const minTy = Math.min(0, vpH - worldH * safeScale);

  const tx = Math.round(Math.max(minTx, Math.min(0, rawTx)));
  const ty = Math.round(Math.max(minTy, Math.min(0, rawTy)));

  return {
    tx,
    ty,
    scale: safeScale,
    focusVx: Math.round(focusX * safeScale + tx),
    focusVy: Math.round(focusY * safeScale + ty),
  };
}

/**
 * Mengambil konfigurasi world dari `themeConfig.world`.
 * Selama revisi anchor Truck Cafe (waitingArea & counter v2 + 6 meja besar) menunggu sinkron
 * kontrak ke `shared/products/dinapos.js`, gunakan fallback terbaru secara otomatis.
 */
export function resolveThemeWorld(themeConfig) {
  const cfg = themeConfig?.world;
  if (cfg && cfg.size && cfg.anchors && cfg.restView) {
    const isOldTruckLayout = (cfg.anchors.queueStart?.x || 0) < 760;
    const hasOffscreenSeats = (cfg.anchors.seats || []).some((s) => (s?.x || 0) > 1050);
    const isWeakZoom = (cfg.tour?.zoom || 1) < 1.6;
    if (!isOldTruckLayout && !hasOffscreenSeats && !isWeakZoom) return cfg;
    return {
      ...cfg,
      anchors: {
        ...cfg.anchors,
        ...(isOldTruckLayout
          ? {
              counter: TRUCK_CAFE_WORLD_FALLBACK.anchors.counter,
              queueStart: TRUCK_CAFE_WORLD_FALLBACK.anchors.queueStart,
              queueDirection: TRUCK_CAFE_WORLD_FALLBACK.anchors.queueDirection,
              waitingArea: TRUCK_CAFE_WORLD_FALLBACK.anchors.waitingArea,
              door: TRUCK_CAFE_WORLD_FALLBACK.anchors.door,
            }
          : {}),
        ...(hasOffscreenSeats ? { seats: TRUCK_CAFE_WORLD_FALLBACK.anchors.seats } : {}),
      },
      tour: isWeakZoom ? { ...cfg.tour, ...TRUCK_CAFE_WORLD_FALLBACK.tour } : cfg.tour,
    };
  }
  return TRUCK_CAFE_WORLD_FALLBACK;
}
