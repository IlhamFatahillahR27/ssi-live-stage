import { useEffect, useState } from 'react';
import { getAvatarColor, getInitials } from './vehicleConfig.js';

/**
 * Avatar bulat penonton dengan fallback otomatis ke inisial berwarna
 * jika avatarUrl kosong (mis. NPC) atau gagal dimuat.
 */
export default function CharacterAvatar({
  username = '',
  avatarUrl = '',
  size = 44,
  isVvip = false,
  isNpc = false,
  showLabel = true,
  labelPosition = 'top',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showImage = Boolean(avatarUrl) && !imgFailed;
  const initials = getInitials(username);
  const bgColor = getAvatarColor(username);
  const fontSize = Math.max(12, Math.round(size * 0.4));

  const ringClass = isVvip
    ? 'ring-[3px] ring-[#FAF50A] shadow-[0_0_12px_rgba(250,245,10,0.65)]'
    : 'ring-[2.5px] ring-white/95 shadow-[0_2px_8px_rgba(0,0,0,0.65)]';

  const labelEl = showLabel && username && (
    <div
      className={`pointer-events-none flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-extrabold leading-tight tracking-wide shadow-md ${
        isVvip
          ? 'border border-[#FAF50A]/90 bg-[#18181B]/95 text-[#FAF50A]'
          : 'border border-white/20 bg-[#1E242B]/92 text-white'
      }`}
      style={{ maxWidth: 152 }}
    >
      <span className="truncate">{username}</span>
      {isNpc && (
        <span className="shrink-0 rounded bg-slate-600/90 px-1 text-[10px] font-bold uppercase text-slate-200">
          NPC
        </span>
      )}
    </div>
  );

  return (
    <div className={`inline-flex flex-col items-center ${className}`}>
      {labelPosition === 'top' && labelEl && <div className="mb-1">{labelEl}</div>}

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
            draggable={false}
            onError={() => setImgFailed(true)}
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

      {labelPosition === 'bottom' && labelEl && <div className="mt-1">{labelEl}</div>}
    </div>
  );
}
