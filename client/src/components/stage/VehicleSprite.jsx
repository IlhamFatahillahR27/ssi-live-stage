import { motion } from 'framer-motion';
import { PHASES, VEHICLES } from '@shared/events.js';
import CharacterAvatar from './CharacterAvatar.jsx';
import {
  getVehicleSpec,
  getVehicleSpriteUrl,
  VEHICLE_VIEWBOX,
} from './vehicleConfig.js';

/**
 * Kendaraan PARIS dengan avatar penonton tepat pada slot pengendara,
 * label username langsung di bawah avatar, badge VVIP / LUNAS,
 * animasi transaksi pembayaran, highlight traktir, dan akselerasi keluar.
 */
export default function VehicleSprite({
  entry,
  scale = 1,
  labelOffsetY = 0,
  justTreated = false,
}) {
  const { username, avatarUrl, vehicle, color, phase, paid, isNpc } = entry;
  const isVvip = vehicle === VEHICLES.VVIP;
  const spec = getVehicleSpec(vehicle);
  const spriteUrl = getVehicleSpriteUrl(vehicle, color);

  const renderWidth = Math.round(spec.width * scale);
  const renderHeight = Math.round(spec.height * scale);

  // Konversi koordinat slot avatar dari viewBox 220x140 ke piksel layar.
  const avatarCenterX = (spec.avatar.cx / VEHICLE_VIEWBOX.width) * renderWidth;
  const avatarCenterY = (spec.avatar.cy / VEHICLE_VIEWBOX.height) * renderHeight;
  const avatarSize = Math.round(((spec.avatar.r * 2) / VEHICLE_VIEWBOX.width) * renderWidth);

  const isGiant = scale >= 2.4;
  const isHero = scale >= 1.3;
  const isAtGate = phase === PHASES.AT_GATE;
  const isPaying = phase === PHASES.PAYING;
  const isExiting = phase === PHASES.EXITING;

  return (
    <motion.div
      className="relative select-none"
      style={{ width: renderWidth, height: renderHeight }}
      data-entry-id={entry.id}
      data-phase={phase}
      data-is-npc={isNpc ? 'true' : 'false'}
      data-just-treated={justTreated ? 'true' : 'false'}
      animate={
        isExiting
          ? { rotate: -1.4, y: -3 }
          : isAtGate
            ? { rotate: [0, 1.3, -0.4, 0], y: 0 }
            : { rotate: 0, y: 0 }
      }
      transition={
        isAtGate
          ? { duration: 0.45, ease: 'easeOut' }
          : { duration: 0.28, ease: 'easeOut' }
      }
    >
      {/* Aura emas/hijau selebrasi saat kendaraan baru saja ditraktir */}
      {justTreated && (
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: [0.35, 0.85, 0.4], scale: [0.96, 1.05, 1] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -inset-3 z-10 rounded-full bg-gradient-to-tr from-[#10B981]/30 via-[#FAF50A]/35 to-[#10B981]/30 blur-xl"
        />
      )}

      {/* Garis angin & efek knalpot halus saat kendaraan berakselerasi keluar */}
      {isExiting && (
        <div
          className="pointer-events-none absolute z-10 flex flex-col gap-2.5"
          style={{
            left: -Math.round(renderWidth * 0.12),
            bottom: Math.round(renderHeight * 0.16),
          }}
        >
          {[0, 1, 2].map((lineIdx) => (
            <div
              key={lineIdx}
              className="animate-speed-streak h-2 rounded-full bg-gradient-to-r from-transparent via-white/80 to-[#FAF50A]/90"
              style={{
                width: isGiant ? 74 - lineIdx * 12 : 34 - lineIdx * 5,
                animationDelay: `${lineIdx * 110}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Badge VVIP & LUNAS di atas avatar */}
      {(isVvip || paid) && (
        <div
          className="pointer-events-none absolute z-30 flex -translate-x-1/2 flex-col items-center gap-1"
          style={{
            left: avatarCenterX,
            bottom: renderHeight - (avatarCenterY - avatarSize / 2) + 8 + labelOffsetY,
          }}
        >
          {isVvip && (
            <img
              src="/assets/props/paris/badge-vvip.svg"
              alt="VVIP"
              className={`${isGiant ? 'h-10' : isHero ? 'h-8' : 'h-6'} w-auto drop-shadow-[0_3px_8px_rgba(250,245,10,0.6)]`}
              draggable={false}
            />
          )}

          {paid && (
            <div className={`relative ${justTreated ? 'animate-treat-pop' : ''}`}>
              <img
                src="/assets/props/paris/label-paid.svg"
                alt="LUNAS / DITRAKTIR"
                className={`${isGiant ? 'h-11' : isHero ? 'h-8' : 'h-6'} w-auto drop-shadow-[0_3px_12px_rgba(16,185,129,0.75)]`}
                draggable={false}
              />
              {justTreated && (
                <span className="absolute -right-3 -top-2.5 text-[18px] drop-shadow">
                  ✨
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Efek koin/transaksi melayang singkat dekat pengendara saat sedang membayar di loket */}
      {isPaying && !paid && isGiant && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.7 }}
          animate={{ opacity: [0, 1, 1, 0], y: [-6, -34], x: [0, 28] }}
          transition={{ duration: 1.05, repeat: Infinity, ease: 'easeOut' }}
          className="pointer-events-none absolute z-30 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#92400E] bg-[#FAF50A] text-[16px] font-black text-[#1E242B] shadow-lg"
          style={{
            left: avatarCenterX + avatarSize * 0.45,
            top: avatarCenterY - avatarSize * 0.25,
          }}
        >
          Rp
        </motion.div>
      )}

      {/* Sprite kendaraan SVG */}
      <img
        src={spriteUrl}
        alt={`${vehicle} ${username}`}
        className={`relative z-10 h-full w-full object-contain transition-all duration-300 ${
          isExiting
            ? 'drop-shadow-[0_0_26px_rgba(16,185,129,0.55)]'
            : justTreated
              ? 'drop-shadow-[0_0_24px_rgba(250,245,10,0.65)]'
              : 'drop-shadow-[0_12px_18px_rgba(0,0,0,0.52)]'
        }`}
        draggable={false}
      />

      {/* Avatar foto profil tepat di posisi pengendara */}
      <div
        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
        style={{ left: avatarCenterX, top: avatarCenterY }}
      >
        <CharacterAvatar
          username={username}
          avatarUrl={avatarUrl}
          size={avatarSize}
          isVvip={isVvip}
          isNpc={isNpc}
          showLabel={false}
        />
      </div>

      {/* Label username langsung di BAWAH avatar pengendara */}
      {username && (
        <div
          className="pointer-events-none absolute z-30 -translate-x-1/2"
          style={{
            left: avatarCenterX,
            top: avatarCenterY + avatarSize / 2 + (isGiant ? 8 : 5),
          }}
        >
          <div
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full font-extrabold leading-tight shadow-lg ${
              isGiant
                ? 'px-4 py-1 text-[21px]'
                : isHero
                  ? 'px-3 py-0.5 text-[16px]'
                  : 'px-2.5 py-0.5 text-[13px]'
            } ${
              isVvip
                ? 'border-2 border-[#FAF50A] bg-[#18181B]/95 text-[#FAF50A]'
                : paid
                  ? 'border-2 border-[#10B981] bg-[#064E3B]/95 text-emerald-100'
                  : isNpc
                    ? 'border-2 border-sky-400/80 bg-[#0F1E2E]/95 text-sky-100'
                    : 'border border-white/35 bg-[#141A22]/94 text-white'
            }`}
            style={{ maxWidth: isGiant ? 310 : isHero ? 225 : 165 }}
          >
            <span className="truncate">{username}</span>
            {isNpc && (
              <span
                data-npc-bot-badge="true"
                className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-sky-300/75 bg-sky-400/20 font-black uppercase tracking-wider text-sky-200 ${
                  isGiant
                    ? 'px-2 py-0.5 text-[13px]'
                    : isHero
                      ? 'px-1.5 py-0.5 text-[10.5px]'
                      : 'px-1 py-0 text-[9px]'
                }`}
              >
                <svg
                  viewBox="0 0 20 20"
                  className={isGiant ? 'h-3.5 w-3.5' : isHero ? 'h-3 w-3' : 'h-2.5 w-2.5'}
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <rect x="9" y="1.5" width="2" height="3" rx="1" />
                  <rect x="3.5" y="5" width="13" height="10.5" rx="3" />
                  <circle cx="7.5" cy="10" r="1.4" fill="#0F1E2E" />
                  <circle cx="12.5" cy="10" r="1.4" fill="#0F1E2E" />
                </svg>
                <span>BOT</span>
              </span>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
