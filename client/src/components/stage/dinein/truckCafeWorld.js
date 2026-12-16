import { STAGE_HEIGHT, STAGE_WIDTH } from '../StageCanvas.jsx';

/**
 * Usulan koordinat `world` dan `anchors` untuk tema Truck Cafe (kontrak.md bagian 3.4 & aset.md bagian 9).
 * Dipakai sebagai fallback di Tahap 1B sampai Track A memasukkannya ke `shared/products/dinapos.js`.
 *
 * Latar dunia: 1620×1920 px (`truck-cafe.webp`):
 * - y 0..705    : langit sore, pepohonan, lampu hias, pagar kayu
 * - y 705..1255 : teras kayu area makan outdoor (6 meja × 2 kursi = 12 kursi)
 * - y 1255..1320: pembatas batu antara teras makan dan halaman plaza
 * - y 1320..1920: halaman plaza paving untuk area tunggu, truk kopi, dan antrean kasir
 *
 * Posisi kamera diam (`restView`): potongan 1080×1280 pada skala 1 dari (x: 0, y: 540),
 * menampilkan truk + kasir, antrean 6 pelanggan, area tunggu 4 titik, dan sebagian area makan
 * (4 meja / 8 kursi kiri-tengah; 2 meja kanan tampil saat tur kamera atau kapasitas > 8).
 */
export const TRUCK_CAFE_WORLD_FALLBACK = {
  size: { width: 1620, height: 1920 },
  viewport: { width: STAGE_WIDTH, height: STAGE_HEIGHT },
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
    door: { x: 48, y: 1572 },
  },
  tour: { zoom: 1.28, stopMs: 1000, order: 'left-to-right' },
};

/** Metadata pasangan meja untuk 12 kursi (2 kursi per meja). */
export const TRUCK_CAFE_TABLES = [
  { id: 't0', x: 270, y: 925, variant: 'a', umbrella: true, seatIndices: [0, 1] },
  { id: 't1', x: 775, y: 925, variant: 'b', umbrella: true, seatIndices: [2, 3] },
  { id: 't2', x: 270, y: 1135, variant: 'b', umbrella: false, seatIndices: [4, 5] },
  { id: 't3', x: 775, y: 1135, variant: 'a', umbrella: false, seatIndices: [6, 7] },
  { id: 't4', x: 1300, y: 925, variant: 'a', umbrella: true, seatIndices: [8, 9] },
  { id: 't5', x: 1300, y: 1135, variant: 'b', umbrella: false, seatIndices: [10, 11] },
];

/**
 * Mengambil konfigurasi world dari `themeConfig.world` bila sudah diisi kontrak,
 * atau memakai fallback Truck Cafe Track B.
 */
export function resolveThemeWorld(themeConfig) {
  const cfg = themeConfig?.world;
  if (cfg && cfg.size && cfg.anchors && cfg.restView) {
    return cfg;
  }
  return TRUCK_CAFE_WORLD_FALLBACK;
}
