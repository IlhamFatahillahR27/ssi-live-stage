import { useEffect, useState } from 'react';
import { EVENTS, OVERRIDE_ACTIONS } from '@shared/events.js';

const button = 'rounded-md px-3 py-2 text-sm font-semibold';

function Toggle({ label, on, onLabel, offLabel, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`${button} flex items-center justify-between gap-2 ${on ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-slate-700 text-slate-100 hover:bg-slate-600'}`}
    >
      <span>{label}</span>
      <span className="text-xs font-normal">{on ? onLabel : offLabel}</span>
    </button>
  );
}

const COOLDOWN_PRESETS = [0, 15, 30, 60, 120, 300];
const cooldownLabel = (seconds) => (seconds === 0 ? 'Tanpa batas' : seconds < 60 ? `${seconds} dtk` : `${seconds / 60} menit`);

/** Jeda per user antar komentar bebas yang tampil sebagai pejalan kaki. */
function ChatCooldown({ seconds, onChange }) {
  const options = COOLDOWN_PRESETS.includes(seconds) ? COOLDOWN_PRESETS : [...COOLDOWN_PRESETS, seconds].sort((a, b) => a - b);
  return (
    <label className="flex items-center justify-between gap-2 rounded-md bg-slate-800 px-3 py-2 text-sm">
      <span className="font-semibold">Jeda chat bebas per user</span>
      <select
        value={seconds}
        onChange={(event) => onChange(Number(event.target.value))}
        className="rounded bg-slate-700 px-2 py-1 text-xs text-slate-100"
      >
        {options.map((value) => (
          <option key={value} value={value}>
            {cooldownLabel(value)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Sisa detik Fever Mode, dihitung dari `endsAt` server. */
function useFeverSeconds(fever) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!fever.active) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [fever.active, fever.endsAt]);
  return fever.active ? Math.max(0, Math.ceil((fever.endsAt - now) / 1000)) : 0;
}

function FeverMeter({ fever }) {
  const seconds = useFeverSeconds(fever);
  const percent = Math.min(100, Math.round((fever.likes / fever.target) * 100));
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-slate-400">
        <span>Like → Fever Palang Kilat</span>
        <span>{fever.active ? `AKTIF ${seconds} dtk` : `${fever.likes} / ${fever.target}`}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full ${fever.active ? 'bg-orange-500' : 'bg-yellow-400'}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function ClearQueue({ total, onConfirm }) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`${button} bg-red-700 text-white hover:bg-red-600`}>
        Clear Queue
      </button>
    );
  }
  return (
    <div className="rounded-md border border-red-500 bg-red-950 p-2 text-sm">
      <p className="mb-2">Hapus {total} kendaraan dari kedua jalur? Tidak bisa dibatalkan.</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            onConfirm();
            setAsking(false);
          }}
          className={`${button} bg-red-600 text-white hover:bg-red-500`}
        >
          Ya, hapus
        </button>
        <button type="button" onClick={() => setAsking(false)} className={`${button} bg-slate-700 text-slate-100 hover:bg-slate-600`}>
          Batal
        </button>
      </div>
    </div>
  );
}

export default function BroadcastControls({ state, onSend }) {
  const override = (action, value) => onSend(EVENTS.CONTROL_OVERRIDE, { action, value });
  const total = Object.values(state.lanes).reduce((sum, lane) => sum + lane.visible.length + lane.waiting, 0);

  return (
    <div className="space-y-3">
      <FeverMeter fever={state.fever} />
      <div className="grid grid-cols-2 gap-2">
        <Toggle
          label="NPC"
          on={state.npcEnabled}
          onLabel="Aktif"
          offLabel="Mati"
          onClick={() => override(OVERRIDE_ACTIONS.SET_NPC, !state.npcEnabled)}
        />
        <Toggle
          label="Suara siaran"
          on={!state.muted}
          onLabel="Hidup"
          offLabel="Mute"
          onClick={() => override(OVERRIDE_ACTIONS.SET_MUTE, !state.muted)}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Toggle
          label="TTS"
          on={state.ttsEnabled}
          onLabel="Hidup"
          offLabel="Mati"
          onClick={() => override(OVERRIDE_ACTIONS.SET_TTS, !state.ttsEnabled)}
        />
        <Toggle
          label="TTS chat bebas"
          on={state.chatTtsEnabled}
          onLabel="Hidup"
          offLabel="Mati"
          onClick={() => override(OVERRIDE_ACTIONS.SET_CHAT_TTS, !state.chatTtsEnabled)}
        />
      </div>
      <ChatCooldown
        seconds={state.chatCooldownSec ?? 60}
        onChange={(value) => override(OVERRIDE_ACTIONS.SET_CHAT_COOLDOWN, value)}
      />
      <ClearQueue key={total === 0 ? 'empty' : 'filled'} total={total} onConfirm={() => override(OVERRIDE_ACTIONS.CLEAR_QUEUE)} />
    </div>
  );
}
