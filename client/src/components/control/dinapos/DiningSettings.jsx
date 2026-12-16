import { useState } from 'react';
import { EVENTS, OVERRIDE_ACTIONS, PHASES } from '@shared/events.js';
import { DINAPOS } from '@shared/products.js';
import { useSecondsUntil } from '../common/useSecondsUntil.js';

const { dining: rules, menu: menuRules } = DINAPOS.rules;
const button = 'rounded-md bg-slate-700 px-3 py-1.5 text-sm font-semibold hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40';

/** Satu angka pengaturan. Server menolak nilai di luar rentang, jadi tombol ikut dimatikan. */
function NumberSetting({ label, value, range: [min, max], step = 1, hint, onApply }) {
  const [draft, setDraft] = useState(String(value));
  const number = Number(draft);
  const valid = draft !== '' && number >= min && number <= max && Number.isInteger(number / step);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) onApply(number);
      }}
    >
      <label className="flex items-center gap-2 text-sm">
        <span className="flex-1">
          {label}
          <span className="block text-xs text-slate-400">
            {min}–{max}
            {hint && `, ${hint}`}
          </span>
        </span>
        <input
          type="number"
          className="w-20 rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-right"
          value={draft}
          min={min}
          max={max}
          step={step}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" disabled={!valid || number === value} className={button}>
          Set
        </button>
      </label>
    </form>
  );
}

export default function DiningSettings({ state, onSend }) {
  const { menu, dining } = state;
  const override = (action, value) => onSend(EVENTS.CONTROL_OVERRIDE, { action, value });
  const rotatesIn = useSecondsUntil(menu?.rotatesAt);
  const seated = dining?.seats.filter((seat) => seat.entry?.phase === PHASES.SEATED).length ?? 0;
  const canTour = seated >= rules.tourMinSeated && !state.sequence && ['filling', 'eating'].includes(dining?.batch.phase);

  return (
    <div className="space-y-3">
      {menu && (
        <>
          <div className="text-sm">
            <p className="mb-1 text-xs text-slate-400">
              Menu tampil ({menu.visible.length} dari {menu.total}), ganti dalam {rotatesIn} dtk
            </p>
            <ul className="flex flex-wrap gap-1">
              {menu.visible.map((item) => (
                <li key={item.no} className="rounded bg-slate-800 px-2 py-0.5 text-xs">
                  {item.no}. {item.name}
                </li>
              ))}
            </ul>
          </div>
          <NumberSetting
            key={`menu-${menu.everySec}`}
            label="Ganti menu tiap (menit)"
            value={menu.everySec / 60}
            range={menuRules.everySecRange.map((seconds) => seconds / 60)}
            step={0.5}
            onApply={(minutes) => override(OVERRIDE_ACTIONS.SET_MENU_INTERVAL_SEC, minutes * 60)}
          />
          <button type="button" onClick={() => override(OVERRIDE_ACTIONS.ROTATE_MENU)} className={`${button} w-full`}>
            Ganti menu sekarang
          </button>
        </>
      )}
      {dining && (
        <>
          <NumberSetting
            key={`capacity-${dining.settings.capacity}`}
            label="Kapasitas kursi"
            value={dining.settings.capacity}
            range={rules.capacityRange}
            hint="berlaku batch berikutnya"
            onApply={(value) => override(OVERRIDE_ACTIONS.SET_BATCH_CAPACITY, value)}
          />
          <NumberSetting
            key={`eat-${dining.settings.eatSec}`}
            label="Lama makan (dtk)"
            value={dining.settings.eatSec}
            range={rules.eatSecRange}
            onApply={(value) => override(OVERRIDE_ACTIONS.SET_EAT_SEC, value)}
          />
          <NumberSetting
            key={`idle-${dining.settings.idleStaySec}`}
            label="Batas santai (dtk)"
            value={dining.settings.idleStaySec}
            range={rules.idleStaySecRange}
            onApply={(value) => override(OVERRIDE_ACTIONS.SET_IDLE_STAY_SEC, value)}
          />
          <NumberSetting
            key={`tour-${dining.settings.tourEverySec}`}
            label="Tur spotlight tiap (dtk)"
            value={dining.settings.tourEverySec}
            range={rules.tourEverySecRange}
            onApply={(value) => override(OVERRIDE_ACTIONS.SET_TOUR_INTERVAL_SEC, value)}
          />
          <button
            type="button"
            disabled={!canTour}
            onClick={() => override(OVERRIDE_ACTIONS.TOUR_NOW)}
            title={`Butuh minimal ${rules.tourMinSeated} penghuni yang sudah duduk`}
            className={`${button} w-full`}
          >
            Spotlight sekarang
          </button>
        </>
      )}
    </div>
  );
}
