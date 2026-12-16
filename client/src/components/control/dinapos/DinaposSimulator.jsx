import { useState } from 'react';
import { EVENTS, SIMULATE_KINDS } from '@shared/events.js';
import { DINAPOS } from '@shared/products.js';
import SimulateButtons from '../common/SimulateButtons.jsx';

const { coins, likeTarget } = DINAPOS.rules;
const takeawayWord = DINAPOS.ordering.takeawayWords[0];
const small = 'rounded-md bg-slate-700 px-3 py-1.5 text-sm font-medium hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40';

const comment = (value) => ({ kind: SIMULATE_KINDS.COMMENT, value });
const gift = (amount) => ({ kind: SIMULATE_KINDS.GIFT, value: { coins: amount } });

const BUTTONS = [
  { label: 'Gift Mawar (1 coin)', simulate: gift(1) },
  { label: `Gift VVIP (${coins.vvipMin} coin)`, simulate: gift(coins.vvipMin) },
  // Urutan traktir Big Spender dibuat di Tahap 2; sementara perilakunya sama dengan VVIP.
  { label: `Big Spender (${coins.batchMin} coin)`, simulate: gift(coins.batchMin) },
  { label: 'Chat bebas', simulate: comment('Wah seru banget tempatnya!') },
  { label: 'Chat judol (uji filter)', simulate: comment('g 4 c 0 r maxwin cek bio') },
  { label: 'Follow', simulate: { kind: SIMULATE_KINDS.FOLLOW } },
  { label: 'Share', simulate: { kind: SIMULATE_KINDS.SHARE } },
  { label: 'Boom Like (100)', simulate: { kind: SIMULATE_KINDS.LIKE, value: 100 } },
  { label: `Penuhi Like (${likeTarget})`, simulate: { kind: SIMULATE_KINDS.LIKE, value: likeTarget } },
];

export default function DinaposSimulator({ menu, onSend }) {
  const [no, setNo] = useState('1');
  const visible = menu?.visible ?? [];
  const validNo = Number.isInteger(Number(no)) && Number(no) >= 1 && Number(no) <= (menu?.total ?? 0);
  const order = (suffix) => () => onSend(EVENTS.CONTROL_SIMULATE, comment(`${Number(no)}${suffix}`));

  const randomNo = () => visible[Math.floor(Math.random() * visible.length)].no;
  const menuButtons = [
    { label: 'Komentar menu acak', build: () => comment(String(randomNo())) },
    { label: `Menu acak + ${takeawayWord}`, build: () => comment(`${randomNo()} ${takeawayWord}`) },
  ];

  return (
    <div className="space-y-3">
      {visible.length > 0 && <SimulateButtons buttons={menuButtons} onSend={onSend} />}
      <div className="flex items-center gap-2 text-sm">
        <label className="flex flex-1 items-center gap-2">
          Nomor menu
          <input
            type="number"
            className="w-16 rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-right"
            value={no}
            min={1}
            max={menu?.total}
            onChange={(event) => setNo(event.target.value)}
          />
        </label>
        <button type="button" disabled={!validNo} onClick={order('')} className={small}>
          Pesan
        </button>
        <button type="button" disabled={!validNo} onClick={order(` ${takeawayWord}`)} className={small}>
          Bungkus
        </button>
      </div>
      <SimulateButtons buttons={BUTTONS} onSend={onSend} />
    </div>
  );
}
