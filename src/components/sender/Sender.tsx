import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePicker } from './FilePicker';
import { TransferEstimate } from './TransferEstimate';
import { Transmitting } from './Transmitting';
import { useChunking } from '../../hooks/useChunking';
import { useProtocol } from '../../hooks/useProtocol';
import { useAudioEngine } from '../../hooks/useAudioEngine';

export function Sender() {
  const navigate = useNavigate();
  const [view, setView] = useState<'picker' | 'estimate' | 'transmitting'>('picker');
  const { state: chunkingState, processFile, reset: resetChunking } = useChunking();
  const { state: protocolState, sendFile, reset: resetProtocol, cancel, isTransmitting } = useProtocol();
  const { initialize, state: audioState } = useAudioEngine();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    await processFile(file);
    setView('estimate');
  };

  const handleStartTransfer = async () => {
    if (!chunkingState.metadata || !selectedFile) return;
    
    setView('transmitting');
    
    try {
      await initialize();
      await sendFile(chunkingState.chunks, chunkingState.metadata);
      
      if (protocolState.phase === 'cancelled') {
        handleCancel();
      }
    } catch (err) {
      console.error('Transfer failed:', err);
      setView('picker');
    }
  };

  const handleCancel = () => {
    cancel();
    setTimeout(() => {
      resetChunking();
      resetProtocol();
      setSelectedFile(null);
      setView('picker');
    }, 100);
  };

  const handleBack = () => {
    if (isTransmitting) return;
    resetChunking();
    resetProtocol();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-lg mx-auto">
        <button
          onClick={handleBack}
          disabled={isTransmitting}
          className={`
            mb-6 flex items-center gap-2 transition-all
            ${isTransmitting 
              ? 'text-slate-600 cursor-not-allowed' 
              : 'text-slate-400 hover:text-white'
            }
          `}
        >
          ← Back
        </button>

        {view === 'picker' && (
          <FilePicker onFileSelect={handleFileSelect} disabled={audioState.isTransmitting} />
        )}

        {view === 'estimate' && selectedFile && chunkingState.metadata && (
          <TransferEstimate
            filename={selectedFile.name}
            fileSize={selectedFile.size}
            onConfirm={handleStartTransfer}
            onCancel={handleCancel}
          />
        )}

        {view === 'transmitting' && selectedFile && (
          <Transmitting
            filename={selectedFile.name}
            progress={protocolState.progress}
            currentChunk={protocolState.currentChunk}
            totalChunks={protocolState.totalChunks}
            statusMessage={protocolState.statusMessage}
            onCancel={handleCancel}
            isCancelling={protocolState.phase === 'cancelled'}
          />
        )}
      </div>
    </div>
  );
}
