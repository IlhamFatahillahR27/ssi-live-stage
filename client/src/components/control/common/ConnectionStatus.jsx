import { CONNECTION } from '@shared/events.js';

const TIKTOK_LABEL = {
  [CONNECTION.DISCONNECTED]: ['Terputus', 'bg-red-600'],
  [CONNECTION.CONNECTING]: ['Menyambung', 'bg-amber-500'],
  [CONNECTION.CONNECTED]: ['Tersambung', 'bg-emerald-600'],
  [CONNECTION.RECONNECTING]: ['Menyambung ulang', 'bg-amber-500'],
};

function Badge({ label, value, color }) {
  return (
    <div className="flex items-center gap-2 rounded-md bg-slate-800 px-3 py-1.5 text-sm">
      <span className="text-slate-400">{label}</span>
      <span className={`rounded px-2 py-0.5 font-semibold text-white ${color}`}>{value}</span>
    </div>
  );
}

export default function ConnectionStatus({ linked, connection }) {
  const [tiktokLabel, tiktokColor] = TIKTOK_LABEL[connection] ?? ['-', 'bg-slate-600'];
  return (
    <div className="flex flex-wrap gap-2">
      <Badge label="Server" value={linked ? 'Tersambung' : 'Terputus'} color={linked ? 'bg-emerald-600' : 'bg-red-600'} />
      <Badge label="TikTok" value={tiktokLabel} color={tiktokColor} />
    </div>
  );
}
