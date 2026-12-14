// Menyamakan format event TikTok asli dan simulasi menjadi satu bentuk:
//   { type, userId, username, avatarUrl, value }
// `type`: comment | gift | follow | share | like
// `value`: comment = teks, gift = total coin, like = jumlah like, follow/share = null.
// Username di sini masih mentah. Penyaringan dilakukan engine lewat usernameFilter.

import { SIMULATE_KINDS } from '../shared/events.js';

const toCount = (number) => {
  const value = Math.floor(Number(number));
  return Number.isFinite(value) && value > 0 ? value : null;
};

/**
 * Event dari tiktok-live-connector 2.5.0 (nama field: docs/handoff/engine.md).
 * @param {'chat'|'gift'|'follow'|'share'|'like'} eventName
 * @returns {object|null} null jika event tidak dipakai (mis. gift combo yang belum selesai)
 */
export function normalizeTikTok(eventName, data) {
  const user = data?.user;
  if (!user?.id) return null;

  const base = {
    userId: String(user.id),
    username: user.displayId || user.nickname || '',
    avatarUrl: user.avatarThumb?.urlList?.[0] ?? '',
  };

  switch (eventName) {
    case 'chat':
      return typeof data.content === 'string' ? { ...base, type: SIMULATE_KINDS.COMMENT, value: data.content } : null;
    case 'gift': {
      // Gift combo (type 1) dihitung sekali, saat combo selesai.
      if (data.gift?.type === 1 && data.repeatEnd !== 1) return null;
      const coins = toCount(data.gift?.diamondCount) * (toCount(data.repeatCount) ?? 1);
      return coins ? { ...base, type: SIMULATE_KINDS.GIFT, value: coins } : null;
    }
    case 'like': {
      const count = toCount(data.count);
      return count ? { ...base, type: SIMULATE_KINDS.LIKE, value: count } : null;
    }
    case 'follow':
    case 'share':
      return { ...base, type: eventName, value: null };
    default:
      return null;
  }
}

/**
 * Event dari panel kontrol (`control:simulate`). `user` adalah penonton tiruan yang dipilih engine.
 * @returns {object|null} null jika `kind` atau `value` tidak valid
 */
export function normalizeSimulated(payload, user) {
  const kind = payload?.kind;
  const raw = payload?.value;
  const base = { userId: user.userId, username: user.username, avatarUrl: user.avatarUrl ?? '' };

  switch (kind) {
    case SIMULATE_KINDS.COMMENT:
      return typeof raw === 'string' || typeof raw === 'number' ? { ...base, type: kind, value: String(raw) } : null;
    case SIMULATE_KINDS.GIFT: {
      const coins = toCount(raw?.coins);
      return coins ? { ...base, type: kind, value: coins } : null;
    }
    case SIMULATE_KINDS.LIKE: {
      const count = toCount(raw);
      return count ? { ...base, type: kind, value: count } : null;
    }
    case SIMULATE_KINDS.FOLLOW:
    case SIMULATE_KINDS.SHARE:
      return { ...base, type: kind, value: null };
    default:
      return null;
  }
}
