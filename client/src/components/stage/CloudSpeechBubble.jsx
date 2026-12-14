/**
 * Gelembung percakapan bergaya awan komik (mengikuti sketsa buble.png)
 * dengan ekor runcing menunjuk ke kiri-bawah arah petugas operator / speaker mesin manless.
 */
export default function CloudSpeechBubble({
  text,
  tone = 'neutral',
  isMachine = false,
  className = '',
  style = {},
}) {
  if (!text) return null;

  const fillMap = {
    neutral: '#FFFFFF',
    yellow: '#FAF50A',
    green: '#10B981',
  };
  const textClassMap = {
    neutral: 'text-[#1E242B]',
    yellow: 'text-[#1E242B]',
    green: 'text-white',
  };

  const fillColor = fillMap[tone] || '#FFFFFF';
  const textClass = textClassMap[tone] || 'text-[#1E242B]';

  return (
    <div
      className={`animate-pip-enter pointer-events-none select-none ${className}`}
      style={{ width: 390, height: 220, ...style }}
    >
      <div className="relative h-full w-full drop-shadow-[0_14px_26px_rgba(0,0,0,0.52)]">
        {/* Bentuk awan komik buble.png dengan outline hitam tegas & ekor kiri-bawah */}
        <svg
          viewBox="0 0 420 245"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          preserveAspectRatio="none"
        >
          <path
            d="M84 166
               C46 168 22 146 28 118
               C10 92 28 54 68 52
               C84 26 124 22 150 38
               C174 14 224 14 248 40
               C278 24 322 34 334 62
               C374 62 398 92 384 124
               C398 152 374 182 336 180
               C318 198 282 198 262 184
               C238 202 196 200 176 182
               C156 192 132 190 118 178
               L74 232
               L96 170
               Z"
            fill={fillColor}
            stroke="#1E242B"
            strokeWidth="8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>

        {/* Teks percakapan tepat di dalam ruang awan */}
        <div className="absolute inset-x-12 bottom-[62px] top-[34px] flex flex-col items-center justify-center text-center">
          {isMachine && (
            <span
              className={`mb-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.16em] ${
                tone === 'green'
                  ? 'bg-[#1E242B]/25 text-white'
                  : 'bg-[#1E242B] text-[#FAF50A]'
              }`}
            >
              AUDIO MESIN
            </span>
          )}
          <p
            className={`font-black leading-snug ${textClass} ${
              isMachine
                ? 'font-mono text-[14.5px] uppercase tracking-tight'
                : 'text-[17px] tracking-tight'
            }`}
          >
            {text}
          </p>
        </div>
      </div>
    </div>
  );
}
