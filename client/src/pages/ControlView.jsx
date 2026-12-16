import { useEffect, useState } from 'react';
import { CONNECTION, EVENTS } from '@shared/events.js';
import { DEFAULT_PRODUCT_ID, getProduct } from '@shared/products.js';
import AlertList from '../components/control/common/AlertList.jsx';
import ConnectionStatus from '../components/control/common/ConnectionStatus.jsx';
import { countCustomers } from '../components/control/common/countCustomers.js';
import { useControlSocket } from '../components/control/common/useControlSocket.js';
import DinaposPanel from '../components/control/dinapos/DinaposPanel.jsx';
import ParisPanel from '../components/control/paris/ParisPanel.jsx';
import ProductPicker from '../components/control/ProductPicker.jsx';

const PANELS = { paris: ParisPanel, dinapos: DinaposPanel };

/** Tombol "Ganti produk". Saat siaran berjalan, koneksi harus diputus lebih dulu (spec 9.1). */
function SwitchProduct({ connection, onSend, onPick }) {
  const [asking, setAsking] = useState(false);
  const live = connection !== CONNECTION.DISCONNECTED;

  if (asking && live) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-red-500 bg-red-950 px-3 py-1.5 text-sm">
        <span>Siaran sedang berjalan. Putuskan koneksi dulu.</span>
        <button
          type="button"
          onClick={() => {
            onSend(EVENTS.CONTROL_DISCONNECT);
            setAsking(false);
            onPick();
          }}
          className="rounded bg-red-600 px-2 py-1 font-semibold text-white hover:bg-red-500"
        >
          Putuskan dan ganti
        </button>
        <button type="button" onClick={() => setAsking(false)} className="rounded bg-slate-700 px-2 py-1 font-semibold hover:bg-slate-600">
          Batal
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => (live ? setAsking(true) : onPick())}
      className="rounded-md bg-slate-800 px-3 py-1.5 text-sm font-semibold hover:bg-slate-700"
    >
      Ganti produk
    </button>
  );
}

export default function ControlView() {
  const { state, linked, alerts, dismissAlert, flagged, dismissFlagged, send } = useControlSocket();
  // null sampai state pertama datang. Layar pilih hanya muncul jika halaman dibuka dalam keadaan idle.
  const [picking, setPicking] = useState(null);

  useEffect(() => {
    if (state && picking === null) {
      setPicking(state.connection === CONNECTION.DISCONNECTED && countCustomers(state) === 0);
    }
  }, [state, picking]);

  const productId = state?.setup.product ?? DEFAULT_PRODUCT_ID;
  const Panel = PANELS[productId];
  const ready = state !== null && picking !== null;

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-slate-100">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{ready && !picking ? `${getProduct(productId).name} ` : ''}Panel Kontrol</h1>
        <div className="flex flex-wrap items-center gap-2">
          {ready && !picking && <SwitchProduct connection={state.connection} onSend={send} onPick={() => setPicking(true)} />}
          <ConnectionStatus linked={linked} connection={state?.connection} />
        </div>
      </header>

      <AlertList alerts={alerts} onDismiss={dismissAlert} />

      {!ready ? (
        <p className="text-slate-400">{linked ? 'Menunggu state dari server...' : 'Menyambung ke server...'}</p>
      ) : picking ? (
        <ProductPicker current={productId} state={state} onSend={send} onDone={() => setPicking(false)} />
      ) : (
        <Panel state={state} send={send} flagged={flagged} dismissFlagged={dismissFlagged} />
      )}
    </main>
  );
}
