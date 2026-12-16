import { DINAPOS } from '@shared/products.js';
import Card from '../common/Card.jsx';
import PanelLayout from '../common/PanelLayout.jsx';
import DinaposQueue from './DinaposQueue.jsx';
import DinaposSetup from './DinaposSetup.jsx';
import DinaposSimulator from './DinaposSimulator.jsx';
import DiningSettings from './DiningSettings.jsx';

export default function DinaposPanel(props) {
  const { state, send } = props;
  return (
    <PanelLayout
      {...props}
      product={DINAPOS}
      setup={<DinaposSetup key={JSON.stringify(state.setup)} state={state} onSend={send} />}
      extra={
        <Card title="Menu dan Dine-in">
          <DiningSettings state={state} onSend={send} />
        </Card>
      }
      simulator={<DinaposSimulator menu={state.menu} onSend={send} />}
      queue={<DinaposQueue state={state} onSend={send} />}
    />
  );
}
