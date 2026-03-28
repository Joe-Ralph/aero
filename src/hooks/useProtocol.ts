import { useCallback, useState, useRef } from 'react';
import type { FileMetadata, FileChunk } from '../lib/protobuf/schema';
import { encodeMetadata, decodeMetadata, encodeChunk, decodeChunk, encodeChunkRequest, decodeChunkRequest, encodeEOF, isEOF } from '../lib/protobuf/schema';
import { useAudioEngine } from './useAudioEngine';
import { CHUNK_DELAY_MS, METADATA_REPEATS, METADATA_DELAY_MS } from '../lib/audio/constants';

interface ProtocolState {
  phase: 'idle' | 'sending-metadata' | 'sending-chunks' | 'sending-eof' | 'receiving-metadata' | 'receiving-chunks' | 'complete' | 'cancelled';
  progress: number;
  currentChunk: number;
  totalChunks: number;
  statusMessage: string;
  receivedChunks: Map<number, Uint8Array>;
  metadata: FileMetadata | null;
  error: string | null;
}

interface Protocol {
  state: ProtocolState;
  sendFile: (chunks: FileChunk[], metadata: FileMetadata) => Promise<void>;
  startReceiving: () => void;
  requestMissingChunks: (missingIds: number[]) => Promise<void>;
  reset: () => void;
  cancel: () => void;
  isTransmitting: boolean;
}

export function useProtocol(): Protocol {
  const { transmit, startReceiving, stopReceiving } = useAudioEngine();
  const [state, setState] = useState<ProtocolState>({
    phase: 'idle',
    progress: 0,
    currentChunk: 0,
    totalChunks: 0,
    statusMessage: 'Preparing...',
    receivedChunks: new Map(),
    metadata: null,
    error: null,
  });
  
  const cancelledRef = useRef(false);

  const isTransmitting = state.phase === 'sending-metadata' || 
                         state.phase === 'sending-chunks' || 
                         state.phase === 'sending-eof';

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    setState(prev => ({ ...prev, phase: 'cancelled', statusMessage: 'Cancelling...' }));
    stopReceiving();
  }, [stopReceiving]);

  const sendFile = useCallback(async (chunks: FileChunk[], metadata: FileMetadata) => {
    cancelledRef.current = false;
    
    setState(prev => ({ 
      ...prev, 
      phase: 'sending-metadata', 
      error: null,
      totalChunks: chunks.length,
      currentChunk: 0,
      statusMessage: `Sending file info (${METADATA_REPEATS} times)...`
    }));
    
    const encodedMeta = encodeMetadata(metadata);
    for (let i = 0; i < METADATA_REPEATS; i++) {
      if (cancelledRef.current) return;
      
      setState(prev => ({ 
        ...prev, 
        statusMessage: `Sending file info (${i + 1}/${METADATA_REPEATS})...`
      }));
      await transmit(encodedMeta);
      await new Promise(r => setTimeout(r, METADATA_DELAY_MS));
    }

    if (cancelledRef.current) return;

    setState(prev => ({ 
      ...prev, 
      phase: 'sending-chunks',
      statusMessage: 'Sending file data...'
    }));
    
    for (let i = 0; i < chunks.length; i++) {
      if (cancelledRef.current) return;
      
      const chunk = chunks[i];
      const encoded = encodeChunk(chunk);
      
      try {
        await transmit(encoded);
      } catch (err) {
        console.error('Transmit error:', err);
      }
      
      // Yield to UI thread between chunks
      await new Promise(r => setTimeout(r, 0));
      
      setState(prev => ({
        ...prev,
        progress: ((i + 1) / chunks.length) * 100,
        currentChunk: i + 1,
        statusMessage: `Sending chunk ${i + 1} of ${chunks.length}...`,
      }));
      
      await new Promise(r => setTimeout(r, CHUNK_DELAY_MS));
    }

    if (cancelledRef.current) return;

    setState(prev => ({ 
      ...prev, 
      phase: 'sending-eof',
      statusMessage: 'Finalizing transfer...'
    }));

    const eof = encodeEOF();
    await transmit(eof);

    if (cancelledRef.current) return;

    setState(prev => ({ 
      ...prev, 
      phase: 'complete', 
      progress: 100,
      statusMessage: 'Transfer complete!'
    }));
  }, [transmit]);

  const handleReceivedChunk = useCallback((data: Uint8Array) => {
    if (isEOF(data)) {
      setState(prev => ({ ...prev, phase: 'complete' }));
      return;
    }

    const chunkReq = decodeChunkRequest(data);
    if (chunkReq) {
      return;
    }

    const meta = decodeMetadata(data);
    if (meta && state.phase !== 'receiving-chunks') {
      setState(prev => ({
        ...prev,
        phase: 'receiving-chunks',
        metadata: meta,
        receivedChunks: new Map(),
        progress: 0,
      }));
      return;
    }

    const chunk = decodeChunk(data);
    if (chunk) {
      setState(prev => {
        const newChunks = new Map(prev.receivedChunks);
        if (!newChunks.has(chunk.chunk_id)) {
          newChunks.set(chunk.chunk_id, chunk.payload);
          const progress = prev.metadata 
            ? (newChunks.size / prev.metadata.total_chunks) * 100 
            : 0;
          return { ...prev, receivedChunks: newChunks, progress };
        }
        return prev;
      });
    }
  }, [state.phase]);

  const startReceivingHandler = useCallback(() => {
    setState(prev => ({
      ...prev,
      phase: 'receiving-metadata',
      receivedChunks: new Map(),
      metadata: null,
      progress: 0,
      error: null,
    }));
    startReceiving(handleReceivedChunk);
  }, [startReceiving, handleReceivedChunk]);

  const requestMissingChunks = useCallback(async (missingIds: number[]) => {
    const request = { missing_chunk_ids: missingIds };
    const encoded = encodeChunkRequest(request);
    await transmit(encoded);
  }, [transmit]);

  const reset = useCallback(() => {
    stopReceiving();
    setState({
      phase: 'idle',
      progress: 0,
      currentChunk: 0,
      totalChunks: 0,
      statusMessage: 'Preparing...',
      receivedChunks: new Map(),
      metadata: null,
      error: null,
    });
  }, [stopReceiving]);

  return {
    state,
    sendFile,
    startReceiving: startReceivingHandler,
    requestMissingChunks,
    reset,
    cancel,
    isTransmitting,
  };
}
