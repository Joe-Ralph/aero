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
  
  const quietRef = useRef<Quiet | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const requestMicrophone = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      return stream;
    } catch (err) {
      throw new Error('Microphone access denied. Please enable microphone permissions in your browser settings.');
    }
  }, []);

  const initialize = useCallback(async (stream?: MediaStream) => {
    try {
      setState(prev => ({ ...prev, error: null }));
      
      audioContextRef.current = new AudioContext();
      
      // Resume audio context if suspended (browser requirement)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }
      
      const profile = QUIET_PROFILE;
      
      quietRef.current = new Quiet(audioContextRef.current, profile);
      await quietRef.current.init();
      
      if (stream) {
        streamRef.current = stream;
      }
      
      setState(prev => ({ ...prev, isReady: true }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to initialize audio';
      console.error('Audio init error:', errorMessage);
      setState(prev => ({ ...prev, error: errorMessage }));
      throw err;
    }
  }, []);

  const transmit = useCallback(async (data: Uint8Array) => {
    if (!quietRef.current || !audioContextRef.current) {
      throw new Error('Audio not initialized');
    }
    
    // Ensure audio context is running
    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }
    
    setState(prev => ({ ...prev, isTransmitting: true }));
    try {
      const payload = new TextDecoder().decode(data);
      await quietRef.current.transmit({ payload, clampFrame: false });
    } catch (err) {
      console.error('Transmit error:', err);
      throw err;
    } finally {
      setState(prev => ({ ...prev, isTransmitting: false }));
    }
  }, []);

  const startReceiving = useCallback((onChunk: (data: Uint8Array) => void) => {
    if (!quietRef.current) {
      throw new Error('Audio not initialized');
    }
    
    quietRef.current.receive((payload: string) => {
      const data = new TextEncoder().encode(payload);
      onChunk(data);
    });
    
    setState(prev => ({ ...prev, isReceiving: true }));
  }, []);

  const stopReceiving = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setState(prev => ({ ...prev, isReceiving: false }));
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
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
