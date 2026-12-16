import { PRODUCT_IDS, VEHICLES } from '@shared/events.js';
import { getProduct } from '@shared/products.js';

// Koordinat slot avatar mengikuti viewBox="0 0 220 140" pada SVG kendaraan PARIS.
export const VEHICLE_VIEWBOX = { width: 220, height: 140 };

export const VEHICLE_SPECS = {
  [VEHICLES.MOTOR]: {
    width: 164,
    height: 104,
    avatar: { cx: 104, cy: 36, r: 24 },
  },
  [VEHICLES.MOBIL]: {
    width: 186,
    height: 118,
    avatar: { cx: 124, cy: 52, r: 24 },
  },
  [VEHICLES.BUS]: {
    width: 208,
    height: 132,
    avatar: { cx: 166, cy: 54, r: 24 },
  },
  [VEHICLES.VVIP]: {
    width: 224,
    height: 142,
    avatar: { cx: 128, cy: 50, r: 24 },
  },
};

export const AVATAR_FALLBACK_COLORS = [
  '#FF6B6B',
  '#4D96FF',
  '#9B5DE5',
  '#F59E0B',
  '#F15BB5',
  '#00BBF9',
  '#10B981',
  '#6BCB77',
];

export function getVehicleSpec(vehicle) {
  return VEHICLE_SPECS[vehicle] || VEHICLE_SPECS[VEHICLES.MOBIL];
}

export function getVehicleSpriteUrl(vehicle, color, product = getProduct(PRODUCT_IDS.PARIS)) {
  const vehiclesMap = product?.vehicles || getProduct(PRODUCT_IDS.PARIS).vehicles;
  const safeVehicle = vehiclesMap[vehicle] ? vehicle : VEHICLES.MOBIL;
  const allowedColors = vehiclesMap[safeVehicle].colors;
  const safeColor = allowedColors.includes(color) ? color : allowedColors[0];
  return `/assets/vehicles/paris-${safeVehicle}-${safeColor}.svg`;
}

export function getInitials(username) {
  const clean = String(username || '').trim();
  if (!clean) return '?';

  const parts = clean.split(/[\s_.-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function getAvatarColor(seed) {
  const text = String(seed || 'user');
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return AVATAR_FALLBACK_COLORS[hash % AVATAR_FALLBACK_COLORS.length];
}
