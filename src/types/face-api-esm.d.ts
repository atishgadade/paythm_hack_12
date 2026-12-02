export interface FaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FaceDetectionResult {
  detection: {
    box: FaceBox;
    score: number;
  };
  descriptor: Float32Array;
}

export interface FaceNetLoader {
  isLoaded: boolean;
  loadFromUri: (uri: string) => Promise<void>;
}

export interface DetectSingleFaceChain {
  withFaceLandmarks: (useTiny?: boolean) => {
    withFaceDescriptor: () => Promise<FaceDetectionResult | undefined>;
  };
}

export interface FaceApiEsmModule {
  nets: {
    tinyFaceDetector: FaceNetLoader;
    faceLandmark68Net: FaceNetLoader;
    faceRecognitionNet: FaceNetLoader;
  };
  TinyFaceDetectorOptions: new (options?: {
    inputSize?: number;
    scoreThreshold?: number;
  }) => unknown;
  detectSingleFace: (
    input: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement,
    options?: unknown,
  ) => DetectSingleFaceChain;
  euclideanDistance: (a: Float32Array | number[], b: Float32Array | number[]) => number;
}

declare module "@vladmandic/face-api/dist/face-api.esm.js" {
  const api: FaceApiEsmModule;
  export const nets: FaceApiEsmModule["nets"];
  export const TinyFaceDetectorOptions: FaceApiEsmModule["TinyFaceDetectorOptions"];
  export const detectSingleFace: FaceApiEsmModule["detectSingleFace"];
  export const euclideanDistance: FaceApiEsmModule["euclideanDistance"];
  export default api;
}
