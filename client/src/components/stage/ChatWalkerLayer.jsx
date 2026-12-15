import { AnimatePresence, motion } from 'framer-motion';
import { PARIS } from '@shared/products.js';
import CharacterAvatar from './CharacterAvatar.jsx';

const CHIBI_VARIANTS = [
  '/assets/chibi/body-01-walk.svg',
  '/assets/chibi/body-02-walk.svg',
  '/assets/chibi/body-03-walk.svg',
  '/assets/chibi/body-04-walk.svg',
];

// Koordinat viewBox 120×140: bahu chibi berada di y=68, pusat leher di x=60.
// Kepala bulat diameter 60 (r=30) berpusat di (60, 42) sehingga dagu (y=72) menumpu pas di kerah.
const CHIBI_VIEWBOX = { width: 120, height: 140, headCx: 60, headCy: 42, headR: 30 };

function pickChibiBody(seed) {
  const str = String(seed || 'walker');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return CHIBI_VARIANTS[hash % CHIBI_VARIANTS.length];
}

function ChibiFigure({
  username,
  avatarUrl,
  width,
  facing = 'right',
  bodySeed,
}) {
  const height = Math.round((CHIBI_VIEWBOX.height / CHIBI_VIEWBOX.width) * width);
  const avatarSize = Math.round(((CHIBI_VIEWBOX.headR * 2) / CHIBI_VIEWBOX.width) * width);
  // Gunakan posisi pixel eksak (tanpa double translate Tailwind + inline transform) agar kepala 100% sinkron.
  const avatarLeft = Math.round(
    ((CHIBI_VIEWBOX.headCx - CHIBI_VIEWBOX.headR) / CHIBI_VIEWBOX.width) * width,
  );
  const avatarTop = Math.round(
    ((CHIBI_VIEWBOX.headCy - CHIBI_VIEWBOX.headR) / CHIBI_VIEWBOX.height) * height,
  );
  const bodySrc = pickChibiBody(bodySeed || username);

  return (
    <div
      className="relative shrink-0 select-none"
      style={{ width, height }}
    >
      <img
        src={bodySrc}
        alt={`Pejalan kaki ${username}`}
        className="block h-full w-full drop-shadow-[0_12px_16px_rgba(0,0,0,0.48)]"
        style={{
          transform: facing === 'left' ? 'scaleX(-1)' : undefined,
        }}
        draggable={false}
      />

      {/* Foto profil bulat tepat menumpu di leher chibi (cx=60 simetris untuk kiri maupun kanan) */}
      <div
        className="pointer-events-none absolute z-10"
        style={{
          left: avatarLeft,
          top: avatarTop,
          width: avatarSize,
          height: avatarSize,
        }}
      >
        <CharacterAvatar
          username={username}
          avatarUrl={avatarUrl}
          size={avatarSize}
          showLabel={false}
        />
      </div>
    </div>
  );
}

/**
 * Lapisan pejalan kaki dari komentar non-`1–3` (`chat_walker`) saat mode Fokus Depan Gedung
 * (ketika jalur parkir kosong, kamera menampilkan fasad penuh Ruko / Kampus / Rumah Sakit).
 * - Pejalan kaki utama berjalan di trotoar/halaman depan sambil melihat HP dengan bubble chat.
 * - Pejalan kaki latar berjalan transparan + blur ringan di trotoar dekat pintu gedung.
 */
export default function ChatWalkerLayer({
  primaryWalker = null,
  backgroundWalkers = [],
  isIdle = false,
}) {
  const displaySec = Math.max(3, (PARIS.rules.chatWalker?.displayMs || 6000) / 1000);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[36] overflow-hidden select-none"
      data-chat-walker-layer={isIdle && primaryWalker ? 'active' : 'idle'}
    >
      {/* Pejalan kaki latar di trotoar depan bangunan (y trotoar ~770px pada latar penuh 1080×1280) */}
      <AnimatePresence>
        {isIdle &&
          backgroundWalkers.map((walker, idx) => {
            const goingRight = walker.direction !== 'left';
            return (
              <motion.div
                key={walker.id}
                initial={{
                  left: goingRight ? -110 : 1140,
                  opacity: 0,
                }}
                animate={{
                  left: goingRight ? 1140 : -110,
                  opacity: 0.5,
                }}
                exit={{ opacity: 0, transition: { duration: 0.25 } }}
                transition={{
                  left: { duration: 10 + (idx % 3) * 1.4, ease: 'linear' },
                  opacity: { duration: 0.5 },
                }}
                className="absolute blur-[0.8px]"
                style={{ top: 676 + (idx % 2) * 10 }}
                data-bg-walker="true"
              >
                <div className="animate-walker-bob">
                  <ChibiFigure
                    username={walker.username}
                    avatarUrl={walker.avatarUrl}
                    width={96}
                    facing={goingRight ? 'right' : 'left'}
                    bodySeed={walker.id}
                  />
                </div>
              </motion.div>
            );
          })}
      </AnimatePresence>

      {/* Pejalan kaki utama berjalan melintasi depan Ruko / Kampus / Rumah Sakit */}
      <AnimatePresence mode="wait">
        {isIdle && primaryWalker && (
          <motion.div
            key={primaryWalker.id}
            initial={{ left: -140, opacity: 0 }}
            animate={{
              left: [80, 370, 660],
              opacity: [0, 1, 1, 1, 0],
            }}
            exit={{ opacity: 0, y: 20, transition: { duration: 0.24 } }}
            transition={{
              left: { duration: displaySec, ease: 'easeInOut' },
              opacity: {
                duration: displaySec,
                times: [0, 0.1, 0.5, 0.88, 1],
                ease: 'linear',
              },
            }}
            className="absolute z-[38]"
            style={{ top: 738 }}
            data-primary-walker="true"
          >
            <div className="relative flex flex-col items-center">
              {/* Bubble Chat Komentar Bebas (maks 45 karakter) */}
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.88 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24, delay: 0.08 }}
                className="relative mb-3 w-[340px] max-w-[360px] rounded-2xl border-[3px] border-[#FAF50A] bg-[#121923]/95 px-4 py-2.5 text-left shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
                data-walker-bubble="true"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="truncate text-[14px] font-black text-[#FAF50A]">
                    @{primaryWalker.username}
                  </span>
                  {primaryWalker.spoken && (
                    <span className="shrink-0 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                      🔊 TTS
                    </span>
                  )}
                </div>
                <p className="text-[18px] font-extrabold leading-snug text-white break-words">
                  “{primaryWalker.text}”
                </p>
                {/* Ekor bubble mengarah ke kepala pejalan kaki */}
                <div className="absolute -bottom-2.5 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#FAF50A] bg-[#121923]" />
              </motion.div>

              {/* Karakter Chibi berjalan sambil melihat HP */}
              <div className="animate-walker-bob">
                <ChibiFigure
                  username={primaryWalker.username}
                  avatarUrl={primaryWalker.avatarUrl}
                  width={192}
                  facing="right"
                  bodySeed={primaryWalker.username}
                />
              </div>

              {/* Label nama di bawah kaki */}
              <div className="mt-1 rounded-full border border-white/30 bg-[#141A22]/92 px-3.5 py-0.5 text-[15px] font-extrabold text-white shadow-md">
                {primaryWalker.username}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
