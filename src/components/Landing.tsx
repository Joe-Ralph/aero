import React from 'react';

interface LandingProps {
  onSend: () => void;
  onReceive: () => void;
}

export function Landing({ onSend, onReceive }: LandingProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 flex items-center justify-center">
            <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Aero</h1>
          <p className="text-slate-400">Transfer files using sound waves</p>
        </div>

        <div className="space-y-4">
          <button
            onClick={onSend}
            className="w-full py-4 px-6 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-semibold rounded-xl transition-all transform hover:scale-105 shadow-lg"
          >
            Send File
          </button>
          
          <button
            onClick={onReceive}
            className="w-full py-4 px-6 bg-slate-800/50 hover:bg-slate-700/50 border border-slate-600 text-white font-semibold rounded-xl transition-all transform hover:scale-105"
          >
            Receive File
          </button>
        </div>

        <p className="mt-8 text-xs text-slate-500">
          Works offline after loading - No internet required
        </p>
      </div>
    </div>
  );
}
