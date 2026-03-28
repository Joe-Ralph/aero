declare module '@moxon6/quiet-js' {
  class Quiet {
    constructor(audioContext: AudioContext, profile: object);
    init(): Promise<this>;
    transmit(options: { payload: string; clampFrame?: boolean }): Promise<void>;
    receive(onReceive: (payload: string) => void): void;
  }

  export default Quiet;
}

declare module '@moxon6/quiet-js/profiles' {
  const profiles: {
    [key: string]: object;
    audible: object;
    ultrasonic: object;
    'audible-7k-channel-0': object;
    'audible-7k-channel-1': object;
    'cable-64k': object;
    'hello-world': object;
    'ultrasonic-3600': object;
    'ultrasonic-whisper': object;
  };
  export default profiles;
}
