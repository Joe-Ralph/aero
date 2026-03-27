import React from 'react';
import { calculateTransferTime } from '../../hooks/useChunking';

interface TransferEstimateProps {
  filename: string;
  fileSize: number;
  onConfirm: () => void;
  onCancel: () => void;
}

function formatTime(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}-${Math.ceil(seconds / 60)} minutes`;
  return `${Math.floor(seconds / 3600)}-${Math.ceil(seconds / 3600)} hours`;
}

export function TransferEstimate({ filename, fileSize, onConfirm, onCancel }: TransferEstimateProps) {
  const { minSeconds, maxSeconds } = calculateTransferTime(fileSize);
  const isLongTransfer = maxSeconds > 300;

  return (
    <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700">
      <h3 className="text-xl font-semibold text-white mb-4">Transfer Details</h3>
      
      <div className="space-y-3 mb-6">
        <div className="flex justify-between text-slate-300">
          <span>File:</span>
          <span className="text-white font-medium truncate ml-4 max-w-[200px]">{filename}</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>Size:</span>
          <span className="text-white">{(fileSize / 1024).toFixed(1)} KB</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>Estimated time:</span>
          <span className="text-cyan-400 font-medium">
            {formatTime(minSeconds)} - {formatTime(maxSeconds)}
          </span>
        </div>
      </div>

      {isLongTransfer && (
        <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
          <p className="text-amber-400 text-sm">
            ⚠️ Large file detected. Transfer may take several minutes. Keep devices close and in a quiet environment.
          </p>
        </div>
      )}

      <div className="flex gap-4">
        <button
          onClick={onCancel}
          className="flex-1 py-3 px-4 bg-slate-700 hover:bg-slate-600 text-white font-medium rounded-xl transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="flex-1 py-3 px-4 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-medium rounded-xl transition-all"
        >
          Start Transfer
        </button>
      </div>
    </div>
  );
}
