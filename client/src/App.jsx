import { Navigate, Route, Routes } from 'react-router';
import ControlView from './pages/ControlView.jsx';
import StageView from './pages/StageView.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/stage" element={<StageView />} />
      <Route path="/control" element={<ControlView />} />
      <Route path="*" element={<Navigate to="/control" replace />} />
    </Routes>
  );
}
