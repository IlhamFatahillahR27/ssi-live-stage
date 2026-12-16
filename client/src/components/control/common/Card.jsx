export default function Card({ title, children }) {
  return (
    <section className="rounded-lg border border-slate-700 bg-slate-900 p-4">
      <h2 className="mb-3 text-base font-semibold text-yellow-300">{title}</h2>
      {children}
    </section>
  );
}
