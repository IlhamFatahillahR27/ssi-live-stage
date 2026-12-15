/**
 * Ilustrasi kepala karakter animasi 2D (serasi dengan art style Petugas Operator PARIS)
 * untuk:
 * 1. Warga/pejalan kaki ambient di halaman depan Ruko / Kampus / Rumah Sakit.
 * 2. Pengendara NPC / BOT (`isNpc: true`) agar tampil seperti karakter animasi, bukan inisial avatar.
 *
 * `viewBox="0 0 120 120"`: wajah berpusat di x=60, dagu di y=104 (pas menumpu pada kerah chibi y=68).
 */

const PRESET_MAP = {
  'pak budi': 'bapak',
  'bu sari': 'hijab_teal',
  'mas joko': 'topi_biru',
  'mbak rina': 'bob_cokelat',
  'bang ucok': 'cepak_kacamata',
  'kak dewi': 'hijab_pink',
};

const PRESET_LIST = [
  'bapak',
  'hijab_teal',
  'topi_biru',
  'bob_cokelat',
  'cepak_kacamata',
  'hijab_pink',
];

export function resolveCartoonHeadVariant(seed) {
  const normalized = String(seed || '').trim().toLowerCase();
  if (PRESET_MAP[normalized]) return PRESET_MAP[normalized];
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return PRESET_LIST[hash % PRESET_LIST.length];
}

export default function CartoonHead({
  seed = 'warga',
  variant,
  size = 64,
  facing = 'right',
  className = '',
}) {
  const chosen = variant || resolveCartoonHeadVariant(seed);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      fill="none"
      width={size}
      height={size}
      className={`block shrink-0 overflow-visible select-none ${className}`}
      style={{
        transform: facing === 'left' ? 'scaleX(-1)' : undefined,
      }}
      data-cartoon-head={chosen}
    >
      {/* Varian 1: Bapak ramah berkumis tipis & kacamata (Pak Budi) */}
      {chosen === 'bapak' && (
        <g>
          <circle cx="24" cy="68" r="8" fill="#F2C094" stroke="#1E242B" strokeWidth="3.5" />
          <circle cx="96" cy="68" r="8" fill="#F2C094" stroke="#1E242B" strokeWidth="3.5" />
          {/* Rambut belakang & samping */}
          <path d="M24 62 C22 28 40 16 62 16 C84 16 98 30 96 62 L88 54 L32 54 Z" fill="#27272A" stroke="#111827" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Wajah */}
          <rect x="26" y="30" width="68" height="74" rx="33" fill="#F7CAA0" stroke="#1E242B" strokeWidth="3.8" />
          {/* Rambut poni rapi + sedikit uban halus */}
          <path d="M26 52 C28 28 46 20 66 20 C84 20 94 32 94 50 C84 42 74 38 60 39 C46 40 36 45 26 52 Z" fill="#27272A" stroke="#111827" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M44 26 Q56 23 68 26" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
          {/* Pipi */}
          <ellipse cx="39" cy="78" rx="6" ry="3.5" fill="#FF8A8A" opacity="0.35" />
          <ellipse cx="83" cy="78" rx="6" ry="3.5" fill="#FF8A8A" opacity="0.35" />
          {/* Alis */}
          <path d="M40 56 Q47 52 54 55" stroke="#1E242B" strokeWidth="3" strokeLinecap="round" />
          <path d="M68 55 Q75 52 82 56" stroke="#1E242B" strokeWidth="3" strokeLinecap="round" />
          {/* Mata */}
          <ellipse cx="47" cy="66" rx="4.5" ry="5.5" fill="#1E242B" />
          <circle cx="48.5" cy="64" r="1.8" fill="#FFFFFF" />
          <ellipse cx="75" cy="66" rx="4.5" ry="5.5" fill="#1E242B" />
          <circle cx="76.5" cy="64" r="1.8" fill="#FFFFFF" />
          {/* Kacamata tipis */}
          <rect x="37" y="58" width="20" height="15" rx="5" stroke="#334155" strokeWidth="2.6" fill="#E0F2FE" fillOpacity="0.22" />
          <rect x="65" y="58" width="20" height="15" rx="5" stroke="#334155" strokeWidth="2.6" fill="#E0F2FE" fillOpacity="0.22" />
          <line x1="57" y1="65" x2="65" y2="65" stroke="#334155" strokeWidth="2.6" />
          {/* Kumis tipis & senyum */}
          <path d="M51 82 Q61 77 71 82" stroke="#27272A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M53 88 Q61 95 69 88" stroke="#1E242B" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* Varian 2: Ibu berhijab teal lembut (Bu Sari) */}
      {chosen === 'hijab_teal' && (
        <g>
          {/* Kerudung belakang */}
          <path d="M18 68 C18 24 38 14 60 14 C82 14 102 24 102 68 C102 96 90 112 60 112 C30 112 18 96 18 68 Z" fill="#14B8A6" stroke="#111827" strokeWidth="3.8" strokeLinejoin="round" />
          {/* Inner ciput */}
          <path d="M27 58 C27 32 42 24 60 24 C78 24 93 32 93 58" fill="#0F766E" />
          {/* Wajah */}
          <rect x="29" y="34" width="62" height="68" rx="30" fill="#FDE0B6" stroke="#1E242B" strokeWidth="3.4" />
          {/* Lipatan hijab atas & dagu */}
          <path d="M26 60 C28 32 44 26 60 26 C76 26 92 32 94 60 C84 44 74 36 60 36 C46 36 36 44 26 60 Z" fill="#2DD4BF" stroke="#111827" strokeWidth="3" strokeLinejoin="round" />
          <path d="M32 96 Q60 114 88 96" stroke="#0F766E" strokeWidth="3" fill="none" />
          {/* Pipi */}
          <ellipse cx="42" cy="78" rx="6.5" ry="3.8" fill="#FF8A8A" opacity="0.45" />
          <ellipse cx="80" cy="78" rx="6.5" ry="3.8" fill="#FF8A8A" opacity="0.45" />
          {/* Alis & Mata ramah */}
          <path d="M41 56 Q48 52 55 56" stroke="#1E242B" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M67 56 Q74 52 81 56" stroke="#1E242B" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="48" cy="67" rx="4.6" ry="5.6" fill="#1E242B" />
          <circle cx="49.5" cy="65" r="1.9" fill="#FFFFFF" />
          <ellipse cx="74" cy="67" rx="4.6" ry="5.6" fill="#1E242B" />
          <circle cx="75.5" cy="65" r="1.9" fill="#FFFFFF" />
          {/* Senyum hangat */}
          <path d="M52 84 Q61 93 70 84" stroke="#1E242B" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {/* Varian 3: Pemuda bertopi kasual biru (Mas Joko) */}
      {chosen === 'topi_biru' && (
        <g>
          <circle cx="24" cy="68" r="8" fill="#F6C89F" stroke="#1E242B" strokeWidth="3.5" />
          <circle cx="96" cy="68" r="8" fill="#F6C89F" stroke="#1E242B" strokeWidth="3.5" />
          {/* Wajah */}
          <rect x="26" y="32" width="68" height="72" rx="32" fill="#FDE0B6" stroke="#1E242B" strokeWidth="3.8" />
          {/* Poni rambut di bawah topi */}
          <path d="M27 52 L38 44 L48 52 L60 44 L72 52 L84 44 L93 52 L93 40 L27 40 Z" fill="#1E293B" />
          {/* Topi kasual menghadap kanan */}
          <path d="M23 46 C24 20 42 12 62 12 C82 12 96 22 96 46 Z" fill="#2563EB" stroke="#111827" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M56 38 L112 45 C115 46 113 53 105 53 L48 48 Z" fill="#1D4ED8" stroke="#111827" strokeWidth="3.5" strokeLinejoin="round" />
          <rect x="52" y="24" width="18" height="9" rx="4" fill="#FAF50A" stroke="#111827" strokeWidth="2.2" />
          {/* Pipi */}
          <ellipse cx="40" cy="79" rx="6" ry="3.6" fill="#FF8A8A" opacity="0.42" />
          <ellipse cx="82" cy="79" rx="6" ry="3.6" fill="#FF8A8A" opacity="0.42" />
          {/* Alis & Mata */}
          <path d="M40 57 Q48 53 55 57" stroke="#1E242B" strokeWidth="3" strokeLinecap="round" />
          <path d="M68 57 Q75 53 83 57" stroke="#1E242B" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="48" cy="68" rx="4.8" ry="5.8" fill="#1E242B" />
          <circle cx="49.8" cy="66" r="2" fill="#FFFFFF" />
          <ellipse cx="75" cy="68" rx="4.8" ry="5.8" fill="#1E242B" />
          <circle cx="76.8" cy="66" r="2" fill="#FFFFFF" />
          {/* Senyum ceria */}
          <path d="M51 84 Q62 94 73 84" stroke="#1E242B" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      )}

      {/* Varian 4: Wanita rambut bob cokelat + jepit kuning (Mbak Rina) */}
      {chosen === 'bob_cokelat' && (
        <g>
          {/* Rambut bob belakang */}
          <path d="M18 66 C18 24 36 14 60 14 C84 14 102 24 102 66 C102 88 96 102 88 104 L32 104 C24 102 18 88 18 66 Z" fill="#5C3A21" stroke="#111827" strokeWidth="3.8" strokeLinejoin="round" />
          {/* Wajah */}
          <rect x="28" y="34" width="64" height="70" rx="31" fill="#FDE4C3" stroke="#1E242B" strokeWidth="3.6" />
          {/* Poni manis */}
          <path d="M26 56 C28 28 44 20 62 20 C80 20 94 30 94 56 C84 44 76 38 66 44 C56 38 44 42 26 56 Z" fill="#5C3A21" stroke="#111827" strokeWidth="3.2" strokeLinejoin="round" />
          {/* Jepit rambut kuning PARIS */}
          <rect x="74" y="34" width="14" height="6" rx="3" transform="rotate(18 81 37)" fill="#FAF50A" stroke="#111827" strokeWidth="2.2" />
          {/* Pipi */}
          <ellipse cx="41" cy="79" rx="6.8" ry="4" fill="#FF8A8A" opacity="0.5" />
          <ellipse cx="81" cy="79" rx="6.8" ry="4" fill="#FF8A8A" opacity="0.5" />
          {/* Mata berbinar */}
          <ellipse cx="48" cy="67" rx="4.8" ry="6" fill="#1E242B" />
          <circle cx="49.8" cy="64.8" r="2.1" fill="#FFFFFF" />
          <ellipse cx="74" cy="67" rx="4.8" ry="6" fill="#1E242B" />
          <circle cx="75.8" cy="64.8" r="2.1" fill="#FFFFFF" />
          {/* Senyum manis */}
          <path d="M53 84 Q61 92 69 84" stroke="#1E242B" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {/* Varian 5: Pria ceria rambut spiky + kacamata keren (Bang Ucok) */}
      {chosen === 'cepak_kacamata' && (
        <g>
          <circle cx="24" cy="69" r="8" fill="#E8B484" stroke="#1E242B" strokeWidth="3.5" />
          <circle cx="96" cy="69" r="8" fill="#E8B484" stroke="#1E242B" strokeWidth="3.5" />
          {/* Wajah */}
          <rect x="26" y="32" width="68" height="72" rx="32" fill="#F0BC8E" stroke="#1E242B" strokeWidth="3.8" />
          {/* Rambut spiky modern */}
          <path d="M24 54 C22 30 34 18 46 20 L52 11 L62 18 L74 10 L82 21 C94 24 98 36 96 54 C88 42 74 36 60 38 C46 36 34 42 24 54 Z" fill="#18181B" stroke="#111827" strokeWidth="3.4" strokeLinejoin="round" />
          {/* Pipi */}
          <ellipse cx="40" cy="80" rx="5.5" ry="3.2" fill="#E07A5F" opacity="0.38" />
          <ellipse cx="82" cy="80" rx="5.5" ry="3.2" fill="#E07A5F" opacity="0.38" />
          {/* Kacamata frame tebal bergaya */}
          <rect x="35" y="57" width="22" height="16" rx="5" fill="#1E293B" stroke="#0F172A" strokeWidth="2.8" />
          <rect x="65" y="57" width="22" height="16" rx="5" fill="#1E293B" stroke="#0F172A" strokeWidth="2.8" />
          <line x1="57" y1="64" x2="65" y2="64" stroke="#0F172A" strokeWidth="3" />
          <path d="M39 61 L46 61 L41 69 Z" fill="#FFFFFF" opacity="0.35" />
          <path d="M69 61 L76 61 L71 69 Z" fill="#FFFFFF" opacity="0.35" />
          {/* Senyum lebar */}
          <path d="M50 83 Q61 95 72 83 Z" fill="#FFFFFF" stroke="#1E242B" strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}

      {/* Varian 6: Wanita muda berhijab lavender/pink (Kak Dewi) */}
      {chosen === 'hijab_pink' && (
        <g>
          {/* Kerudung luar */}
          <path d="M18 68 C18 24 38 14 60 14 C82 14 102 24 102 68 C102 96 90 112 60 112 C30 112 18 96 18 68 Z" fill="#EC4899" stroke="#111827" strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M27 58 C27 32 42 24 60 24 C78 24 93 32 93 58" fill="#BE185D" />
          {/* Wajah */}
          <rect x="29" y="34" width="62" height="68" rx="30" fill="#FDE4C3" stroke="#1E242B" strokeWidth="3.4" />
          {/* Lipatan hijab atas */}
          <path d="M26 60 C28 32 44 26 60 26 C76 26 92 32 94 60 C84 44 74 36 60 36 C46 36 36 44 26 60 Z" fill="#F472B6" stroke="#111827" strokeWidth="3" strokeLinejoin="round" />
          {/* Pipi */}
          <ellipse cx="42" cy="78" rx="6.8" ry="3.8" fill="#FF8A8A" opacity="0.48" />
          <ellipse cx="80" cy="78" rx="6.8" ry="3.8" fill="#FF8A8A" opacity="0.48" />
          {/* Alis & Mata berbinar */}
          <path d="M41 56 Q48 52 55 56" stroke="#1E242B" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M67 56 Q74 52 81 56" stroke="#1E242B" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="48" cy="67" rx="4.8" ry="5.8" fill="#1E242B" />
          <circle cx="49.8" cy="65" r="2" fill="#FFFFFF" />
          <ellipse cx="74" cy="67" rx="4.8" ry="5.8" fill="#1E242B" />
          <circle cx="75.8" cy="65" r="2" fill="#FFFFFF" />
          {/* Senyum ramah */}
          <path d="M52 84 Q61 92 70 84" stroke="#1E242B" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
