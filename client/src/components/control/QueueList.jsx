import { EVENTS, LANES, PHASES, SIMULATE_KINDS } from '@shared/events.js';
import { PARIS } from '@shared/products.js';

const PHASE_LABEL = {
  [PHASES.QUEUED]: 'antre',
  [PHASES.AT_GATE]: 'di gate',
  [PHASES.PAYING]: 'bayar',
  [PHASES.EXITING]: 'keluar',
};

const { coins } = PARIS.rules;

function Entry({ entry, lane, onSend }) {
  const gift = (amount) => () =>
    onSend(EVENTS.CONTROL_SIMULATE, { kind: SIMULATE_KINDS.GIFT, value: { coins: amount, userId: entry.userId } });
  const canTestTreat = lane === LANES.REGULAR && entry.phase === PHASES.QUEUED;

  return (
    <li className="flex items-center gap-2 rounded bg-slate-800 px-2 py-1.5 text-sm">
      <span className="min-w-0 flex-1 truncate">
        {entry.username}
        {entry.isNpc && <span className="ml-1 text-xs text-slate-400">(NPC)</span>}
      </span>
      <span className="text-xs text-slate-400">{entry.vehicle}</span>
      {entry.paid && <span className="rounded bg-emerald-700 px-1.5 text-xs text-white">lunas</span>}
      <span className="w-14 text-right text-xs text-slate-300">{PHASE_LABEL[entry.phase]}</span>
      {canTestTreat && (
        <span className="flex gap-1">
          <button type="button" onClick={gift(coins.vvipMin)} className="rounded bg-slate-700 px-1.5 text-xs hover:bg-slate-600" title="Gift VVIP dari kendaraan ini (traktir yang di depannya)">
            +{coins.vvipMin}
          </button>
          <button type="button" onClick={gift(coins.batchMin)} className="rounded bg-slate-700 px-1.5 text-xs hover:bg-slate-600" title="Gift batch dari kendaraan ini">
            +{coins.batchMin}
          </button>
        </span>
      )}
    </li>
  );
}

function Lane({ title, lane, data, onSend }) {
  return (
    <section>
      <h3 className="mb-2 flex items-baseline justify-between text-sm font-semibold text-slate-200">
        {title}
        <span className="text-xs font-normal text-slate-400">
          tampil {data.visible.length}
          {data.waiting > 0 && `, +${data.waiting} menunggu`}
        </span>
      </h3>
      {data.visible.length === 0 ? (
        <p className="rounded bg-slate-800/50 px-2 py-3 text-center text-sm text-slate-500">Kosong</p>
      ) : (
        <ul className="space-y-1">
          {data.visible.map((entry) => (
            <Entry key={entry.id} entry={entry} lane={lane} onSend={onSend} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function QueueList({ lanes, onSend }) {
  return (
    <div className="space-y-4">
      <Lane title="Jalur VVIP" lane={LANES.VVIP} data={lanes.vvip} onSend={onSend} />
      <Lane title="Jalur Reguler" lane={LANES.REGULAR} data={lanes.regular} onSend={onSend} />
    </div>
  );
}
