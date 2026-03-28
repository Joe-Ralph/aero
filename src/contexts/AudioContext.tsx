import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import Quiet from '@moxon6/quiet-js';
import profiles from '@moxon6/quiet-js/profiles';
import { QUIET_PROFILE_NAME } from '../lib/audio/constants';

const PROFILE = profiles[QUIET_PROFILE_NAME];

interface AudioEngineState {
  isReady: boolean;
  isTransmitting: boolean;
  isReceiving: boolean;
  error: string | null;
}

interface AudioEngineContextType {
  state: AudioEngineState;
  initialize: (stream?: MediaStream) => Promise<void>;
  requestMicrophone: () => Promise<MediaStream>;
  transmit: (data: Uint8Array) => Promise<void>;
  startReceiving: (onChunk: (data: Uint8Array) => void) => void;
  stopReceiving: () => void;
}

const AudioEngineContext = createContext<AudioEngineContextType | null>(null);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AudioEngineState>({
    isReady: false,
    isTransmitting: false,
    isReceiving: false,
    error: null,
  });
  
  const quietRef = useRef<Quiet | null>(null);
  const audioContextInternalRef = useRef<AudioContext | null>(null);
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
      
      // Use setTimeout to ensure UI doesn't block
      await new Promise(resolve => setTimeout(resolve, 0));
      
      // Only create a new AudioContext if one doesn't exist
      if (!audioContextInternalRef.current) {
        audioContextInternalRef.current = new window.AudioContext();
      }
      
      const ctx = audioContextInternalRef.current;
      console.log('AudioContext state:', ctx.state);
      
      // Resume audio context if suspended (browser requirement)
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      
      console.log('Using profile:', QUIET_PROFILE_NAME);
      const profile = PROFILE;
      
      if (!quietRef.current) {
        console.log('Creating Quiet with profile...');
        quietRef.current = new Quiet(ctx, profile);
        console.log('Calling Quiet.init()...');
        await quietRef.current.init();
        console.log('Quiet initialized successfully');
      }
      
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
    if (!quietRef.current || !audioContextInternalRef.current) {
      throw new Error('Audio not initialized');
    }
    
    // Ensure audio context is running
    if (audioContextInternalRef.current.state === 'suspended') {
      await audioContextInternalRef.current.resume();
    }
    
    setState(prev => ({ ...prev, isTransmitting: true }));
    try {
      const payload = new TextDecoder().decode(data);
      
      // Yield to UI before transmitting
      await new Promise(resolve => setTimeout(resolve, 0));
      
      // Use setTimeout to run in next event loop tick
      await new Promise<void>((resolve, reject) => {
        try {
          const result = quietRef.current?.transmit({ payload, clampFrame: false });
          if (result && typeof result.then === 'function') {
            result.then(() => resolve()).catch(reject);
          } else {
            resolve();
          }
        } catch (e) {
          reject(e);
        }
      });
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
    
    console.log('Starting receiver...');
    
    quietRef.current.receive((payload: string) => {
      console.log('Received payload:', payload);
      const data = new TextEncoder().encode(payload);
      onChunk(data);
    });
    
    console.log('Receiver started, waiting for data...');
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
      if (audioContextInternalRef.current) {
        audioContextInternalRef.current.close();
      }
    };
  }, []);

  return (
    <AudioEngineContext.Provider value={{
      state,
      initialize,
      requestMicrophone,
      transmit,
      startReceiving,
      stopReceiving,
    }}>
      {children}
    </AudioEngineContext.Provider>
  );
};

export const useAudioContext = () => {
  const context = useContext(AudioEngineContext);
  if (!context) {
    throw new Error('useAudioContext must be used within an AudioProvider');
  }
  return context;
};
