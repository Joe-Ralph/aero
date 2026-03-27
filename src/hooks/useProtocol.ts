import { useCallback, useRef, useState } from 'react';
import { FileMetadata, FileChunk, encodeMetadata, decodeMetadata, encodeChunk, decodeChunk, encodeChunkRequest, decodeChunkRequest, encodeEOF, isEOF } from '../lib/protobuf/schema';
import { useAudioEngine } from './useAudioEngine';
import { CHUNK_DELAY_MS, METADATA_REPEATS, METADATA_DELAY_MS, MAX_RETRY_ATTEMPTS } from '../lib/audio/constants';

interface ProtocolState {
  phase: 'idle' | 'sending-metadata' | 'sending-chunks' | 'receiving-metadata' | 'receiving-chunks' | 'complete';
  progress: number;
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
}

export function useProtocol(): Protocol {
  const { transmit, startReceiving, stopReceiving } = useAudioEngine();
  const [state, setState] = useState<ProtocolState>({
    phase: 'idle',
    progress: 0,
    receivedChunks: new Map(),
    metadata: null,
    error: null,
  });
  
  const missingChunksRef = useRef<Set<number>>(new Set());
  const retryCountRef = useRef<Map<number, number>>(new Map());
  const handleReceivedChunkRef = useRef<((data: Uint8Array) => void) | null>(null);

  const sendFile = useCallback(async (chunks: FileChunk[], metadata: FileMetadata) => {
    setState(prev => ({ ...prev, phase: 'sending-metadata', error: null }));
    
    const encodedMeta = encodeMetadata(metadata);
    for (let i = 0; i < METADATA_REPEATS; i++) {
      await transmit(encodedMeta);
      await new Promise(r => setTimeout(r, METADATA_DELAY_MS));
    }

    setState(prev => ({ ...prev, phase: 'sending-chunks' }));
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const encoded = encodeChunk(chunk);
      await transmit(encoded);
      
      setState(prev => ({
        ...prev,
        progress: ((i + 1) / chunks.length) * 100,
      }));
      
      await new Promise(r => setTimeout(r, CHUNK_DELAY_MS));
    }

    const eof = encodeEOF();
    await transmit(eof);

    setState(prev => ({ ...prev, phase: 'complete', progress: 100 }));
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
      receivedChunks: new Map(),
      metadata: null,
      error: null,
    });
    missingChunksRef.current.clear();
    retryCountRef.current.clear();
  }, [stopReceiving]);

  return {
    state,
    sendFile,
    startReceiving: startReceivingHandler,
    requestMissingChunks,
    reset,
  };
}
