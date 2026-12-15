import { useState } from 'react';
import { EVENTS, OVERRIDE_ACTIONS } from '@shared/events.js';

const time = (date) => date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const action = 'rounded px-2 py-1 text-xs font-semibold';

/**
 * Komentar yang ditahan server (promosi, judol, kasar). Block menyembunyikan user dari stage dan TTS
 * sampai server restart. Copy Username dipakai untuk mute/block manual di TikTok LIVE Studio.
 */
export default function SuspiciousChatList({ items, onSend, onDismiss }) {
  const [blocked, setBlocked] = useState(() => new Set());
  const [copied, setCopied] = useState(null);

  const block = (userId) => {
    onSend(EVENTS.CONTROL_OVERRIDE, { action: OVERRIDE_ACTIONS.BLOCK_USER, value: userId });
    setBlocked((current) => new Set(current).add(userId));
  };

  const copy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.username);
      setCopied(item.id);
    } catch {
      setCopied(null);
    }
  };

  if (items.length === 0) return <p className="text-sm text-slate-400">Belum ada. Komentar yang ditahan filter akan muncul di sini.</p>;

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id} className="rounded-md border border-orange-500 bg-orange-950 p-2 text-sm">
          <div className="flex items-start justify-between gap-2">
            <span>
              <span className="mr-2 text-slate-400">{time(item.at)}</span>
              <span className="font-semibold">{item.username}</span>
            </span>
            <button type="button" onClick={() => onDismiss(item.id)} className="text-slate-400 hover:text-white" aria-label="Tutup">
              ✕
            </button>
          </div>
          <p className="my-1 break-words text-slate-200">“{item.text}”</p>
          <div className="flex gap-2">
            {blocked.has(item.userId) ? (
              <span className={`${action} bg-slate-700 text-slate-300`}>Diblokir di stage</span>
            ) : (
              <button type="button" onClick={() => block(item.userId)} className={`${action} bg-red-700 text-white hover:bg-red-600`}>
                Block di Stage
              </button>
            )}
            <button type="button" onClick={() => copy(item)} className={`${action} bg-slate-700 text-slate-100 hover:bg-slate-600`}>
              {copied === item.id ? 'Tersalin' : 'Copy Username'}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
