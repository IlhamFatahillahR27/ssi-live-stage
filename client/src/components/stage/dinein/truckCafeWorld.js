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
export const TRUCK_CAFE_WORLD_FALLBACK = {
  size: { width: 1620, height: 1920 },
  viewport: { width: STAGE_WIDTH, height: STAGE_HEIGHT },
  restView: { x: 0, y: 540, scale: 1 },
  anchors: {
    counter: { x: 910, y: 1410 },
    queueStart: { x: 790, y: 1676 },
    queueDirection: { dx: -119, dy: 0 },
    waitingArea: [
      { x: 196, y: 1372 },
      { x: 294, y: 1372 },
      { x: 392, y: 1372 },
      { x: 490, y: 1372 },
    ],
    // 6 meja (3 kolom × 2 baris = 12 kursi) tampil langsung di tampilan awal (0..1080).
    seats: [
      // Meja 0 (baris belakang kiri, x=190, y=890)
      { x: 110, y: 890, flip: false },
      { x: 270, y: 890, flip: true },
      // Meja 1 (baris belakang tengah, x=540, y=890)
      { x: 460, y: 890, flip: false },
      { x: 620, y: 890, flip: true },
      // Meja 2 (baris belakang kanan, x=890, y=890)
      { x: 810, y: 890, flip: false },
      { x: 970, y: 890, flip: true },
      // Meja 3 (baris depan kiri, x=190, y=1085)
      { x: 110, y: 1085, flip: false },
      { x: 270, y: 1085, flip: true },
      // Meja 4 (baris depan tengah, x=540, y=1085)
      { x: 460, y: 1085, flip: false },
      { x: 620, y: 1085, flip: true },
      // Meja 5 (baris depan kanan, x=890, y=1085)
      { x: 810, y: 1085, flip: false },
      { x: 970, y: 1085, flip: true },
    ],
    // Koordinat dalam PiP `vvip-room-truck-cafe.webp` (640×480)
    vvipRoom: [
      { x: 215, y: 276 },
      { x: 425, y: 276 },
    ],
    door: { x: 66, y: 1674 },
  },
  tour: { zoom: 1.88, stopMs: 1200, order: 'left-to-right' },
};

/**
 * Menghitung daftar meja makan dari titik tengah tiap pasang kursi (`world.anchors.seats`)
 * sehingga jika koordinat kursi berubah di `shared/products/dinapos.js`, posisi meja ikut bergeser otomatis.
 */
export function buildTablesFromWorld(world, maxTableSeats = 12) {
  const seats = world?.anchors?.seats || TRUCK_CAFE_WORLD_FALLBACK.anchors.seats;
  const maxSeats = Math.min(seats.length, Math.max(2, maxTableSeats));
  const tables = [];

  for (let i = 0; i < maxSeats; i += 2) {
    const left = seats[i];
    const right = seats[i + 1];
    if (!left) continue;
    const tableIdx = Math.floor(i / 2);
    const x = right ? Math.round((left.x + right.x) / 2) : left.x + 80;
    const y = right ? Math.round((left.y + right.y) / 2) : left.y;
    const isBackRow = y < 990;

    tables.push({
      id: `t${tableIdx}`,
      x,
      y,
      variant: tableIdx % 2 === 0 ? 'a' : 'b',
      umbrella: isBackRow,
      seatIndices: right && i + 1 < maxSeats ? [i, i + 1] : [i],
    });
  }

  return tables;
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
 * Selama revisi layout Truck Cafe v3 (6 meja tampil langsung + zoom tur dekat) menunggu sinkron
 * kontrak ke `shared/products/dinapos.js`, gunakan fallback anchor & zoom terbaru secara otomatis.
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
