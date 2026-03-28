import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { Landing } from './components/Landing';
import { Sender } from './components/sender/Sender';
import { Receiver } from './components/receiver/Receiver';

import { AudioProvider } from './contexts/AudioContext';

function App() {
  return (
    <AudioProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingWrapper />} />
          <Route path="/send" element={<Sender />} />
          <Route path="/receive" element={<Receiver />} />
        </Routes>
      </BrowserRouter>
    </AudioProvider>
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
