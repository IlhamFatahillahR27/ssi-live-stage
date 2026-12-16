// Registry produk. Server memilih produk dan flow dari `setup`, client dari `state.setup.product`.

import { FLOWS, GATE_MODES, PRODUCT_IDS, THEMES } from '../events.js';
import { DINAPOS } from './dinapos.js';
import { PARIS } from './paris.js';

export { DINAPOS, PARIS };

export const PRODUCTS = { [PARIS.id]: PARIS, [DINAPOS.id]: DINAPOS };

export const DEFAULT_PRODUCT_ID = PRODUCT_IDS.PARIS;

export const DEFAULT_SETUP = {
  username: '',
  theme: THEMES.RUKO,
  gateMode: GATE_MODES.MANLESS,
};

/** Produk menurut id. Id yang tidak dikenal (atau kosong) menghasilkan produk default. */
export function getProduct(id) {
  return Object.hasOwn(PRODUCTS, id) ? PRODUCTS[id] : PRODUCTS[DEFAULT_PRODUCT_ID];
}

/** Flow layanan ditentukan tema. Tema tanpa `flow` (PARIS) memakai `lane`. */
export function getFlow(product, themeId) {
  return product.themes[themeId]?.flow ?? FLOWS.LANE;
}

/**
 * Lama satu phase dalam milidetik. Produk dengan mode gate menyimpan `serviceMs` per mode,
 * produk tanpa mode gate menyimpannya langsung per phase.
 */
export function resolveServiceMs(product, setup, phase) {
  const { serviceMs } = product.rules;
  return product.gateModes ? serviceMs[setup.gateMode][phase] : serviceMs[phase];
}
