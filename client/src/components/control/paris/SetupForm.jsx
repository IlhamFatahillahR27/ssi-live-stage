import { useState } from 'react';
import { EVENTS } from '@shared/events.js';
import { PARIS } from '@shared/products.js';

const field = 'w-full rounded-md border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100';

export default function SetupForm({ setup, onSend }) {
  // Form diinisialisasi ulang (lewat `key` di induk) setiap setup dari server berubah.
  const [draft, setDraft] = useState(setup);
  const update = (key) => (event) => setDraft((current) => ({ ...current, [key]: event.target.value }));

  const submit = (event) => {
    event.preventDefault();
    onSend(EVENTS.CONTROL_SETUP, draft);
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
          {Object.entries(PARIS.themes).map(([id, theme]) => (
            <option key={id} value={id}>{theme.label}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-slate-400">Mode gate</span>
        <select className={field} value={draft.gateMode} onChange={update('gateMode')}>
          {Object.entries(PARIS.gateModes).map(([id, mode]) => (
            <option key={id} value={id}>{mode.label}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="w-full rounded-md bg-yellow-400 px-3 py-2 font-semibold text-slate-900 hover:bg-yellow-300">
        Simpan setup
      </button>
    </form>
  );
}
