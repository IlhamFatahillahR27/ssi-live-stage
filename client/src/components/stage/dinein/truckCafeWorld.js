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
    seats: [
      // Meja 0 (belakang kiri, x=270, y=925) — terlihat di restView
      { x: 184, y: 925, flip: false },
      { x: 356, y: 925, flip: true },
      // Meja 1 (belakang tengah, x=775, y=925) — terlihat di restView
      { x: 689, y: 925, flip: false },
      { x: 861, y: 925, flip: true },
      // Meja 2 (depan kiri, x=270, y=1135) — terlihat di restView
      { x: 184, y: 1135, flip: false },
      { x: 356, y: 1135, flip: true },
      // Meja 3 (depan tengah, x=775, y=1135) — terlihat di restView
      { x: 689, y: 1135, flip: false },
      { x: 861, y: 1135, flip: true },
      // Meja 4 (belakang kanan, x=1300, y=925) — terlihat saat tur kamera
      { x: 1214, y: 925, flip: false },
      { x: 1386, y: 925, flip: true },
      // Meja 5 (depan kanan, x=1300, y=1135) — terlihat saat tur kamera
      { x: 1214, y: 1135, flip: false },
      { x: 1386, y: 1135, flip: true },
    ],
    // Koordinat dalam PiP `vvip-room-truck-cafe.webp` (640×480)
    vvipRoom: [
      { x: 215, y: 276 },
      { x: 425, y: 276 },
    ],
    door: { x: 66, y: 1674 },
  },
  tour: { zoom: 1.28, stopMs: 1000, order: 'left-to-right' },
};

/**
 * Menghitung daftar meja makan dari titik tengah tiap pasang kursi (`world.anchors.seats`)
 * sehingga jika koordinat kursi berubah di `shared/products/dinapos.js`, posisi meja ikut bergeser otomatis.
 */
export function buildTablesFromWorld(world, capacity = 12) {
  const seats = world?.anchors?.seats || TRUCK_CAFE_WORLD_FALLBACK.anchors.seats;
  const maxSeats = Math.min(seats.length, Math.max(2, capacity));
  const tables = [];

  for (let i = 0; i < maxSeats; i += 2) {
    const left = seats[i];
    const right = seats[i + 1];
    if (!left) continue;
    const tableIdx = Math.floor(i / 2);
    const x = right ? Math.round((left.x + right.x) / 2) : left.x + 86;
    const y = right ? Math.round((left.y + right.y) / 2) : left.y;
    const isBackRow = y < 1020;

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
 */
export function computeClampedCameraTransform(world, focusX, focusY, scale = 1, viewportX = null, viewportY = null) {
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

  return {
    tx: Math.round(Math.max(minTx, Math.min(0, rawTx))),
    ty: Math.round(Math.max(minTy, Math.min(0, rawTy))),
    scale: safeScale,
  };
}

/**
 * Mengambil konfigurasi world dari `themeConfig.world`.
 * Selama revisi layout Truck Cafe v2 menunggu sinkron kontrak ke `shared/products/dinapos.js`,
 * anchor antrean/truk/gerbang memakai koordinat revisi v2 (`queueStart.x >= 760`).
 */
export function resolveThemeWorld(themeConfig) {
  const cfg = themeConfig?.world;
  if (cfg && cfg.size && cfg.anchors && cfg.restView) {
    const isOldTruckLayout = (cfg.anchors.queueStart?.x || 0) < 760;
    if (!isOldTruckLayout) return cfg;
    return {
      ...cfg,
      anchors: {
        ...cfg.anchors,
        counter: TRUCK_CAFE_WORLD_FALLBACK.anchors.counter,
        queueStart: TRUCK_CAFE_WORLD_FALLBACK.anchors.queueStart,
        queueDirection: TRUCK_CAFE_WORLD_FALLBACK.anchors.queueDirection,
        waitingArea: TRUCK_CAFE_WORLD_FALLBACK.anchors.waitingArea,
        door: TRUCK_CAFE_WORLD_FALLBACK.anchors.door,
      },
    };
  }
  return TRUCK_CAFE_WORLD_FALLBACK;
}
