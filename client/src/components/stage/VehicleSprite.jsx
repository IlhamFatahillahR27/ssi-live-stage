import { PHASES, VEHICLES } from '@shared/events.js';
import CharacterAvatar from './CharacterAvatar.jsx';
import {
  getVehicleSpec,
  getVehicleSpriteUrl,
  VEHICLE_VIEWBOX,
} from './vehicleConfig.js';

/**
 * Kendaraan PARIS dengan avatar penonton tepat pada slot pengendara,
 * label username langsung di bawah avatar, serta badge VVIP / LUNAS jika berlaku.
 */
export default function VehicleSprite({
  entry,
  scale = 1,
  labelOffsetY = 0,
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

  const isGiant = scale >= 3.0;
  const isHero = scale >= 1.4;
  const isExiting = phase === PHASES.EXITING;

  return (
    <div
      className="relative select-none"
      style={{ width: renderWidth, height: renderHeight }}
      data-entry-id={entry.id}
      data-phase={phase}
    >
      {/* Badge VVIP & LUNAS di atas avatar (tanpa label "Sedang Bayar" karena sudah ada di bubble loket) */}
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
            <img
              src="/assets/props/paris/label-paid.svg"
              alt="LUNAS / DITRAKTIR"
              className={`${isGiant ? 'h-10' : isHero ? 'h-8' : 'h-6'} w-auto drop-shadow-[0_3px_8px_rgba(16,185,129,0.55)]`}
              draggable={false}
            />
          )}
        </div>
      )}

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
            className={`flex items-center whitespace-nowrap rounded-full font-extrabold leading-tight shadow-lg ${
              isGiant
                ? 'px-4 py-1 text-[21px]'
                : isHero
                  ? 'px-3 py-0.5 text-[16px]'
                  : 'px-2.5 py-0.5 text-[13px]'
            } ${
              isVvip
                ? 'border-2 border-[#FAF50A] bg-[#18181B]/95 text-[#FAF50A]'
                : 'border border-white/35 bg-[#141A22]/94 text-white'
            }`}
            style={{ maxWidth: isGiant ? 280 : isHero ? 200 : 145 }}
          >
            <span className="truncate">{username}</span>
          </div>
        </div>
      )}
    </div>
  );
}
