declare module '@moxon6/quiet-js' {
  class Quiet {
    constructor(audioContext: AudioContext, profile: string);
    init(): Promise<this>;
    transmit(options: { payload: string; clampFrame?: boolean }): Promise<void>;
    receive(onReceive: (payload: string) => void): void;
  }

  export default Quiet;
}
