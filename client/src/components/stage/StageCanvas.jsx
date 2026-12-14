import { useEffect, useState } from 'react';

export const STAGE_WIDTH = 1080;
export const STAGE_HEIGHT = 1920;

function computeScale() {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
}

/**
 * Kanvas logis 1080×1920 (9:16) yang otomatis diskalakan agar pas di ukuran window mana pun
 * tanpa menggeser koordinat elemen stage.
 */
export default function StageCanvas({ children }) {
  const [scale, setScale] = useState(computeScale);

  useEffect(() => {
    function handleResize() {
      setScale(computeScale());
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[#0B0F14] select-none">
      <div
        className="relative shrink-0 overflow-hidden shadow-2xl"
        style={{
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </div>
    </div>
  );
}
