import { EVENTS, FLOWS, ORDER_MODES, PHASES, SIMULATE_KINDS } from '@shared/events.js';
import { DINAPOS } from '@shared/products.js';
import { useSecondsUntil } from '../common/useSecondsUntil.js';

const { vvipMin } = DINAPOS.rules.coins;
// Salip 1 dan 5 posisi, serta pindah ke VVIP.
const GIFT_BUTTONS = [1, 5, vvipMin];

const PHASE_LABEL = {
  [PHASES.QUEUED]: 'antre',
  [PHASES.AT_GATE]: 'di kasir',
  [PHASES.PAYING]: 'bayar',
  [PHASES.HANDOVER]: 'serah terima',
  [PHASES.WAITING_SEAT]: 'tunggu kursi',
  [PHASES.TO_SEAT]: 'jalan',
  [PHASES.SEATED]: 'duduk',
  [PHASES.EXITING]: 'pergi',
};

const BATCH_LABEL = { filling: 'mengisi', eating: 'makan', dispersing: 'bubar', cleaning: 'dibersihkan' };

function Entry({ entry, onGift }) {
  return (
    <li className="flex items-center gap-2 rounded bg-slate-800 px-2 py-1.5 text-sm">
      <span className="min-w-0 flex-1 truncate">
        {entry.username}
        {entry.isNpc && <span className="ml-1 text-xs text-slate-400">(NPC)</span>}
        <span className="ml-1 text-xs text-slate-400">
          {entry.order.no}. {entry.order.name}
        </span>
      </span>
      {entry.order.mode === ORDER_MODES.TAKEAWAY && <span className="rounded bg-orange-700 px-1.5 text-xs text-white">bungkus</span>}
      {entry.paid && <span className="rounded bg-emerald-700 px-1.5 text-xs text-white">lunas</span>}
      <span className="text-right text-xs text-slate-300">
        {PHASE_LABEL[entry.phase]}
        {entry.phase === PHASES.SEATED && (entry.served ? ', disajikan' : ', menunggu')}
      </span>
      {onGift && entry.phase === PHASES.QUEUED && (
        <span className="flex gap-1">
          {GIFT_BUTTONS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => onGift(entry, amount)}
              className="rounded bg-slate-700 px-1.5 text-xs hover:bg-slate-600"
              title={amount >= vvipMin ? 'Gift VVIP dari pelanggan ini' : `Gift ${amount} coin: salip ${amount} posisi`}
            >
              +{amount}
            </button>
          ))}
        </span>
      )}
    </li>
  );
}

function Block({ title, data, onGift }) {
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
        <p className="rounded bg-slate-800/50 px-2 py-2 text-center text-sm text-slate-500">Kosong</p>
      ) : (
        <ul className="space-y-1">
          {data.visible.map((entry) => (
            <Entry key={entry.id} entry={entry} onGift={onGift} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Seats({ dining }) {
  const seconds = useSecondsUntil(dining.batch.endsAt);
  const filled = dining.seats.filter((seat) => seat.entry).length;

  return (
    <section>
      <h3 className="mb-2 flex items-baseline justify-between text-sm font-semibold text-slate-200">
        Kursi ({filled}/{dining.seats.length})
        <span className="text-xs font-normal text-slate-400">
          batch {dining.batch.number}: {BATCH_LABEL[dining.batch.phase]}
          {dining.batch.endsAt && `, ${seconds} dtk`}
        </span>
      </h3>
      <ul className="space-y-1">
        {dining.seats.map((seat) =>
          seat.entry ? (
            <Entry key={seat.index} entry={seat.entry} />
          ) : (
            <li key={seat.index} className="rounded bg-slate-800/50 px-2 py-1 text-xs text-slate-500">
              Kursi {seat.index + 1}: {seat.state === 'dirty' ? 'kotor' : 'kosong'}
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

export default function DinaposQueue({ state, onSend }) {
  const { lanes, dining, flow, sequence } = state;
  const onGift = (entry, amount) =>
    onSend(EVENTS.CONTROL_SIMULATE, { kind: SIMULATE_KINDS.GIFT, value: { coins: amount, userId: entry.userId } });

  return (
    <div className="space-y-4">
      {sequence && (
        <p className="rounded-md border border-orange-500 bg-orange-950 px-3 py-2 text-sm">
          Big Spender berjalan: {sequence.phase === 'walking' ? 'menuju kasir' : 'bersorak'}. Kasir berhenti, gift lain ditahan.
        </p>
      )}
      <Block title="Antrean kasir" data={lanes.regular} onGift={onGift} />
      {dining && (
        <>
          <Block title="Area tunggu" data={dining.waitingArea} />
          <Seats dining={dining} />
        </>
      )}
      <Block title={flow === FLOWS.DINEIN ? 'Ruang VVIP' : 'Kasir express'} data={lanes.vvip} />
    </div>
  );
}
