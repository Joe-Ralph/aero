import { useCallback, useState } from 'react';
import { CHUNK_SIZE } from '../lib/audio/constants';
import type { FileChunk } from '../lib/protobuf/schema';

interface ChunkingState {
  isProcessing: boolean;
  totalChunks: number;
  chunks: FileChunk[];
  metadata: {
    filename: string;
    file_size: number;
    mime_type: string;
    total_chunks: number;
  } | null;
}

interface ChunkingEngine {
  state: ChunkingState;
  processFile: (file: File) => Promise<void>;
  getChunk: (index: number) => FileChunk | undefined;
  reset: () => void;
}

export function useChunking(): ChunkingEngine {
  const [state, setState] = useState<ChunkingState>({
    isProcessing: false,
    totalChunks: 0,
    chunks: [],
    metadata: null,
  });

  const processFile = useCallback(async (file: File) => {
    setState(prev => ({ ...prev, isProcessing: true }));
    
    try {
      const buffer = await file.arrayBuffer();
      const data = new Uint8Array(buffer);
      const totalChunks = Math.ceil(data.length / CHUNK_SIZE);
      
      const chunks: FileChunk[] = [];
      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, data.length);
        chunks.push({
          chunk_id: i,
          payload: data.slice(start, end),
        });
      }

      setState({
        isProcessing: false,
        totalChunks,
        chunks,
        metadata: {
          filename: file.name,
          file_size: file.size,
          mime_type: file.type || 'application/octet-stream',
          total_chunks: totalChunks,
        },
      });
    } catch (err) {
      setState(prev => ({ ...prev, isProcessing: false }));
      throw err;
    }
  }, []);

  const getChunk = useCallback((index: number): FileChunk | undefined => {
    return state.chunks[index];
  }, [state.chunks]);

  const reset = useCallback(() => {
    setState({
      isProcessing: false,
      totalChunks: 0,
      chunks: [],
      metadata: null,
    });
  }, []);

  return {
    state,
    processFile,
    getChunk,
    reset,
  };
}

export function calculateTransferTime(fileSizeBytes: number): { minSeconds: number; maxSeconds: number } {
  const bits = fileSizeBytes * 8;
  return {
    minSeconds: bits / 3000,
    maxSeconds: bits / 1000,
  };
}
