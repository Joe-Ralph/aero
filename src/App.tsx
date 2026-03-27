import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { Landing } from './components/Landing';
import { Sender } from './components/sender/Sender';
import { Receiver } from './components/receiver/Receiver';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingWrapper />} />
        <Route path="/send" element={<Sender />} />
        <Route path="/receive" element={<Receiver />} />
      </Routes>
    </BrowserRouter>
  );
}

function LandingWrapper() {
  const navigate = useNavigate();
  return (
    <Landing
      onSend={() => navigate('/send')}
      onReceive={() => navigate('/receive')}
    />
  );
}

export default App;
