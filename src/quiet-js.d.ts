declare module '@moxon6/quiet-js' {
  interface QuietProfile {
    name: string;
    chiselProfile: string;
    encoderSettings: string;
    decoderSettings: string;
  }

  interface Transmitter {
    transmit(data: Uint8Array, onSuccess: () => void, onError: (err: Error) => void): void;
    destroy(): void;
  }

  interface Receiver {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onReceive(callback: (payload: any) => void): void;
    start(): void;
    stop(): void;
    destroy(): void;
  }

  const Quiet: {
    init(): Promise<void>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getProfile(name: string): any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    createTransmitter(profile: any): Transmitter;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    createReceiver(profile: any): Receiver;
  };

  export default Quiet;
}
