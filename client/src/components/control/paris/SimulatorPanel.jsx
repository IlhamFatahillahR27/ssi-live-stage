import { SIMULATE_KINDS } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import SimulateButtons from '../common/SimulateButtons.jsx';

const { coins, likeTarget } = PARIS.rules;

// Nilai coin diambil dari config supaya tombol selalu pas di batas aturan.
const BUTTONS = [
  ...PARIS.commands.map((command) => ({
    label: `Komentar ${command.key} (${command.label})`,
    simulate: { kind: SIMULATE_KINDS.COMMENT, value: command.key },
  })),
  { label: 'Gift Mawar (1 coin)', simulate: { kind: SIMULATE_KINDS.GIFT, value: { coins: 1 } } },
  { label: `Gift VVIP (${coins.vvipMin} coin)`, simulate: { kind: SIMULATE_KINDS.GIFT, value: { coins: coins.vvipMin } } },
  { label: `Big Spender (${coins.batchMin} coin)`, simulate: { kind: SIMULATE_KINDS.GIFT, value: { coins: coins.batchMin } } },
  { label: 'Chat bebas', simulate: { kind: SIMULATE_KINDS.COMMENT, value: 'Wah seru banget parkirannya!' } },
  { label: 'Chat judol (uji filter)', simulate: { kind: SIMULATE_KINDS.COMMENT, value: 'g 4 c 0 r maxwin cek bio' } },
  { label: 'Follow', simulate: { kind: SIMULATE_KINDS.FOLLOW } },
  { label: 'Share', simulate: { kind: SIMULATE_KINDS.SHARE } },
  { label: 'Boom Like (100)', simulate: { kind: SIMULATE_KINDS.LIKE, value: 100 } },
  { label: `Penuhi Like (${likeTarget})`, simulate: { kind: SIMULATE_KINDS.LIKE, value: likeTarget } },
];

export default function SimulatorPanel({ onSend }) {
  return <SimulateButtons buttons={BUTTONS} onSend={onSend} />;
}
