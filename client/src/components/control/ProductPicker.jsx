import { useState } from 'react';
import { EVENTS } from '@shared/events.js';
import { PRODUCTS } from '@shared/products.js';
import { countCustomers } from './common/countCustomers.js';

// Belum dibangun: tampil nonaktif.
const UPCOMING = [{ id: 'medieva', name: 'Medieva', tagline: 'Segera hadir' }];

/** Langkah pertama `/control` (spec 9.1). Server yang mengosongkan antrean jika produknya berganti. */
export default function ProductPicker({ current, state, onSend, onDone }) {
  const [selected, setSelected] = useState(current);
  const [asking, setAsking] = useState(false);
  const total = countCustomers(state);

  const apply = () => {
    onSend(EVENTS.CONTROL_SETUP, { product: selected });
    onDone();
  };
  const next = () => (selected !== current && total > 0 ? setAsking(true) : apply());

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-3 text-base font-semibold text-yellow-300">Pilih produk</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {[...Object.values(PRODUCTS), ...UPCOMING].map((product) => (
          <button
            key={product.id}
            type="button"
            disabled={!Object.hasOwn(PRODUCTS, product.id)}
            aria-pressed={selected === product.id}
            onClick={() => {
              setSelected(product.id);
              setAsking(false);
            }}
            className={`rounded-lg border p-4 text-left disabled:cursor-not-allowed disabled:opacity-40 ${selected === product.id ? 'border-yellow-400 bg-slate-800' : 'border-slate-700 bg-slate-900 enabled:hover:border-slate-500'}`}
          >
            <span className="block text-lg font-bold">{product.name}</span>
            <span className="block text-sm text-slate-400">{product.tagline}</span>
            {product.id === current && <span className="mt-2 block text-xs text-emerald-400">Sedang aktif</span>}
          </button>
        ))}
      </div>

      {asking ? (
        <div className="mt-4 rounded-md border border-red-500 bg-red-950 p-3 text-sm">
          <p className="mb-2">Ganti produk akan menghapus {total} antrean dan akumulasi gift. Lanjutkan?</p>
          <div className="flex gap-2">
            <button type="button" onClick={apply} className="rounded-md bg-red-600 px-3 py-2 font-semibold text-white hover:bg-red-500">
              Ya, ganti
            </button>
            <button type="button" onClick={() => setAsking(false)} className="rounded-md bg-slate-700 px-3 py-2 font-semibold hover:bg-slate-600">
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={next} className="mt-4 w-full rounded-md bg-yellow-400 px-3 py-2 font-semibold text-slate-900 hover:bg-yellow-300">
          Lanjut
        </button>
      )}
    </div>
  );
}
