import { SoundwaveAnimation } from '../shared/SoundwaveAnimation';

interface TransmittingProps {
  filename: string;
  progress: number;
  currentChunk: number;
  totalChunks: number;
  statusMessage: string;
  onCancel: () => void;
  isCancelling?: boolean;
}

export function Transmitting({ 
  filename, 
  progress, 
  currentChunk, 
  totalChunks,
  statusMessage,
  onCancel,
  isCancelling = false
}: TransmittingProps) {
  return (
    <div className="text-center">
      <div className="mb-8">
        <SoundwaveAnimation 
          isActive={!isCancelling} 
          className="h-24 justify-center" 
          isError={isCancelling}
        />
      </div>
      
      <h3 className="text-xl font-semibold text-white mb-2">
        {isCancelling ? 'Cancelling...' : 'Transmitting...'}
      </h3>
      <p className="text-slate-400 mb-2">{filename}</p>
      
      <div className={`rounded-xl p-4 mb-6 ${isCancelling ? 'bg-red-900/30 border border-red-500/50' : 'bg-slate-800/50'}`}>
        <p className={`font-medium mb-1 ${isCancelling ? 'text-red-400' : 'text-cyan-400'}`}>
          {statusMessage}
        </p>
        <p className="text-slate-500 text-sm">
          {totalChunks > 0 ? `Chunk ${currentChunk} of ${totalChunks}` : 'Preparing...'}
        </p>
      </div>

      <div className="w-full bg-slate-700 rounded-full h-3 mb-2 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            isCancelling 
              ? 'bg-gradient-to-r from-red-500 to-red-400' 
              : 'bg-gradient-to-r from-cyan-400 to-purple-500'
          }`}
          style={{ width: isCancelling ? '100%' : `${progress}%` }}
        />
      </div>
      <p className="text-slate-400 text-sm">
        {isCancelling ? 'Stopping...' : `${Math.round(progress)}% complete`}
      </p>

      {!isCancelling && (
        <button
          onClick={onCancel}
          className="mt-8 py-2 px-6 bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors"
        >
          Cancel
        </button>
      )}
    </div>
  );
}
