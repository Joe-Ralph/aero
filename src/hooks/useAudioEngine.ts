import { useState, useCallback, useRef, useEffect } from 'react';
import Quiet from '@moxon6/quiet-js';
import { QUIET_PROFILE } from '../lib/audio/constants';

interface AudioEngineState {
  isReady: boolean;
  isTransmitting: boolean;
  isReceiving: boolean;
  error: string | null;
}

interface AudioEngine {
  state: AudioEngineState;
  initialize: (stream?: MediaStream) => Promise<void>;
  requestMicrophone: () => Promise<MediaStream>;
  transmit: (data: Uint8Array) => Promise<void>;
  startReceiving: (onChunk: (data: Uint8Array) => void) => void;
  stopReceiving: () => void;
}

export function useAudioEngine(): AudioEngine {
  const [state, setState] = useState<AudioEngineState>({
    isReady: false,
    isTransmitting: false,
    isReceiving: false,
    error: null,
  });
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const quietRef = useRef<typeof Quiet | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const transmitterRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const receiverRef = useRef<any>(null);
  const onChunkRef = useRef<((data: Uint8Array) => void) | null>(null);

  const requestMicrophone = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Keep stream active - don't stop it
      return stream;
    } catch (err) {
      throw new Error('Microphone access denied. Please enable microphone permissions in your browser settings.');
    }
  }, []);

  const initialize = useCallback(async (_stream?: MediaStream) => {
    try {
      setState(prev => ({ ...prev, error: null }));
      await Quiet.init();
      quietRef.current = Quiet;
      const profile = Quiet.getProfile(QUIET_PROFILE);
      transmitterRef.current = Quiet.createTransmitter(profile);
      receiverRef.current = Quiet.createReceiver(profile);
      setState(prev => ({ ...prev, isReady: true }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to initialize audio';
      setState(prev => ({ ...prev, error: errorMessage }));
      throw err;
    }
  }, []);

  const transmit = useCallback(async (data: Uint8Array) => {
    if (!quietRef.current || !transmitterRef.current) {
      throw new Error('Audio not initialized');
    }
    setState(prev => ({ ...prev, isTransmitting: true }));
    try {
      await new Promise<void>((resolve, reject) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        transmitterRef.current.transmit(data, () => {
          resolve();
        }, (err: Error) => {
          reject(err);
        });
      });
    } finally {
      setState(prev => ({ ...prev, isTransmitting: false }));
    }
  }, []);

  const startReceiving = useCallback((onChunk: (data: Uint8Array) => void) => {
    if (!quietRef.current || !receiverRef.current) {
      throw new Error('Audio not initialized');
    }
    onChunkRef.current = onChunk;
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    receiverRef.current.onReceive((payload: any) => {
      const data = new Uint8Array(payload);
      onChunkRef.current?.(data);
    });
    
    receiverRef.current.start();
    setState(prev => ({ ...prev, isReceiving: true }));
  }, []);

  const stopReceiving = useCallback(() => {
    if (receiverRef.current) {
      receiverRef.current.stop();
    }
    setState(prev => ({ ...prev, isReceiving: false }));
  }, []);

  useEffect(() => {
    return () => {
      if (receiverRef.current) {
        receiverRef.current.destroy();
      }
    };
  }, []);

  return {
    state,
    initialize,
    requestMicrophone,
    transmit,
    startReceiving,
    stopReceiving,
  };
}
