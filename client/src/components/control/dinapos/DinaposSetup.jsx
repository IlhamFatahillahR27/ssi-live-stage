import { useState } from 'react';
import { EVENTS, FLOWS } from '@shared/events.js';
import { DINAPOS, getFlow } from '@shared/products.js';
import { countCustomers } from '../common/countCustomers.js';

const field = 'w-full rounded-md border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100';

/** Setup Dinapos: tanpa mode gate. Ganti flow (ke atau dari Minimarket) mengosongkan antrean. */
export default function DinaposSetup({ state, onSend }) {
  // Form diinisialisasi ulang (lewat `key` di induk) setiap setup dari server berubah.
  const [draft, setDraft] = useState({ username: state.setup.username, theme: state.setup.theme });
  const [asking, setAsking] = useState(false);
  const total = countCustomers(state);
  const flow = getFlow(DINAPOS, draft.theme);

  const update = (key) => (event) => {
    setAsking(false);
    setDraft((current) => ({ ...current, [key]: event.target.value }));
  };
  const save = () => {
    setAsking(false);
    onSend(EVENTS.CONTROL_SETUP, draft);
  };
  const submit = (event) => {
    event.preventDefault();
    if (flow !== state.flow && total > 0) setAsking(true);
    else save();
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm">
        <span className="mb-1 block text-slate-400">Username TikTok</span>
        <input className={field} value={draft.username} onChange={update('username')} placeholder="tanpa @" autoComplete="off" />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-slate-400">Tema</span>
        <select className={field} value={draft.theme} onChange={update('theme')}>
          {Object.entries(DINAPOS.themes).map(([id, theme]) => (
            <option key={id} value={id}>{theme.label}</option>
          ))}
        </select>
      </label>
      {flow === FLOWS.LANE && (
        <p className="text-xs text-amber-400">Antrean Minimarket belum dibangun (Tahap 6): komentar menu tidak masuk antrean.</p>
      )}
      {asking ? (
        <div className="rounded-md border border-red-500 bg-red-950 p-2 text-sm">
          <p className="mb-2">Ganti tema ini mengosongkan {total} antrean dan akumulasi gift. Lanjutkan?</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={save} className="rounded-md bg-red-600 px-3 py-2 font-semibold text-white hover:bg-red-500">
              Ya, ganti
            </button>
            <button type="button" onClick={() => setAsking(false)} className="rounded-md bg-slate-700 px-3 py-2 font-semibold hover:bg-slate-600">
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button type="submit" className="w-full rounded-md bg-yellow-400 px-3 py-2 font-semibold text-slate-900 hover:bg-yellow-300">
          Simpan setup
        </button>
      )}
    </form>
  );
}
