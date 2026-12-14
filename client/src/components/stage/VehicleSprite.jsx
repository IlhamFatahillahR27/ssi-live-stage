import { PHASES, VEHICLES } from '@shared/events.js';
import CharacterAvatar from './CharacterAvatar.jsx';
import {
  getVehicleSpec,
  getVehicleSpriteUrl,
  VEHICLE_VIEWBOX,
} from './vehicleConfig.js';

/**
 * Kendaraan PARIS dengan avatar penonton tepat pada slot pengendara,
 * ditambah badge VVIP / label LUNAS jika berlaku.
 */
export default function VehicleSprite({
  entry,
  scale = 1,
  labelOffsetY = 0,
  labelShiftX = 0,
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
  const avatarSize = Math.round((spec.avatar.r * 2 / VEHICLE_VIEWBOX.width) * renderWidth);

  const isGiant = scale >= 2.2;
  const isHero = scale >= 1.4;
  const isPaying = phase === PHASES.PAYING;
  const isExiting = phase === PHASES.EXITING;

  return (
    <div
      className="relative select-none"
      style={{ width: renderWidth, height: renderHeight }}
      data-entry-id={entry.id}
      data-phase={phase}
    >
      {/* Label username + badge di atas kendaraan */}
      <div
        className="pointer-events-none absolute left-1/2 z-30 flex flex-col items-center gap-1.5"
        style={{
          bottom: renderHeight + 6 + labelOffsetY,
          transform: `translateX(calc(-50% + ${labelShiftX}px))`,
        }}
      >
        {isVvip && (
          <img
            src="/assets/props/paris/badge-vvip.svg"
            alt="VVIP"
            className={`${isGiant ? 'h-11' : isHero ? 'h-9' : 'h-7'} w-auto drop-shadow-[0_3px_8px_rgba(250,245,10,0.6)]`}
            draggable={false}
          />
        )}

        {paid && (
          <img
            src="/assets/props/paris/label-paid.svg"
            alt="LUNAS / DITRAKTIR"
            className={`${isGiant ? 'h-11' : isHero ? 'h-9' : 'h-7'} w-auto drop-shadow-[0_3px_8px_rgba(16,185,129,0.55)]`}
            draggable={false}
          />
        )}

        {isPaying && !paid && (
          <span
            className={`rounded-full border-2 border-[#FAF50A] bg-[#1E242B]/95 font-black uppercase tracking-wider text-[#FAF50A] shadow-lg ${
              isGiant
                ? 'px-5 py-1 text-[17px]'
                : isHero
                  ? 'px-4 py-1 text-[15px]'
                  : 'px-3 py-0.5 text-[12px]'
            }`}
          >
            Sedang Bayar...
          </span>
        )}

        <div
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full font-extrabold leading-tight shadow-lg ${
            isGiant
              ? 'px-5 py-1.5 text-[22px]'
              : isHero
                ? 'px-4 py-1 text-[18px]'
                : 'px-3 py-0.5 text-[15px]'
          } ${
            isVvip
              ? 'border-2 border-[#FAF50A] bg-[#18181B]/95 text-[#FAF50A]'
              : 'border border-white/30 bg-[#141A22]/94 text-white'
          }`}
          style={{ maxWidth: isGiant ? 320 : isHero ? 240 : 190 }}
        >
          <span className="truncate">{username}</span>
        </div>
      </div>

      {/* Sprite kendaraan SVG */}
      <img
        src={spriteUrl}
        alt={`${vehicle} ${username}`}
        className={`h-full w-full object-contain transition-transform duration-300 ${
          isExiting
            ? 'drop-shadow-[0_0_24px_rgba(16,185,129,0.5)]'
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
    </div>
  );
}
