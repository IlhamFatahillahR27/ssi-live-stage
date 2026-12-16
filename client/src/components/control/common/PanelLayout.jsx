import AlertSoundTest from './AlertSoundTest.jsx';
import BroadcastControls from './BroadcastControls.jsx';
import Card from './Card.jsx';
import StageShortcuts from './StageShortcuts.jsx';
import SuspiciousChatList from './SuspiciousChatList.jsx';
import TikTokConnect from './TikTokConnect.jsx';

/** Susunan kartu panel. Kartu yang sama di semua produk ada di sini; sisanya diisi panel produk. */
export default function PanelLayout({ product, state, send, flagged, dismissFlagged, setup, extra, simulator, queue }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card title="Buka Stage (tab baru)">
        <StageShortcuts />
      </Card>
      <Card title="Setup">{setup}</Card>
      <Card title="Koneksi TikTok">
        <TikTokConnect setup={state.setup} connection={state.connection} onSend={send} />
      </Card>
      <Card title="Kontrol Siaran">
        <BroadcastControls product={product} state={state} onSend={send} />
      </Card>
      {extra}
      <Card title="Simulasi">{simulator}</Card>
      <Card title="Antrean">{queue}</Card>
      <Card title="Komentar Mencurigakan">
        <SuspiciousChatList items={flagged} onSend={send} onDismiss={dismissFlagged} />
      </Card>
      <Card title="Tes Suara Alert">
        <AlertSoundTest />
      </Card>
    </div>
  );
}
