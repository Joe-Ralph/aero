import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PermissionModal } from './PermissionModal';
import { SoundwaveAnimation } from '../shared/SoundwaveAnimation';
import { useAudioEngine } from '../../hooks/useAudioEngine';
import type { FileMetadata } from '../../lib/protobuf/schema';
import { decodeMetadata, decodeChunk, isEOF, encodeChunkRequest } from '../../lib/protobuf/schema';

type ReceiverView = 'permission' | 'listening' | 'receiving' | 'complete' | 'error';

export function Receiver() {
  const navigate = useNavigate();
  const [view, setView] = useState<ReceiverView>('permission');
  const [error, setError] = useState<string | null>(null);
  const [missingChunks, setMissingChunks] = useState<number[]>([]);
  
  const { initialize, requestMicrophone, transmit, startReceiving, stopReceiving } = useAudioEngine();
  const [receivedChunks, setReceivedChunks] = useState<Map<number, Uint8Array>>(new Map());
  const [metadata, setMetadata] = useState<FileMetadata | null>(null);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);

  const handleGrantPermission = async () => {
    try {
      const stream = await requestMicrophone();
      setMicStream(stream);
      await initialize(stream);
      setView('listening');
      startReceiving(handleReceivedData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to access microphone');
      setView('error');
    }
  };

  const handleReceivedData = useCallback(async (data: Uint8Array) => {
    console.log('handleReceivedData called with', data.length, 'bytes');
    
    if (isEOF(data)) {
      console.log('EOF received');
      setView('complete');
      return;
    }

    const meta = decodeMetadata(data);
    if (meta && !metadata) {
      console.log('Metadata received:', meta);
      setMetadata(meta);
      setView('receiving');
      return;
    }

    const chunk = decodeChunk(data);
    if (chunk) {
      console.log('Chunk received:', chunk.chunk_id, 'payload length:', chunk.payload.length);
      setReceivedChunks(prev => {
        if (prev.has(chunk.chunk_id)) return prev;
        const newChunks = new Map(prev);
        newChunks.set(chunk.chunk_id, chunk.payload);
        
        if (metadata && newChunks.size === metadata.total_chunks) {
          handleComplete(newChunks);
        }
        
        return newChunks;
      });
    } else {
      console.log('Could not decode chunk, data:', new TextDecoder().decode(data).slice(0, 50));
    }
  }, [metadata]);

  const handleComplete = async (chunks: Map<number, Uint8Array>) => {
    if (!metadata) return;
    
    const allBytes: number[] = [];
    for (let i = 0; i < metadata.total_chunks; i++) {
      const chunk = chunks.get(i);
      if (chunk) {
        allBytes.push(...chunk);
      }
    }
    
    const blob = new Blob([new Uint8Array(allBytes)], { type: metadata.mime_type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = metadata.filename;
    a.click();
    URL.revokeObjectURL(url);
    
    setView('complete');
  };

  const requestMissingChunks = async () => {
    if (!metadata) return;
    
    const missing: number[] = [];
    for (let i = 0; i < metadata.total_chunks; i++) {
      if (!receivedChunks.has(i)) {
        missing.push(i);
      }
    }
    
    if (missing.length > 0) {
      const request = { missing_chunk_ids: missing };
      const encoded = encodeChunkRequest(request);
      await transmit(encoded);
      setMissingChunks(missing);
    }
  };

  const progress = metadata ? (receivedChunks.size / metadata.total_chunks) * 100 : 0;

  const handleBack = () => {
    stopReceiving();
    if (micStream) {
      micStream.getTracks().forEach(track => track.stop());
      setMicStream(null);
    }
    setView('permission');
    setReceivedChunks(new Map());
    setMetadata(null);
    setMissingChunks([]);
    setError(null);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      <div className="max-w-lg mx-auto">
        {view !== 'permission' && (
          <button
            onClick={handleBack}
            className="mb-6 text-slate-400 hover:text-white flex items-center gap-2"
          >
            ← Back
          </button>
        )}

        {view === 'permission' && (
          <PermissionModal
            onGrant={handleGrantPermission}
            onCancel={handleBack}
          />
        )}

        {view === 'error' && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h3 className="text-xl font-semibold text-red-400 mb-2">Microphone Access Denied</h3>
            <p className="text-slate-400 text-sm mb-4">
              {error || 'Please enable microphone access in your browser settings to receive files.'}
            </p>
            <button
              onClick={() => setView('permission')}
              className="py-2 px-6 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg"
            >
              Try Again
            </button>
          </div>
        )}

        {view === 'listening' && (
          <div className="text-center py-12">
            <div className="mb-8">
              <SoundwaveAnimation isActive={true} className="h-24 justify-center" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">Listening...</h3>
            <p className="text-slate-400">
              Make sure the sending device is nearby and in a quiet environment
            </p>
          </div>
        )}

        {view === 'receiving' && metadata && (
          <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700">
            <h3 className="text-xl font-semibold text-white mb-4">Receiving File</h3>
            
            <div className="mb-4">
              <p className="text-slate-400 text-sm">Filename</p>
              <p className="text-white font-medium truncate">{metadata.filename}</p>
            </div>
            
            <div className="mb-4">
              <p className="text-slate-400 text-sm">Size</p>
              <p className="text-white">{(metadata.file_size / 1024).toFixed(1)} KB</p>
            </div>

            <div className="mb-6">
              <div className="flex justify-between text-slate-400 text-sm mb-2">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-purple-400 to-cyan-500 h-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {missingChunks.length > 0 && (
              <button
                onClick={requestMissingChunks}
                className="w-full py-2 px-4 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 rounded-lg text-sm"
              >
                Request Missing Chunks ({missingChunks.length})
              </button>
            )}
          </div>
        )}

        {view === 'complete' && metadata && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">✅</div>
            <h3 className="text-xl font-semibold text-white mb-2">File Received!</h3>
            <p className="text-slate-400 mb-4">{metadata.filename}</p>
            <p className="text-slate-500 text-sm">
              Download started automatically
            </p>
            <button
              onClick={handleBack}
              className="mt-6 py-2 px-6 bg-purple-500 hover:bg-purple-400 text-white rounded-lg"
            >
              Receive Another File
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
