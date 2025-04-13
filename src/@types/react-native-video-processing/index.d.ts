declare module 'react-native-video-processing' {
  export interface ProcessingOptions {
    width?: number;
    height?: number;
    bitrateMultiplier?: number;
    minimumBitrate?: number;
    removeAudio?: boolean;
    saveToCameraRoll?: boolean;
  }

  export class ProcessingManager {
    static compress(source: string, options?: ProcessingOptions): Promise<string>;
  }
}
