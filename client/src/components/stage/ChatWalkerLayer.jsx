import { AnimatePresence, motion } from 'framer-motion';
import { PARIS } from '@shared/products.js';
import CharacterAvatar from './CharacterAvatar.jsx';

const CHIBI_VARIANTS = [
  '/assets/chibi/body-01-walk.svg',
  '/assets/chibi/body-02-walk.svg',
  '/assets/chibi/body-03-walk.svg',
  '/assets/chibi/body-04-walk.svg',
];

// Rasio viewBox 120×140 sesuai spesifikasi ssi-asset-generator:
// area kepala berada di cx=60, cy=40, r=32.
const CHIBI_VIEWBOX = { width: 120, height: 140, headCx: 60, headCy: 40, headR: 32 };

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
  const headX = (CHIBI_VIEWBOX.headCx / CHIBI_VIEWBOX.width) * width;
  const headY = (CHIBI_VIEWBOX.headCy / CHIBI_VIEWBOX.height) * height;
  const avatarSize = Math.round(((CHIBI_VIEWBOX.headR * 2) / CHIBI_VIEWBOX.width) * width);
  const bodySrc = pickChibiBody(bodySeed || username);

  return (
    <div
      className="relative select-none"
      style={{
        width,
        height,
        transform: facing === 'left' ? 'scaleX(-1)' : undefined,
      }}
    >
      <img
        src={bodySrc}
        alt={`Pejalan kaki ${username}`}
        className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]"
        draggable={false}
      />
      {/* Foto profil bulat tepat di slot kepala chibi (tidak ikut dibalik saat jalan ke kiri) */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
        style={{
          left: headX,
          top: headY,
          transform: facing === 'left' ? 'translate(-50%, -50%) scaleX(-1)' : 'translate(-50%, -50%)',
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
 * Lapisan pejalan kaki dari komentar non-`1–3` (`chat_walker`) saat jalur parkir sedang sepi.
 * - Pejalan kaki utama berjalan sambil melihat HP dengan bubble chat (maks 45 karakter).
 * - Pejalan kaki latar berjalan transparan & sedikit blur di trotoar belakang.
 * - Otomatis menghilang begitu ada kendaraan masuk ke jalur reguler atau VVIP.
 */
export default function ChatWalkerLayer({
  primaryWalker = null,
  backgroundWalkers = [],
  isIdle = false,
}) {
  const displaySec = Math.max(3, (PARIS.rules.chatWalker?.displayMs || 6000) / 1000);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[23] overflow-hidden select-none"
      data-chat-walker-layer={isIdle && primaryWalker ? 'active' : 'idle'}
    >
      {/* Pejalan kaki latar di trotoar belakang (transparan + blur ringan) */}
      <AnimatePresence>
        {isIdle &&
          backgroundWalkers.map((walker, idx) => {
            const goingRight = walker.direction !== 'left';
            return (
              <motion.div
                key={walker.id}
                initial={{
                  left: goingRight ? -90 : 1120,
                  opacity: 0,
                }}
                animate={{
                  left: goingRight ? 1120 : -90,
                  opacity: 0.46,
                }}
                exit={{ opacity: 0, transition: { duration: 0.25 } }}
                transition={{
                  left: { duration: 9.5 + (idx % 3) * 1.4, ease: 'linear' },
                  opacity: { duration: 0.5 },
                }}
                className="absolute blur-[0.8px]"
                style={{ top: 356 + (idx % 2) * 10 }}
                data-bg-walker="true"
              >
                <div className="animate-walker-bob">
                  <ChibiFigure
                    username={walker.username}
                    avatarUrl={walker.avatarUrl}
                    width={78}
                    facing={goingRight ? 'right' : 'left'}
                    bodySeed={walker.id}
                  />
                </div>
              </motion.div>
            );
          })}
      </AnimatePresence>

      {/* Pejalan kaki utama di depan (kiri-tengah jalan kosong, tidak terhalang Pos Parkir) */}
      <AnimatePresence mode="wait">
        {isIdle && primaryWalker && (
          <motion.div
            key={primaryWalker.id}
            initial={{ left: -120, opacity: 0 }}
            animate={{
              left: [60, 290, 440],
              opacity: [0, 1, 1, 1, 0],
            }}
            exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }}
            transition={{
              left: { duration: displaySec, ease: 'easeInOut' },
              opacity: {
                duration: displaySec,
                times: [0, 0.1, 0.5, 0.88, 1],
                ease: 'linear',
              },
            }}
            className="absolute z-[34]"
            style={{ top: 820 }}
            data-primary-walker="true"
          >
            <div className="relative flex flex-col items-center">
              {/* Bubble Chat Komentar Bebas (maks 45 karakter) */}
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.86 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24, delay: 0.08 }}
                className="relative mb-3 max-w-[340px] rounded-2xl border-[3px] border-[#FAF50A] bg-[#121923]/95 px-4 py-2.5 text-left shadow-[0_14px_30px_rgba(0,0,0,0.62)]"
                data-walker-bubble="true"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="truncate text-[13px] font-black text-[#FAF50A]">
                    @{primaryWalker.username}
                  </span>
                  {primaryWalker.spoken && (
                    <span className="shrink-0 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                      🔊 TTS
                    </span>
                  )}
                </div>
                <p className="text-[17px] font-extrabold leading-snug text-white break-words">
                  “{primaryWalker.text}”
                </p>
                {/* Ekor bubble mengarah ke pejalan kaki */}
                <div className="absolute -bottom-2.5 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#FAF50A] bg-[#121923]" />
              </motion.div>

              {/* Karakter Chibi berjalan sambil melihat HP */}
              <div className="animate-walker-bob">
                <ChibiFigure
                  username={primaryWalker.username}
                  avatarUrl={primaryWalker.avatarUrl}
                  width={168}
                  facing="right"
                  bodySeed={primaryWalker.username}
                />
              </div>

              {/* Label nama di bawah kaki */}
              <div className="mt-1 rounded-full border border-white/30 bg-[#141A22]/92 px-3 py-0.5 text-[14px] font-extrabold text-white shadow-md">
                {primaryWalker.username}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
