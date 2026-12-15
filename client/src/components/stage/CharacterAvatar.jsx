import { memo, useEffect, useState } from 'react';
import CartoonHead from './CartoonHead.jsx';
import { getAvatarColor, getInitials } from './vehicleConfig.js';

// Cache terbatas untuk URL avatar yang gagal (404/timeout) agar tidak memicu request ulang setiap mount/render.
const FAILED_AVATAR_CACHE = new Map();
const MAX_FAILED_AVATAR_CACHE = 300;
const FAILED_AVATAR_TTL_MS = 120_000;

function hasFailedRecently(url) {
  if (!url) return false;
  const failedAt = FAILED_AVATAR_CACHE.get(url);
  if (!failedAt) return false;
  if (Date.now() - failedAt > FAILED_AVATAR_TTL_MS) {
    FAILED_AVATAR_CACHE.delete(url);
    return false;
  }
  return true;
}

function markAvatarFailed(url) {
  if (!url) return;
  if (FAILED_AVATAR_CACHE.size >= MAX_FAILED_AVATAR_CACHE) {
    const oldestKey = FAILED_AVATAR_CACHE.keys().next().value;
    if (oldestKey) FAILED_AVATAR_CACHE.delete(oldestKey);
  }
  FAILED_AVATAR_CACHE.set(url, Date.now());
}

/**
 * Avatar bulat penonton dengan fallback otomatis ke inisial berwarna
 * jika avatarUrl kosong (mis. NPC) atau gagal dimuat.
 */
function CharacterAvatar({
  username = '',
  avatarUrl = '',
  size = 44,
  isVvip = false,
  isNpc = false,
  showLabel = true,
  labelPosition = 'top',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(() => hasFailedRecently(avatarUrl));

  useEffect(() => {
    setImgFailed(hasFailedRecently(avatarUrl));
  }, [avatarUrl]);

  const showImage = Boolean(avatarUrl) && !imgFailed;
  const useCartoonNpcHead = isNpc && !showImage;
  const initials = getInitials(username);
  const bgColor = getAvatarColor(username);
  const fontSize = Math.max(12, Math.round(size * 0.4));

  const ringClass = isVvip
    ? 'ring-[3px] ring-[#FAF50A] shadow-[0_0_12px_rgba(250,245,10,0.65)]'
    : isNpc
      ? 'ring-[2.5px] ring-sky-300/95 shadow-[0_2px_10px_rgba(56,189,248,0.45)]'
      : 'ring-[2.5px] ring-white/95 shadow-[0_2px_8px_rgba(0,0,0,0.65)]';

  const labelEl = showLabel && username && (
    <div
      className={`pointer-events-none flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-extrabold leading-tight tracking-wide shadow-md ${
        isVvip
          ? 'border border-[#FAF50A]/90 bg-[#18181B]/95 text-[#FAF50A]'
          : isNpc
            ? 'border border-sky-400/75 bg-[#101C29]/94 text-sky-100'
            : 'border border-white/20 bg-[#1E242B]/92 text-white'
      }`}
      style={{ maxWidth: 168 }}
    >
      <span className="truncate">{username}</span>
      {isNpc && (
        <span className="shrink-0 rounded bg-sky-500/30 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-sky-200">
          BOT
        </span>
      )}
    </div>
  );

  const botBadgeSize = Math.max(16, Math.round(size * 0.34));

  return (
    <div className={`inline-flex flex-col items-center ${className}`}>
      {labelPosition === 'top' && labelEl && <div className="mb-1">{labelEl}</div>}

      <div className="relative inline-flex shrink-0">
        {useCartoonNpcHead ? (
          /* NPC / BOT memakai ilustrasi kepala animasi 2D (bukan lingkaran avatar inisial) */
          <div
            className="relative flex shrink-0 items-center justify-center"
            style={{ width: size, height: size }}
            data-npc-cartoon-head="true"
          >
            <CartoonHead
              seed={username}
              size={Math.round(size * 1.18)}
              facing="right"
              className="drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
            />
          </div>
        ) : (
          <div
            className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full ${ringClass}`}
            style={{
              width: size,
              height: size,
              backgroundColor: showImage ? '#1E242B' : bgColor,
            }}
          >
            {showImage ? (
              <img
                src={avatarUrl}
                alt={username}
                className="h-full w-full object-cover"
                decoding="async"
                draggable={false}
                onError={() => {
                  markAvatarFailed(avatarUrl);
                  setImgFailed(true);
                }}
              />
            ) : (
              <span
                className="font-black tracking-tight text-[#1E242B] drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]"
                style={{ fontSize, lineHeight: 1 }}
              >
                {initials}
              </span>
            )}
          </div>
        )}

        {/* Lencana ikon bot pada sudut kanan-bawah avatar NPC */}
        {isNpc && size >= 28 && (
          <span
            data-npc-avatar-badge="true"
            className="pointer-events-none absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border-2 border-[#0F172A] bg-sky-400 text-[#0F172A] shadow-md"
            style={{ width: botBadgeSize, height: botBadgeSize }}
            title="NPC / Bot"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-[68%] w-[68%]"
              fill="currentColor"
              aria-hidden="true"
            >
              <rect x="9" y="1.5" width="2" height="3" rx="1" />
              <rect x="3.5" y="5" width="13" height="10.5" rx="3" />
              <circle cx="7.5" cy="10" r="1.4" fill="#E0F2FE" />
              <circle cx="12.5" cy="10" r="1.4" fill="#E0F2FE" />
              <rect x="7" y="13" width="6" height="1.3" rx="0.65" fill="#E0F2FE" />
            </svg>
          </span>
        )}
      </div>

      {labelPosition === 'bottom' && labelEl && <div className="mt-1">{labelEl}</div>}
    </div>
  );
}

export default memo(CharacterAvatar);
