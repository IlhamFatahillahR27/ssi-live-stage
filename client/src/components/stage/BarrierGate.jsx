/**
 * Palang parkir interaktif PARIS (Reguler & VVIP).
 * Menggunakan elemen `<g id="barrier-arm">` agar siap dianimasikan via CSS/GSAP/Framer Motion.
 */
export default function BarrierGate({
  variant = 'regular',
  isOpen = false,
  className = '',
  style = {},
}) {
  const isVvip = variant === 'vvip';
  const armTransform = isOpen ? 'rotate(-76deg)' : 'rotate(0deg)';
  const ledColor = isOpen ? '#10B981' : isVvip ? '#F59E0B' : '#EF4444';

  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      style={style}
      data-barrier-variant={variant}
      data-barrier-open={isOpen ? 'true' : 'false'}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 220 140"
        fill="none"
        className="h-full w-full overflow-visible drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]"
      >
        {isVvip ? (
          <>
            <defs>
              <linearGradient id="vvipGoldBarInline" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F59E0B" />
                <stop offset="50%" stopColor="#FAF50A" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <rect x="8" y="122" width="66" height="12" rx="4" fill="#18181B" stroke="#F59E0B" strokeWidth="2.2" />
            <rect x="16" y="42" width="50" height="82" rx="8" fill="#18181B" stroke="url(#vvipGoldBarInline)" strokeWidth="3" />
            <path d="M30 92 L35 100 L41 94 L47 100 L52 92 L50 106 L32 106 Z" fill="url(#vvipGoldBarInline)" />
            <circle cx="41" cy="34" r="6.5" fill={ledColor} stroke="#FAF50A" strokeWidth="2" />
            <g
              id="barrier-arm"
              data-lane="vvip"
              style={{
                transformOrigin: '46px 62px',
                transform: armTransform,
                transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="44" y="54" width="166" height="16" rx="6" fill="url(#vvipGoldBarInline)" stroke="#18181B" strokeWidth="2.8" />
              <polygon points="70,55 86,55 78,69 62,69" fill="#18181B" />
              <polygon points="104,55 120,55 112,69 96,69" fill="#18181B" />
              <polygon points="138,55 154,55 146,69 130,69" fill="#18181B" />
              <polygon points="172,55 188,55 180,69 164,69" fill="#18181B" />
              <rect x="196" y="55" width="13" height="14" rx="4" fill="#10B981" stroke="#18181B" strokeWidth="2" />
              <circle cx="46" cy="62" r="11" fill="#18181B" stroke="#FAF50A" strokeWidth="2.8" />
              <circle cx="46" cy="62" r="4.5" fill="#FAF50A" />
            </g>
          </>
        ) : (
          <>
            <rect x="8" y="122" width="66" height="12" rx="4" fill="#334155" stroke="#1E242B" strokeWidth="2.5" />
            <rect x="16" y="42" width="50" height="82" rx="8" fill="#FAF50A" stroke="#1E242B" strokeWidth="3" />
            <path d="M14 48 C14 38 22 34 41 34 C60 34 68 38 68 48 Z" fill="#1E242B" />
            <circle cx="41" cy="34" r="6" fill={ledColor} stroke="#1E242B" strokeWidth="2" />
            <rect x="24" y="84" width="34" height="28" rx="4" fill="#1E242B" />
            <rect x="29" y="90" width="24" height="5" rx="2" fill="#FAF50A" />
            <rect x="29" y="99" width="16" height="4" rx="2" fill="#64748B" />
            <g
              id="barrier-arm"
              data-lane="regular"
              style={{
                transformOrigin: '46px 62px',
                transform: armTransform,
                transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <rect x="44" y="54" width="166" height="16" rx="6" fill="#FAF50A" stroke="#1E242B" strokeWidth="2.8" />
              <polygon points="70,55 86,55 78,69 62,69" fill="#1E242B" />
              <polygon points="104,55 120,55 112,69 96,69" fill="#1E242B" />
              <polygon points="138,55 154,55 146,69 130,69" fill="#1E242B" />
              <polygon points="172,55 188,55 180,69 164,69" fill="#1E242B" />
              <rect x="196" y="55" width="13" height="14" rx="4" fill="#EF4444" stroke="#1E242B" strokeWidth="2" />
              <circle cx="46" cy="62" r="11" fill="#334155" stroke="#1E242B" strokeWidth="2.8" />
              <circle cx="46" cy="62" r="4.5" fill="#FAF50A" />
            </g>
          </>
        )}
      </svg>
    </div>
  );
}
