import { ALERT_CODES } from '@shared/events.js';
import { playAlert } from '../../../utils/alertManager.js';

const ALERTS = [
  [ALERT_CODES.DISCONNECT, 'Koneksi putus'],
  [ALERT_CODES.ERROR, 'Error'],
  [ALERT_CODES.QUEUE_OVERLOAD, 'Antrean menumpuk'],
  [ALERT_CODES.SUSPICIOUS_CHAT, 'Komentar mencurigakan'],
];

// Klik pertama di halaman juga membuka izin audio browser, jadi alert asli pasti terdengar.
export default function AlertSoundTest() {
  return (
    <div>
      <p className="mb-2 text-xs text-slate-400">Cek suara alert sebelum siaran. Hanya terdengar di tab ini, tidak masuk audio siaran.</p>
      <div className="grid gap-2">
        {ALERTS.map(([code, label]) => (
          <button
            key={code}
            type="button"
            onClick={() => playAlert(code)}
            className="rounded-md bg-slate-700 px-3 py-2 text-left text-sm font-medium text-slate-100 hover:bg-slate-600"
          >
            ▶ {label}
          </button>
        ))}
      </div>
    </div>
  );
}
