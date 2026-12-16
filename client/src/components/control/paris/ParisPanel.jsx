import { PARIS } from '@shared/products.js';
import PanelLayout from '../common/PanelLayout.jsx';
import QueueList from './QueueList.jsx';
import SetupForm from './SetupForm.jsx';
import SimulatorPanel from './SimulatorPanel.jsx';

export default function ParisPanel(props) {
  const { state, send } = props;
  return (
    <PanelLayout
      {...props}
      product={PARIS}
      setup={<SetupForm key={JSON.stringify(state.setup)} setup={state.setup} onSend={send} />}
      simulator={<SimulatorPanel onSend={send} />}
      queue={<QueueList lanes={state.lanes} onSend={send} />}
    />
  );
}
