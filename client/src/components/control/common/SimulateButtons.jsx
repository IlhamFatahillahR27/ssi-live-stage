import { EVENTS } from '@shared/events.js';

/** Grid tombol simulasi. Tiap tombol: `{ label, simulate }` atau `{ label, build }` (nilai dibuat saat diklik). */
export default function SimulateButtons({ buttons, onSend }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {buttons.map(({ label, simulate, build }) => (
        <button
          key={label}
          type="button"
          onClick={() => onSend(EVENTS.CONTROL_SIMULATE, build ? build() : simulate)}
          className="rounded-md bg-slate-700 px-3 py-2 text-left text-sm font-medium text-slate-100 hover:bg-slate-600 active:bg-slate-500"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
