import type { FaceApiEsmModule, FaceBox } from "@/types/face-api-esm";
import type { CustomerFaceProfile } from "./faceStorage";

export const DEFAULT_FACE_MATCH_THRESHOLD = 0.5;
export const LOCAL_MODELS_URI = "/models";
export const CDN_MODELS_URI = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model";

export interface ModelLoadProgress {
  stage: string;
  percent: number;
  source: "local" | "cdn";
}

export interface LiveFaceDetection {
  descriptor: Float32Array;
  box: FaceBox;
  score: number;
}

export interface FaceMatchResult {
  profile: CustomerFaceProfile;
  distance: number;
  confidencePercent: number;
}

let cachedFaceApi: FaceApiEsmModule | null = null;
let loadedModelsPromise: Promise<FaceApiEsmModule> | null = null;

export function euclideanDistance(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return Number.POSITIVE_INFINITY;
  let sum = 0;
  for (let i = 0; i < len; i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export function findBestFaceMatch(
  liveDescriptor: ArrayLike<number>,
  profiles: CustomerFaceProfile[],
  threshold = DEFAULT_FACE_MATCH_THRESHOLD,
): FaceMatchResult | null {
  if (profiles.length === 0 || liveDescriptor.length !== 128) {
    return null;
  }

  let bestProfile: CustomerFaceProfile | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const profile of profiles) {
    if (profile.descriptor.length !== 128) continue;
    const dist = euclideanDistance(liveDescriptor, profile.descriptor);
    if (dist < bestDistance) {
      bestDistance = dist;
      bestProfile = profile;
    }
  }

  if (!bestProfile || bestDistance > threshold) {
    return null;
  }

  const normalizedConfidence = Math.max(
    50,
    Math.min(99, Math.round((1 - bestDistance) * 100)),
  );

  return {
    profile: bestProfile,
    distance: Math.round(bestDistance * 1000) / 1000,
    confidencePercent: normalizedConfidence,
  };
}

async function resolveModelBaseUri(): Promise<{ uri: string; source: "local" | "cdn" }> {
  try {
    const res = await fetch(`${LOCAL_MODELS_URI}/tiny_face_detector_model-weights_manifest.json`, {
      method: "GET",
      cache: "force-cache",
    });
    const contentType = res.headers.get("content-type") ?? "";
    if (res.ok && contentType.includes("json")) {
      const json: unknown = await res.json();
      if (Array.isArray(json) && json.length > 0) {
        return { uri: LOCAL_MODELS_URI, source: "local" };
      }
    }
  } catch {
    // Fall back silently to jsDelivr CDN when local models are not bundled.
  }
  return { uri: CDN_MODELS_URI, source: "cdn" };
}

export async function loadFaceApiModule(): Promise<FaceApiEsmModule> {
  if (typeof window === "undefined") {
    throw new Error("Face recognition runs only in the browser.");
  }
  if (cachedFaceApi) return cachedFaceApi;

  const mod = await import("@vladmandic/face-api/dist/face-api.esm.js");
  const resolved = (mod.nets ? mod : mod.default) as FaceApiEsmModule;
  cachedFaceApi = resolved;
  return resolved;
}

export async function loadFaceModels(
  onProgress?: (progress: ModelLoadProgress) => void,
): Promise<FaceApiEsmModule> {
  if (cachedFaceApi) {
    const { tinyFaceDetector, faceLandmark68Net, faceRecognitionNet } = cachedFaceApi.nets;
    if (tinyFaceDetector.isLoaded && faceLandmark68Net.isLoaded && faceRecognitionNet.isLoaded) {
      return cachedFaceApi;
    }
  }

  if (loadedModelsPromise) {
    return loadedModelsPromise;
  }

  loadedModelsPromise = (async () => {
    const faceapi = await loadFaceApiModule();
    const { uri, source } = await resolveModelBaseUri();

    onProgress?.({ stage: "Loading face detector model...", percent: 15, source });
    if (!faceapi.nets.tinyFaceDetector.isLoaded) {
      await faceapi.nets.tinyFaceDetector.loadFromUri(uri);
    }

    onProgress?.({ stage: "Loading facial landmark model...", percent: 50, source });
    if (!faceapi.nets.faceLandmark68Net.isLoaded) {
      await faceapi.nets.faceLandmark68Net.loadFromUri(uri);
    }

    onProgress?.({ stage: "Loading 128-D recognition model...", percent: 80, source });
    if (!faceapi.nets.faceRecognitionNet.isLoaded) {
      await faceapi.nets.faceRecognitionNet.loadFromUri(uri);
    }

    onProgress?.({ stage: "Face AI models ready", percent: 100, source });
    return faceapi;
  })().catch((err: unknown) => {
    loadedModelsPromise = null;
    throw err;
  });

  return loadedModelsPromise;
}

export async function detectSingleFaceDescriptor(
  video: HTMLVideoElement,
  scoreThreshold = 0.55,
): Promise<LiveFaceDetection | null> {
  if (
    typeof window === "undefined" ||
    video.readyState < 2 ||
    video.videoWidth === 0 ||
    video.videoHeight === 0
  ) {
    return null;
  }

  const faceapi = await loadFaceModels();
  const options = new faceapi.TinyFaceDetectorOptions({
    inputSize: 320,
    scoreThreshold,
  });

  const result = await faceapi
    .detectSingleFace(video, options)
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!result) return null;

  return {
    descriptor: result.descriptor,
    box: {
      x: result.detection.box.x,
      y: result.detection.box.y,
      width: result.detection.box.width,
      height: result.detection.box.height,
    },
    score: result.detection.score,
  };
}

export function captureAvatarThumbnail(
  video: HTMLVideoElement,
  box?: FaceBox | null,
): string {
  if (typeof document === "undefined" || video.videoWidth === 0 || video.videoHeight === 0) {
    return "";
  }

  const targetSize = 144;
  const canvas = document.createElement("canvas");
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const vw = video.videoWidth;
  const vh = video.videoHeight;

  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;

  if (box && box.width > 10 && box.height > 10) {
    const padX = box.width * 0.28;
    const padY = box.height * 0.32;
    const size = Math.max(box.width + padX * 2, box.height + padY * 2);
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    sx = Math.max(0, Math.min(vw - 1, cx - size / 2));
    sy = Math.max(0, Math.min(vh - 1, cy - size / 2));
    sw = Math.min(vw - sx, size);
    sh = Math.min(vh - sy, size);
  } else {
    const minDim = Math.min(vw, vh);
    sx = (vw - minDim) / 2;
    sy = (vh - minDim) / 2;
    sw = minDim;
    sh = minDim;
  }

  // Mirror horizontally to match the natural counter selfie preview.
  ctx.save();
  ctx.translate(targetSize, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetSize, targetSize);
  ctx.restore();

  return canvas.toDataURL("image/jpeg", 0.78);
}

export function formatLastSeen(iso: string, locale = "en-IN"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString(locale, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
