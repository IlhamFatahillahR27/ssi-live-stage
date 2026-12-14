import AlertSoundTest from '../components/control/AlertSoundTest.jsx';
import AlertList from '../components/control/AlertList.jsx';
import BroadcastControls from '../components/control/BroadcastControls.jsx';
import ConnectionStatus from '../components/control/ConnectionStatus.jsx';
import QueueList from '../components/control/QueueList.jsx';
import SetupForm from '../components/control/SetupForm.jsx';
import TikTokConnect from '../components/control/TikTokConnect.jsx';
import SuspiciousChatList from '../components/control/SuspiciousChatList.jsx';
import StageShortcuts from '../components/control/StageShortcuts.jsx';
import SimulatorPanel from '../components/control/SimulatorPanel.jsx';
import { useControlSocket } from '../components/control/useControlSocket.js';

function Card({ title, children }) {
  return (
    <section className="rounded-lg border border-slate-700 bg-slate-900 p-4">
      <h2 className="mb-3 text-base font-semibold text-yellow-300">{title}</h2>
      {children}
    </section>
  );
}

export default function ControlView() {
  const { state, linked, alerts, dismissAlert, flagged, dismissFlagged, send } = useControlSocket();

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-slate-100">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">PARIS Panel Kontrol</h1>
        <ConnectionStatus linked={linked} connection={state?.connection} />
      </header>

      <AlertList alerts={alerts} onDismiss={dismissAlert} />

      {state ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Card title="Buka Stage (tab baru)">
            <StageShortcuts />
          </Card>
          <Card title="Setup">
            <SetupForm key={JSON.stringify(state.setup)} setup={state.setup} onSend={send} />
          </Card>
          <Card title="Koneksi TikTok">
            <TikTokConnect setup={state.setup} connection={state.connection} onSend={send} />
          </Card>
          <Card title="Kontrol Siaran">
            <BroadcastControls state={state} onSend={send} />
          </Card>
          <Card title="Simulasi">
            <SimulatorPanel onSend={send} />
          </Card>
          <Card title="Antrean">
            <QueueList lanes={state.lanes} onSend={send} />
          </Card>
          <Card title="Komentar Mencurigakan">
            <SuspiciousChatList items={flagged} onSend={send} onDismiss={dismissFlagged} />
          </Card>
          <Card title="Tes Suara Alert">
            <AlertSoundTest />
          </Card>
        </div>
      ) : (
        <p className="text-slate-400">{linked ? 'Menunggu state dari server...' : 'Menyambung ke server...'}</p>
      )}
    </main>
  );
}
