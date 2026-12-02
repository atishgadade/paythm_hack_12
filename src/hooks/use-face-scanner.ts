import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useBusiness } from "@/context/BusinessContext";
import type { FaceBox } from "@/types/face-api-esm";
import {
  DEFAULT_FACE_MATCH_THRESHOLD,
  captureAvatarThumbnail,
  detectSingleFaceDescriptor,
  findBestFaceMatch,
  loadFaceModels,
  type ModelLoadProgress,
} from "@/lib/faceRecognition";
import {
  deleteFaceProfile,
  loadFaceProfiles,
  recordFaceVisit,
  saveNewFaceProfile,
  shouldGreetCustomer,
  type CustomerFaceProfile,
} from "@/lib/faceStorage";

export type ScannerStatus =
  | "idle"
  | "loading_models"
  | "scanning"
  | "recognized"
  | "new_face_stabilizing"
  | "new_face_detected"
  | "error";

export interface ActiveGreeting {
  profile: CustomerFaceProfile;
  message: string;
  isNewRegistration: boolean;
  previousLastVisited: string | null;
  distance: number;
  greetedAt: string;
}

export interface PendingFaceRegistration {
  descriptor: Float32Array;
  avatarThumbnail: string;
}

const VOICE_PREF_KEY = "vyaparmitra_face_voice_enabled";
const UNKNOWN_STABILIZE_MS = 1500;
const GREETING_COOLDOWN_MS = 20_000;
const DISMISS_COOLDOWN_MS = 6_000;
const SCAN_INTERVAL_MS = 350;

function readVoicePref(): boolean {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
    return true;
  }
  const saved = window.localStorage.getItem(VOICE_PREF_KEY);
  return saved === null ? true : saved === "true";
}

function speakCounterGreeting(message: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore browser speech synthesis failures (e.g. autoplay restrictions).
  }
}

function mapCameraError(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
      return "Camera permission denied. Allow camera access in your browser address bar and try again.";
    }
    if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
      return "No camera device found. Connect a webcam and try again.";
    }
    if (err.name === "NotReadableError" || err.name === "TrackStartError") {
      return "Camera is currently in use by another app. Close other camera apps and retry.";
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return "Unable to start webcam. Check browser permissions and HTTPS context.";
}

function drawOverlayBox(
  canvas: HTMLCanvasElement | null,
  video: HTMLVideoElement | null,
  box: FaceBox | null,
  label: string,
  tone: "recognized" | "unknown",
): void {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const cw = video?.clientWidth || canvas.clientWidth || 640;
  const ch = video?.clientHeight || canvas.clientHeight || 360;
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!box || !video || video.videoWidth === 0 || video.videoHeight === 0) {
    return;
  }

  // Account for object-fit: cover + mirrored CSS scaleX(-1) on the video element.
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const scale = Math.max(cw / vw, ch / vh);
  const renderedW = vw * scale;
  const renderedH = vh * scale;
  const offsetX = (cw - renderedW) / 2;
  const offsetY = (ch - renderedH) / 2;

  const boxW = box.width * scale;
  const boxH = box.height * scale;
  const unmirroredX = box.x * scale + offsetX;
  const x = cw - unmirroredX - boxW;
  const y = box.y * scale + offsetY;

  const color = tone === "recognized" ? "#00A884" : "#F59E0B";

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 10);
  ctx.stroke();

  if (label) {
    ctx.font = "600 12px Inter, sans-serif";
    const textWidth = ctx.measureText(label).width;
    const pillW = textWidth + 16;
    const pillH = 24;
    const pillX = Math.max(8, Math.min(cw - pillW - 8, x));
    const pillY = Math.max(8, y - pillH - 6);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 6);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pillX + 8, pillY + pillH / 2);
  }
}

export function useFaceScanner() {
  const { session, parties, addParty } = useBusiness();
  const merchantId = session?.user?.id ?? null;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectingRef = useRef(false);
  const unknownStartRef = useRef<number | null>(null);
  const dismissCooldownUntilRef = useRef<number>(0);
  const lastGreetedRef = useRef<Map<string, number>>(new Map());

  const [profiles, setProfiles] = useState<CustomerFaceProfile[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);
  const [modelProgress, setModelProgress] = useState<ModelLoadProgress | null>(null);
  const [status, setStatus] = useState<ScannerStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recognizedName, setRecognizedName] = useState<string | null>(null);
  const [stabilizeProgress, setStabilizeProgress] = useState(0);
  const [activeGreeting, setActiveGreeting] = useState<ActiveGreeting | null>(null);
  const [pendingRegistration, setPendingRegistration] =
    useState<PendingFaceRegistration | null>(null);
  const [voiceEnabled, setVoiceEnabledState] = useState<boolean>(readVoicePref);
  const [capturingManual, setCapturingManual] = useState(false);

  const profilesRef = useRef<CustomerFaceProfile[]>(profiles);
  profilesRef.current = profiles;

  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;

  const pendingRegRef = useRef<PendingFaceRegistration | null>(pendingRegistration);
  pendingRegRef.current = pendingRegistration;

  useEffect(() => {
    setProfiles(loadFaceProfiles(merchantId));
  }, [merchantId]);

  const setVoiceEnabled = useCallback((next: boolean) => {
    setVoiceEnabledState(next);
    if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") {
      window.localStorage.setItem(VOICE_PREF_KEY, String(next));
    }
    if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    drawOverlayBox(canvasRef.current, null, null, "", "unknown");
    unknownStartRef.current = null;
    setStabilizeProgress(0);
    setRecognizedName(null);
    setCameraActive(false);
    setStatus("idle");
  }, []);

  const startCamera = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      const msg = "Camera API is unavailable in this browser or non-HTTPS context.";
      setErrorMessage(msg);
      setStatus("error");
      return;
    }

    setErrorMessage(null);
    setStatus("loading_models");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      await loadFaceModels((progress) => {
        setModelProgress(progress);
      });

      setModelsReady(true);
      setStatus("scanning");
    } catch (err) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraActive(false);
      const message = mapCameraError(err);
      setErrorMessage(message);
      setStatus("error");
      toast.error(message);
    }
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!cameraActive || !modelsReady) return;

    const timer = window.setInterval(() => {
      if (detectingRef.current || pendingRegRef.current || !videoRef.current) return;
      const video = videoRef.current;
      if (video.readyState < 2 || video.videoWidth === 0) return;

      detectingRef.current = true;
      void (async () => {
        try {
          const detection = await detectSingleFaceDescriptor(video, 0.55);
          const now = Date.now();

          if (!detection || detection.box.width < 56) {
            drawOverlayBox(canvasRef.current, video, null, "", "unknown");
            unknownStartRef.current = null;
            setStabilizeProgress(0);
            setRecognizedName(null);
            setStatus("scanning");
            return;
          }

          const match = findBestFaceMatch(
            detection.descriptor,
            profilesRef.current,
            DEFAULT_FACE_MATCH_THRESHOLD,
          );

          if (match) {
            unknownStartRef.current = null;
            setStabilizeProgress(0);
            setRecognizedName(match.profile.name);
            setStatus("recognized");
            drawOverlayBox(
              canvasRef.current,
              video,
              detection.box,
              `${match.profile.name} · ${match.confidencePercent}%`,
              "recognized",
            );

            if (shouldGreetCustomer(lastGreetedRef.current, match.profile.id, now, GREETING_COOLDOWN_MS)) {
              lastGreetedRef.current.set(match.profile.id, now);
              const previousLastVisited = match.profile.lastVisited;
              const { updated, profiles: nextProfiles } = recordFaceVisit(
                merchantId,
                match.profile.id,
                new Date(now).toISOString(),
              );
              setProfiles(nextProfiles);

              const greetedProfile = updated ?? match.profile;
              const bannerText = `Welcome back, ${greetedProfile.name}!`;
              setActiveGreeting({
                profile: greetedProfile,
                message: bannerText,
                isNewRegistration: false,
                previousLastVisited,
                distance: match.distance,
                greetedAt: greetedProfile.lastVisited,
              });
              toast.success(bannerText);
              if (voiceEnabledRef.current) {
                speakCounterGreeting(`Welcome ${greetedProfile.name}`);
              }
            }
            return;
          }

          // Unrecognized face: stabilize for 1.5s before prompting registration.
          setRecognizedName(null);
          if (now < dismissCooldownUntilRef.current) {
            drawOverlayBox(canvasRef.current, video, detection.box, "Scanning face...", "unknown");
            setStatus("scanning");
            return;
          }

          if (unknownStartRef.current === null) {
            unknownStartRef.current = now;
          }
          const elapsed = now - unknownStartRef.current;
          const pct = Math.min(100, Math.round((elapsed / UNKNOWN_STABILIZE_MS) * 100));
          setStabilizeProgress(pct);
          setStatus("new_face_stabilizing");
          drawOverlayBox(
            canvasRef.current,
            video,
            detection.box,
            pct < 100 ? `New face detected (${pct}%)` : "Capturing profile...",
            "unknown",
          );

          if (elapsed >= UNKNOWN_STABILIZE_MS) {
            const avatarThumbnail = captureAvatarThumbnail(video, detection.box);
            unknownStartRef.current = null;
            setStabilizeProgress(100);
            setStatus("new_face_detected");
            setPendingRegistration({
              descriptor: detection.descriptor,
              avatarThumbnail,
            });
          }
        } catch (err) {
          console.error("Face detection tick failed:", err);
        } finally {
          detectingRef.current = false;
        }
      })();
    }, SCAN_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [cameraActive, modelsReady, merchantId]);

  const triggerManualCapture = useCallback(async () => {
    if (!cameraActive || !modelsReady || !videoRef.current) {
      toast.info("Start the camera first to capture a customer face.");
      return;
    }

    setCapturingManual(true);
    try {
      const detection = await detectSingleFaceDescriptor(videoRef.current, 0.4);
      if (!detection) {
        toast.info("No clear face visible in frame. Ask the customer to look toward the camera.");
        return;
      }
      const avatarThumbnail = captureAvatarThumbnail(videoRef.current, detection.box);
      unknownStartRef.current = null;
      setStabilizeProgress(0);
      setStatus("new_face_detected");
      setPendingRegistration({
        descriptor: detection.descriptor,
        avatarThumbnail,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not capture face.");
    } finally {
      setCapturingManual(false);
    }
  }, [cameraActive, modelsReady]);

  const completeRegistration = useCallback(
    async (fullName: string, phone: string) => {
      if (!pendingRegistration) return;
      const cleanName = fullName.trim();
      const cleanPhone = phone.trim();
      if (!cleanName) {
        throw new Error("Enter the customer's full name.");
      }

      let linkedPartyId: string | null = null;
      const normalizedLower = cleanName.toLowerCase();
      const existingParty = parties.find(
        (p) =>
          p.party_type === "customer" &&
          p.name.trim().toLowerCase() === normalizedLower,
      );

      if (existingParty) {
        linkedPartyId = existingParty.id;
      } else if (session?.user) {
        try {
          const createdParty = await addParty({
            name: cleanName,
            phone: cleanPhone,
            gstin: "",
            balance: 0,
            party_type: "customer",
          });
          linkedPartyId = createdParty.id;
        } catch {
          // Keep local face registration resilient even if network/Supabase fails.
        }
      }

      const { profile, profiles: nextProfiles } = saveNewFaceProfile(merchantId, {
        name: cleanName,
        phone: cleanPhone,
        partyId: linkedPartyId,
        descriptor: pendingRegistration.descriptor,
        avatarThumbnail: pendingRegistration.avatarThumbnail,
      });

      lastGreetedRef.current.set(profile.id, Date.now());
      setProfiles(nextProfiles);
      setPendingRegistration(null);
      setStabilizeProgress(0);
      setRecognizedName(profile.name);
      setStatus(cameraActive ? "recognized" : "idle");

      const welcomeMsg = `Welcome, ${profile.name}! Profile registered.`;
      setActiveGreeting({
        profile,
        message: welcomeMsg,
        isNewRegistration: true,
        previousLastVisited: null,
        distance: 0,
        greetedAt: profile.createdAt,
      });
      toast.success(welcomeMsg);
      if (voiceEnabledRef.current) {
        speakCounterGreeting(`Welcome ${profile.name}. Profile registered.`);
      }
    },
    [pendingRegistration, parties, session?.user, addParty, merchantId, cameraActive],
  );

  const cancelRegistration = useCallback(() => {
    dismissCooldownUntilRef.current = Date.now() + DISMISS_COOLDOWN_MS;
    unknownStartRef.current = null;
    setStabilizeProgress(0);
    setPendingRegistration(null);
    setStatus(cameraActive ? "scanning" : "idle");
  }, [cameraActive]);

  const removeProfile = useCallback(
    (profileId: string) => {
      const next = deleteFaceProfile(merchantId, profileId);
      setProfiles(next);
      lastGreetedRef.current.delete(profileId);
      setActiveGreeting((prev) => (prev?.profile.id === profileId ? null : prev));
      toast.success("Customer face profile removed.");
    },
    [merchantId],
  );

  return {
    videoRef,
    canvasRef,
    profiles,
    cameraActive,
    modelsReady,
    modelProgress,
    status,
    errorMessage,
    recognizedName,
    stabilizeProgress,
    activeGreeting,
    pendingRegistration,
    voiceEnabled,
    capturingManual,
    setVoiceEnabled,
    startCamera,
    stopCamera,
    triggerManualCapture,
    completeRegistration,
    cancelRegistration,
    removeProfile,
  };
}
