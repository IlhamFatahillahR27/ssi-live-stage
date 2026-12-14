import { useState } from 'react';
import { GATE_MODES } from '@shared/events.js';

/**
 * Panel uji cepat khusus mode `?mock=1`.
 * Terlipat default di pojok kanan bawah agar tidak mengganggu preview stage.
 */
export default function MockControlsBar({
  controls,
  state,
  lastEffect,
  panelMode = 'game',
}) {
  const [open, setOpen] = useState(false);

  if (!controls) return null;

  const hasVvip =
    (state?.lanes?.vvip?.visible?.length || 0) > 0 ||
    (state?.lanes?.vvip?.waiting || 0) > 0;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-3 right-3 z-50 rounded-lg border border-[#FAF50A]/70 bg-[#141A22]/95 px-3 py-1.5 text-xs font-bold text-[#FAF50A] shadow-lg hover:bg-[#232D3A]"
      >
        Mock Panel
      </button>
    );
  }

  return (
    <aside className="fixed bottom-3 right-3 z-50 w-72 rounded-xl border border-slate-600/80 bg-[#141A22]/95 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between border-b border-slate-700 pb-2">
        <span className="font-black tracking-wide text-[#FAF50A]">
          MOCK STAGE ({panelMode})
        </span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded bg-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-200 hover:bg-slate-600"
        >
          Tutup
        </button>
      </div>

      {/* Ganti Panel */}
      <div className="mb-2.5 grid grid-cols-2 gap-1.5">
        <a
          href="/stage?panel=game&mock=1"
          className={`rounded-md px-2 py-1.5 text-center font-bold ${
            panelMode === 'game'
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          Panel Game
        </a>
        <a
          href="/stage?panel=header&mock=1"
          className={`rounded-md px-2 py-1.5 text-center font-bold ${
            panelMode === 'header'
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          Panel Header
        </a>
      </div>

      {/* Mode Gate */}
      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Mode Gate
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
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
        </div>
      </div>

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
          Overlay VVIP: {hasVvip ? 'TAMPIL (Klik Sembunyikan)' : 'KOSONG (Klik Munculkan)'}
        </button>
      </div>

      {/* Preset State */}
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

      {/* Uji Phase Kendaraan Depan */}
      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Ubah Phase Depan
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => controls.cycleRegularFrontPhase()}
            className="rounded-md bg-emerald-700/85 px-2 py-1.5 font-bold text-white hover:bg-emerald-600"
          >
            Reguler ↻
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
          {controls.effectKeys.slice(0, 6).map((key) => (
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
