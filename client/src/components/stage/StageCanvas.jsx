import { useEffect, useState } from 'react';

// Ukuran kanvas Panel Game = 2/3 tinggi layar TikTok 9:16 (1080 × 1920 -> 1080 × 1280).
export const STAGE_WIDTH = 1080;
export const STAGE_HEIGHT = 1280;

function computeScale(width, height) {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.innerWidth / width, window.innerHeight / height);
}

/**
 * Kanvas logis 1080×1280 (2/3 tinggi konten TikTok 1080×1920) untuk Panel Game.
 * Otomatis menyesuaikan ukuran jendela browser secara proporsional.
 */
export default function StageCanvas({
  width = STAGE_WIDTH,
  height = STAGE_HEIGHT,
  children,
}) {
  const [scale, setScale] = useState(() => computeScale(width, height));

  useEffect(() => {
    function handleResize() {
      setScale(computeScale(width, height));
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [width, height]);

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#0B0F14] select-none">
      <div
        className="relative shrink-0 overflow-hidden shadow-2xl"
        style={{
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </div>
    </div>
  );
}
