const COLOR = {
  disconnect: 'border-red-500 bg-red-950',
  error: 'border-amber-500 bg-amber-950',
  queue_overload: 'border-orange-500 bg-orange-950',
};

const time = (date) => date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export default function AlertList({ alerts, onDismiss }) {
  if (alerts.length === 0) return null;
  return (
    <ul className="mb-4 space-y-2" role="alert">
      {alerts.map((alert) => (
        <li key={alert.id} className={`flex items-start justify-between gap-3 rounded-md border px-3 py-2 text-sm ${COLOR[alert.code] ?? 'border-slate-600 bg-slate-900'}`}>
          <span>
            <span className="mr-2 text-slate-400">{time(alert.at)}</span>
            {alert.message}
          </span>
          <button type="button" onClick={() => onDismiss(alert.id)} className="text-slate-400 hover:text-white" aria-label="Tutup alert">
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}
