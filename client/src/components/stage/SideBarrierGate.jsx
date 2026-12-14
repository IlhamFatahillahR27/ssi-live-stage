import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Palang parkir tampak samping asli (3/4 side-view) untuk Gate Reguler dan Gate VVIP.
 * Menggunakan GSAP pada `<g id="barrier-arm">` agar gerak naik/turun palang terasa mekanis
 * (ayun naik responsif dengan overshoot ringan, turun mantap dengan redaman mekanis).
 */
export default function SideBarrierGate({
  variant = 'regular',
  isOpen = false,
  isFever = false,
  className = '',
  style = {},
}) {
  const armRef = useRef(null);
  const shadowRef = useRef(null);
  const initializedRef = useRef(false);

  const isVvip = variant === 'vvip';
  const bodyFill = isVvip ? '#18181B' : '#FAF50A';
  const bodyStroke = isVvip ? '#F59E0B' : '#1E242B';
  const armFill = isVvip ? '#F59E0B' : '#FAF50A';
  const tipFill = isVvip ? '#10B981' : '#EF4444';
  const ledColor = isOpen ? '#10B981' : isVvip ? '#F59E0B' : '#EF4444';

  useEffect(() => {
    const armEl = armRef.current;
    const shadowEl = shadowRef.current;
    if (!armEl) return undefined;

    const targetRotation = isOpen ? 82 : 0;
    const targetShadowOpacity = isOpen ? 0 : 0.45;

    // Posisikan langsung pada render awal tanpa melompat.
    if (!initializedRef.current) {
      initializedRef.current = true;
      gsap.set(armEl, {
        svgOrigin: '112 232',
        rotation: targetRotation,
      });
      if (shadowEl) {
        gsap.set(shadowEl, { opacity: targetShadowOpacity });
      }
      return undefined;
    }

    const speedFactor = isFever ? 0.52 : 1;

    const tween = gsap.to(armEl, {
      svgOrigin: '112 232',
      rotation: targetRotation,
      duration: (isOpen ? 0.42 : 0.56) * speedFactor,
      ease: isOpen ? 'back.out(1.35)' : 'bounce.out',
      overwrite: 'auto',
    });

    const shadowTween = shadowEl
      ? gsap.to(shadowEl, {
          opacity: targetShadowOpacity,
          duration: (isOpen ? 0.25 : 0.4) * speedFactor,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      : null;

    return () => {
      tween.kill();
      shadowTween?.kill();
    };
  }, [isOpen, isFever]);

  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      style={style}
      data-barrier-variant={variant}
      data-barrier-open={isOpen ? 'true' : 'false'}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 240 420"
        fill="none"
        className="h-full w-full overflow-visible drop-shadow-[0_12px_20px_rgba(0,0,0,0.55)]"
      >
        {/* Bayangan lengan palang di aspal saat tertutup */}
        <polygon
          ref={shadowRef}
          points="116,386 18,404 18,392 116,374"
          fill="#05080C"
          opacity={isOpen ? 0 : 0.45}
        />

        {/* Bayangan dasar mesin barrier */}
        <ellipse cx="146" cy="396" rx="76" ry="15" fill="#090D12" opacity="0.6" />

        {/* Dudukan beton */}
        <path
          d="M78 378 L210 378 L222 396 L66 396 Z"
          fill="#334155"
          stroke="#1E242B"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Sisi kedalaman bodi mesin (3/4 perspective) */}
        <path
          d="M168 186 L204 198 L204 380 L168 380 Z"
          fill="#1E242B"
          stroke={bodyStroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* Wajah utama bodi mesin barrier */}
        <rect
          x="86"
          y="182"
          width="84"
          height="198"
          rx="10"
          fill={bodyFill}
          stroke={bodyStroke}
          strokeWidth="4"
        />

        {/* Penutup atas + Lampu indikator LED */}
        <path
          d="M84 192 C84 174 96 168 128 168 C160 168 172 174 172 192 Z"
          fill="#1E242B"
          stroke={bodyStroke}
          strokeWidth="3.5"
        />
        <circle
          cx="128"
          cy="162"
          r="12"
          fill={ledColor}
          stroke="#1E242B"
          strokeWidth="3"
        />
        {isOpen && (
          <circle cx="128" cy="162" r="22" fill="#10B981" opacity="0.32" />
        )}

        {/* Panel servis & logo strip */}
        <rect x="100" y="290" width="56" height="62" rx="6" fill="#1E242B" />
        {isVvip ? (
          <path
            d="M114 314 L120 326 L128 317 L136 326 L142 314 L139 334 L117 334 Z"
            fill="#FAF50A"
          />
        ) : (
          <>
            <rect x="108" y="302" width="40" height="10" rx="3" fill="#FAF50A" />
            <rect x="108" y="320" width="28" height="6" rx="2.5" fill="#64748B" />
            <rect x="108" y="332" width="34" height="6" rx="2.5" fill="#64748B" />
          </>
        )}

        {/* Lengan Palang Parkir Tampak Samping (berputar naik di poros 112, 232) */}
        <g
          ref={armRef}
          id="barrier-arm"
          data-lane={variant}
        >
          {/* Lengan perspektif meruncing ke arah depan-kiri */}
          <polygon
            points="114,220 114,244 2,282 2,248"
            fill={armFill}
            stroke="#1E242B"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          {/* Garis strip diagonal hitam */}
          <polygon points="90,228 70,234 62,262 82,256" fill="#1E242B" />
          <polygon points="52,240 32,246 24,274 44,268" fill="#1E242B" />
          {/* Ujung reflektif */}
          <polygon
            points="16,247 2,248 2,282 16,277"
            fill={tipFill}
            stroke="#1E242B"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Poros clamp mekanis */}
          <circle
            cx="112"
            cy="232"
            r="23"
            fill="#334155"
            stroke="#1E242B"
            strokeWidth="4"
          />
          <circle
            cx="112"
            cy="232"
            r="9"
            fill={armFill}
            stroke="#1E242B"
            strokeWidth="2.5"
          />
        </g>
      </svg>
    </div>
  );
}
