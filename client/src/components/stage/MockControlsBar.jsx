import { useState } from 'react';
import { GATE_MODES, PRODUCT_IDS, THEMES } from '@shared/events.js';
import { useProduct } from './useProduct.js';

/**
 * Panel uji cepat khusus mode `?mock=1`.
 * Terlipat default di pojok kanan bawah agar tidak mengganggu preview stage.
 * Mendukung PARIS maupun Dinapos (`/stage?mock=1&product=dinapos&theme=truck-cafe`).
 */
export default function MockControlsBar({
  controls,
  state,
  lastEffect,
  panelMode = 'game',
}) {
  const [open, setOpen] = useState(false);
  const { product, productId, themeId, isParis, isDinapos } = useProduct(state);

  if (!controls) return null;

  const hasVvip =
    (state?.lanes?.vvip?.visible?.length || 0) > 0 ||
    (state?.lanes?.vvip?.waiting || 0) > 0;
  const isMuted = Boolean(state?.muted);
  const isTtsEnabled = state?.ttsEnabled !== false;
  const isChatTtsEnabled = Boolean(state?.chatTtsEnabled);
  const isFever = Boolean(state?.fever?.active);
  const feverLabel = product?.rules?.fever?.label || 'Fever';
  const effectKeys = controls.getEffectKeys ? controls.getEffectKeys() : controls.effectKeys || [];

  const panelQuerySuffix = isDinapos
    ? `&product=${PRODUCT_IDS.DINAPOS}&theme=${themeId}`
    : '';

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`fixed bottom-3 right-3 z-50 rounded-lg border px-3 py-1.5 text-xs font-bold shadow-lg ${
          isDinapos
            ? 'border-[#FF9100]/80 bg-[#093B1F]/95 text-[#FFBA52] hover:bg-[#0E562C]'
            : 'border-[#FAF50A]/70 bg-[#141A22]/95 text-[#FAF50A] hover:bg-[#232D3A]'
        }`}
      >
        Mock Panel ({product.name})
      </button>
    );
  }

  const themeButtons = Object.entries(product.themes).map(([id, cfg]) => ({
    id,
    label: id === THEMES.RUMAH_SAKIT ? 'RS (Tenang)' : cfg.label,
  }));

  return (
    <aside className="fixed bottom-3 right-3 z-50 max-h-[86vh] w-80 overflow-y-auto rounded-xl border border-slate-600/80 bg-[#141A22]/95 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between border-b border-slate-700 pb-2">
        <span className={`font-black tracking-wide ${isDinapos ? 'text-[#FFBA52]' : 'text-[#FAF50A]'}`}>
          MOCK {product.name.toUpperCase()} ({panelMode})
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded bg-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-200 hover:bg-slate-600"
        >
          Tutup
        </button>
      </div>

      {/* Ganti Produk (PARIS / Dinapos) */}
      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Produk
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => controls.setProduct?.(PRODUCT_IDS.PARIS, THEMES.RUKO)}
            className={`rounded-md px-2 py-1.5 font-black transition ${
              isParis
                ? 'bg-[#FAF50A] text-[#1E242B]'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            PARIS
          </button>
          <button
            type="button"
            onClick={() => controls.setProduct?.(PRODUCT_IDS.DINAPOS, THEMES.TRUCK_CAFE)}
            className={`rounded-md px-2 py-1.5 font-black transition ${
              isDinapos
                ? 'bg-[#0E9347] text-white'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            Dinapos
          </button>
        </div>
      </div>

      {/* Ganti Panel */}
      <div className="mb-2.5 grid grid-cols-2 gap-1.5">
        <a
          href={`/stage?panel=game&mock=1${panelQuerySuffix}`}
          className={`rounded-md px-2 py-1.5 text-center font-bold ${
            panelMode === 'game'
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          Panel Game
        </a>
        <a
          href={`/stage?panel=header&mock=1${panelQuerySuffix}`}
          className={`rounded-md px-2 py-1.5 text-center font-bold ${
            panelMode === 'header'
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          Panel Header
        </a>
      </div>

      {/* Pilih Tema */}
      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Tema Latar ({productId})
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {themeButtons.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => controls.setTheme(item.id)}
              className={`rounded-md px-2 py-1.5 font-bold transition ${
                themeId === item.id
                  ? isDinapos
                    ? 'bg-[#FF9100] text-white'
                    : 'bg-[#FAF50A] text-[#1E242B]'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode Gate (PARIS saja) & Audio */}
      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {isParis ? 'Mode Gate & Audio' : 'Audio & TTS'}
        </div>
        <div className={`grid gap-1.5 ${isParis ? 'grid-cols-3' : 'grid-cols-1'}`}>
          {isParis &&
            [
              { id: GATE_MODES.MANLESS, label: 'Manless' },
              { id: GATE_MODES.OPERATOR, label: 'Operator' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => controls.setGateMode(mode.id)}
                className={`rounded-md px-2 py-1.5 font-bold transition ${
                  state?.setup?.gateMode === mode.id
                    ? 'bg-[#FAF50A] text-[#1E242B]'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {mode.label}
              </button>
            ))}
          <button
            type="button"
            onClick={() => controls.toggleMute()}
            className={`rounded-md px-2 py-1.5 font-bold transition ${
              isMuted
                ? 'bg-red-600 text-white'
                : 'bg-emerald-700/80 text-white hover:bg-emerald-600'
            }`}
          >
            {isMuted ? '🔇 Muted' : '🔊 Audio'}
          </button>
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => controls.toggleTts()}
            className={`rounded-md px-2 py-1 font-bold transition ${
              isTtsEnabled
                ? 'bg-emerald-800/80 text-emerald-100 hover:bg-emerald-700'
                : 'bg-red-700/90 text-white'
            }`}
          >
            {isTtsEnabled ? '🎙 TTS: ON' : '🔇 TTS: OFF'}
          </button>
          <button
            type="button"
            onClick={() => controls.toggleChatTts()}
            className={`rounded-md px-2 py-1 font-bold transition ${
              isChatTtsEnabled
                ? 'bg-sky-700/90 text-white hover:bg-sky-600'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {isChatTtsEnabled ? '💬 TTS Chat: ON' : '💬 TTS Chat: OFF'}
          </button>
        </div>
      </div>

      {/* Preset Dinapos */}
      {isDinapos && (
        <div className="mb-2.5">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Fixture Dinapos (1B)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { key: 'dinapos_dinein', label: 'Filling (Default)' },
              { key: 'dinapos_eating', label: 'Eating (Penuh)' },
              { key: 'dinapos_sequence', label: 'Big Spender Seq' },
              { key: 'dinapos_vvip_full', label: 'VVIP 2 + Antre' },
              { key: 'dinapos_empty', label: 'Kosong' },
            ].map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => controls.loadPreset(preset.key)}
                className="rounded-md bg-slate-800 px-2 py-1.5 font-semibold text-slate-200 hover:bg-slate-700"
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => controls.rotateMenu?.()}
              className="rounded-md bg-[#0E9347] px-2 py-1.5 font-bold text-white hover:bg-[#0B7A3A]"
            >
              ↻ Putar Menu
            </button>
            <button
              type="button"
              onClick={() => controls.toggleSeatCapacity?.()}
              className="col-span-2 rounded-md bg-amber-700/85 px-2 py-1.5 font-bold text-white hover:bg-amber-600"
            >
              🪑 Ubah Kursi ({state?.dining?.settings?.capacity || 8})
            </button>
          </div>
        </div>
      )}

      {/* Simulasi Event & Fever */}
      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Simulasi Event & {feverLabel}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => controls.triggerFollow()}
            className="rounded-md bg-emerald-700/90 px-2 py-1.5 font-bold text-white hover:bg-emerald-600"
          >
            ★ Follow Baru
          </button>
          <button
            type="button"
            onClick={() => controls.triggerShare()}
            className="rounded-md bg-sky-700/90 px-2 py-1.5 font-bold text-white hover:bg-sky-600"
          >
            ↗ Share Live
          </button>
          <button
            type="button"
            onClick={() => controls.addLikes(120)}
            className="rounded-md bg-amber-500/25 px-2 py-1.5 font-bold text-[#FAF50A] hover:bg-amber-500/35"
          >
            ❤ +120 Like
          </button>
          <button
            type="button"
            onClick={() => controls.toggleFever()}
            className={`rounded-md px-2 py-1.5 font-black transition ${
              isFever
                ? 'bg-[#FAF50A] text-[#1E242B]'
                : 'bg-amber-600 text-white hover:bg-amber-500'
            }`}
          >
            {isFever ? '⚡ Stop Fever' : `⚡ ${feverLabel}`}
          </button>
          <button
            type="button"
            onClick={() => controls.spawnNpcFront()}
            className="rounded-md bg-cyan-800/90 px-2 py-1.5 font-bold text-cyan-100 hover:bg-cyan-700"
          >
            🤖 NPC Depan
          </button>
          <button
            type="button"
            onClick={() => controls.triggerAnnouncement()}
            className="rounded-md bg-violet-700/90 px-2 py-1.5 font-bold text-white hover:bg-violet-600"
          >
            📢 Pengumuman
          </button>
          {isParis && (
            <button
              type="button"
              onClick={() => controls.triggerChatWalker()}
              className="col-span-2 rounded-md bg-teal-700/90 px-2 py-1.5 font-bold text-white hover:bg-teal-600"
            >
              🚶 Chat Bebas (Pejalan Kaki)
            </button>
          )}
        </div>
      </div>

      {/* Uji Siklus, Kamera, Big Spender & Audio (Dinapos 2B) */}
      {isDinapos && (
        <div className="mb-2.5">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Animasi, Kamera & Audio (2B)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => controls.runDinaposDineInCycle?.()}
              className="rounded-md bg-emerald-700 px-2 py-1.5 font-bold text-white hover:bg-emerald-600"
            >
              ▶ Siklus Dine-In
            </button>
            <button
              type="button"
              onClick={() => controls.runDinaposTakeawayCycle?.()}
              className="rounded-md bg-amber-600 px-2 py-1.5 font-bold text-white hover:bg-amber-500"
            >
              🛍 Siklus Bungkus
            </button>
            <button
              type="button"
              onClick={() => controls.triggerDinaposBatchTour?.()}
              className="rounded-md bg-sky-700 px-2 py-1.5 font-bold text-white hover:bg-sky-600"
            >
              🎥 Tur Batch
            </button>
            <button
              type="button"
              onClick={() => controls.triggerDinaposOvertake?.()}
              className="rounded-md bg-orange-600 px-2 py-1.5 font-bold text-white hover:bg-orange-500"
            >
              ⚡ Salip + Tip
            </button>
            <button
              type="button"
              onClick={() => controls.triggerBigSpender?.()}
              className="rounded-md bg-gradient-to-r from-amber-500 to-emerald-600 px-2 py-1.5 font-black text-slate-950 hover:opacity-90"
            >
              🎉 Big Spender
            </button>
            <button
              type="button"
              onClick={() => controls.triggerDinaposChatBubble?.()}
              className="rounded-md bg-teal-700 px-2 py-1.5 font-bold text-white hover:bg-teal-600"
            >
              💬 Bubble Duduk
            </button>
            <button
              type="button"
              onClick={() => controls.runVvipCycle?.()}
              className="rounded-md bg-amber-500/25 px-2 py-1.5 font-bold text-[#FAF50A] hover:bg-amber-500/35"
            >
              ★ Siklus VVIP
            </button>
            <button
              type="button"
              onClick={() => controls.triggerSpotlightQueue?.()}
              className="rounded-md bg-indigo-700/85 px-2 py-1.5 font-bold text-white hover:bg-indigo-600"
            >
              Antre 3 Spotlight
            </button>
          </div>
        </div>
      )}

      {/* Uji Siklus & Efek (PARIS) */}
      {isParis && (
        <div className="mb-2.5">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Simulasi Animasi & Audio (2B)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => controls.runRegularCycle()}
              className="rounded-md bg-emerald-700 px-2 py-1.5 font-bold text-white hover:bg-emerald-600"
            >
              ▶ Siklus Reguler
            </button>
            <button
              type="button"
              onClick={() => controls.runVvipCycle()}
              className="rounded-md bg-amber-600 px-2 py-1.5 font-bold text-white hover:bg-amber-500"
            >
              ★ Siklus VVIP
            </button>
            <button
              type="button"
              onClick={() => controls.triggerSpotlightQueue()}
              className="rounded-md bg-amber-500/25 px-2 py-1.5 font-bold text-[#FAF50A] hover:bg-amber-500/35"
            >
              Antre 3 Spotlight
            </button>
            <button
              type="button"
              onClick={() => controls.triggerBigSpender()}
              className="rounded-md bg-gradient-to-r from-amber-500 to-emerald-600 px-2 py-1.5 font-black text-slate-950 hover:opacity-90"
            >
              🎉 Big Spender 100+
            </button>
            <button
              type="button"
              onClick={() => controls.triggerTreat()}
              className="rounded-md bg-emerald-800/80 px-2 py-1.5 font-bold text-emerald-100 hover:bg-emerald-700"
            >
              ✨ Traktir Depan
            </button>
            <button
              type="button"
              onClick={() => controls.triggerTtsPriorityTest()}
              className="rounded-md bg-indigo-700/85 px-2 py-1.5 font-bold text-white hover:bg-indigo-600"
            >
              🎙 Uji Prioritas TTS
            </button>
          </div>
        </div>
      )}

      {/* Toggle Overlay VVIP */}
      <div className="mb-2.5">
        <button
          type="button"
          onClick={() => controls.toggleVvip()}
          className={`w-full rounded-md px-2 py-1.5 font-black transition ${
            hasVvip
              ? 'border border-[#FAF50A] bg-amber-500/20 text-[#FAF50A]'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {isDinapos ? 'Ruang VVIP' : 'Overlay VVIP'}:{' '}
          {hasVvip ? 'TAMPIL (Klik Sembunyikan)' : 'KOSONG (Klik Munculkan)'}
        </button>
      </div>

      {/* Preset State PARIS */}
      {isParis && (
        <div className="mb-2.5">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Preset Fixture
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { key: 'default', label: 'Default + VVIP' },
              { key: 'regular_only', label: 'Reguler Saja' },
              { key: 'operator', label: 'Mode Operator' },
              { key: 'exiting', label: 'Palang Buka' },
              { key: 'busy', label: 'Ramai + VVIP' },
              { key: 'empty', label: 'Kosong' },
            ].map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => controls.loadPreset(preset.key)}
                className="rounded-md bg-slate-800 px-2 py-1.5 font-semibold text-slate-200 hover:bg-slate-700"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Uji Phase Depan Manual */}
      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Ubah Phase Depan Manual
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => controls.cycleRegularFrontPhase()}
            className="rounded-md bg-emerald-700/85 px-2 py-1.5 font-bold text-white hover:bg-emerald-600"
          >
            {isDinapos ? 'Kasir ↻' : 'Reguler ↻'}
          </button>
          <button
            type="button"
            onClick={() => controls.cycleVvipFrontPhase()}
            className="rounded-md bg-amber-600/90 px-2 py-1.5 font-bold text-white hover:bg-amber-500"
          >
            VVIP ↻
          </button>
        </div>
      </div>

      {/* Uji stage:effect */}
      <div>
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Kirim stage:effect
        </div>
        <div className="flex flex-wrap gap-1">
          {effectKeys.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => controls.triggerEffect(key)}
              className="rounded bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
            >
              {key}
            </button>
          ))}
        </div>
        {lastEffect && (
          <div className="mt-2 truncate rounded bg-slate-900/90 px-2 py-1 text-[11px] text-emerald-300">
            Effect: {lastEffect.type}
            {lastEffect.user?.username ? ` (${lastEffect.user.username})` : ''}
          </div>
        )}
      </div>
    </aside>
  );
}
