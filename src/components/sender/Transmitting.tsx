import { SoundwaveAnimation } from '../shared/SoundwaveAnimation';

interface TransmittingProps {
  filename: string;
  progress: number;
  currentChunk: number;
  totalChunks: number;
  statusMessage: string;
  onCancel: () => void;
}

export function Transmitting({ 
  filename, 
  progress, 
  currentChunk, 
  totalChunks,
  statusMessage,
  onCancel 
}: TransmittingProps) {
  return (
    <div className="text-center">
      <div className="mb-8">
        <SoundwaveAnimation isActive={true} className="h-24 justify-center" />
      </div>
      
      <h3 className="text-xl font-semibold text-white mb-2">Transmitting...</h3>
      <p className="text-slate-400 mb-2">{filename}</p>
      
      <div className="bg-slate-800/50 rounded-xl p-4 mb-6">
        <p className="text-cyan-400 font-medium mb-1">{statusMessage}</p>
        <p className="text-slate-500 text-sm">
          {totalChunks > 0 ? `Chunk ${currentChunk} of ${totalChunks}` : 'Preparing...'}
        </p>
      </div>

      <div className="w-full bg-slate-700 rounded-full h-3 mb-2 overflow-hidden">
        <div
          className="bg-gradient-to-r from-cyan-400 to-purple-500 h-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-slate-400 text-sm">{Math.round(progress)}% complete</p>

      <button
        onClick={onCancel}
        className="mt-8 py-2 px-6 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
      >
        Cancel
      </button>
    </div>
  );
}
