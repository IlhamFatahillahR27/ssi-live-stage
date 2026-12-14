// Pintasan ke panel stage. Dibuka di tab baru; alamat relatif ikut port tempat panel kontrol dibuka.
const PANELS = [
  { label: 'Panel Game', hint: '/stage', href: '/stage' },
  { label: 'Panel Header', hint: '/stage?panel=header', href: '/stage?panel=header' },
];

export default function StageShortcuts() {
  return (
    <div className="grid grid-cols-2 gap-2">
      {PANELS.map(({ label, hint, href }) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md bg-yellow-400 px-3 py-2 text-center text-sm font-semibold text-slate-900 hover:bg-yellow-300"
        >
          {label}
          <span className="block text-xs font-normal text-slate-700">{hint}</span>
        </a>
      ))}
    </div>
  );
}
