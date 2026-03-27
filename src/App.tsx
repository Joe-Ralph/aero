import React, { useState } from 'react';
import { Landing } from './components/Landing';
import { Sender } from './components/sender/Sender';
import { Receiver } from './components/receiver/Receiver';

type AppView = 'landing' | 'send' | 'receive';

function App() {
  const [view, setView] = useState<AppView>('landing');

  return (
    <>
      {view === 'landing' && (
        <Landing
          onSend={() => setView('send')}
          onReceive={() => setView('receive')}
        />
      )}
      {view === 'send' && <Sender />}
      {view === 'receive' && <Receiver />}
    </>
  );
}

export default App;
