import { CONNECTION, EVENTS } from '@shared/events.js';

const button = 'flex-1 rounded-md px-3 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-40';

/** Tombol sambung/putus TikTok. Username diambil dari setup yang sudah disimpan di server. */
export default function TikTokConnect({ setup, connection, onSend }) {
  const idle = connection === CONNECTION.DISCONNECTED;
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-400">
        Akun: <span className="font-semibold text-slate-100">{setup.username ? `@${setup.username}` : '(belum diisi di Setup)'}</span>
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!idle}
          onClick={() => onSend(EVENTS.CONTROL_CONNECT)}
          className={`${button} bg-emerald-500 text-slate-900 hover:bg-emerald-400`}
        >
          Sambungkan
        </button>
        <button
          type="button"
          disabled={idle}
          onClick={() => onSend(EVENTS.CONTROL_DISCONNECT)}
          className={`${button} bg-red-600 text-white hover:bg-red-500`}
        >
          Putuskan
        </button>
      </div>
    </div>
  );
}
