import { useMemo } from 'react';
import { FLOWS, PRODUCT_IDS } from '@shared/events.js';
import { DEFAULT_PRODUCT_ID, getFlow, getProduct } from '@shared/products.js';

/**
 * Resolve objek produk aktif dari `state:update`.
 * PARIS tidak mengirim `setup.product`, jadi fallback default selalu `paris`.
 */
export function resolveProduct(state) {
  const productId = state?.setup?.product || DEFAULT_PRODUCT_ID;
  return getProduct(productId);
}

/**
 * Resolve tema aktif milik produk dari `state:update`.
 */
export function resolveThemeId(state, product = resolveProduct(state)) {
  const requested = state?.setup?.theme;
  if (requested && Object.hasOwn(product.themes, requested)) {
    return requested;
  }
  return Object.keys(product.themes)[0];
}

/**
 * Resolve flow aktif dari `state:update`.
 * PARIS tidak mengirim `flow`, jadi fallback mengikuti tema (`lane`).
 */
export function resolveFlow(state, product = resolveProduct(state), themeId = resolveThemeId(state, product)) {
  return state?.flow || getFlow(product, themeId) || FLOWS.LANE;
}

/**
 * Hook Track B untuk membaca definisi produk, tema, dan flow aktif dari `state:update`.
 */
export function useProduct(state) {
  const rawProductId = state?.setup?.product;
  const rawThemeId = state?.setup?.theme;
  const rawFlow = state?.flow;

  return useMemo(() => {
    const product = getProduct(rawProductId || DEFAULT_PRODUCT_ID);
    const themeId =
      rawThemeId && Object.hasOwn(product.themes, rawThemeId)
        ? rawThemeId
        : Object.keys(product.themes)[0];
    const themeConfig = product.themes[themeId] || Object.values(product.themes)[0];
    const flow = rawFlow || getFlow(product, themeId) || FLOWS.LANE;

    return {
      productId: product.id,
      product,
      themeId,
      themeConfig,
      flow,
      isParis: product.id === PRODUCT_IDS.PARIS,
      isDinapos: product.id === PRODUCT_IDS.DINAPOS,
    };
  }, [rawProductId, rawThemeId, rawFlow]);
}
