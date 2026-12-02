import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Camera,
  CameraOff,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  ScanFace,
  UserPlus,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBusiness } from "@/context/BusinessContext";
import { useFaceScanner } from "@/hooks/use-face-scanner";
import {
  FaceGreetingBanner,
  FaceRegistrationModal,
  FaceStatusBadge,
} from "./FaceCounterShared";

export function CounterScannerWidget() {
  const { parties, preferences } = useBusiness();
  const scanner = useFaceScanner();
  const [expanded, setExpanded] = useState(false);

  const locale =
    preferences.language === "Hindi"
      ? "hi-IN"
      : preferences.language === "Marathi"
        ? "mr-IN"
        : "en-IN";

  function handleToggleExpand() {
    if (expanded && scanner.cameraActive) {
      scanner.stopCamera();
    }
    setExpanded((prev) => !prev);
  }

  return (
    <section className="panel activity-panel p-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <span className="stat-icon shrink-0">
            <ScanFace size={18} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[13px] font-semibold">Smart Counter Face Scanner</h3>
              <FaceStatusBadge
                status={scanner.status}
                recognizedName={scanner.recognizedName}
                stabilizeProgress={scanner.stabilizeProgress}
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {scanner.profiles.length} registered customer{scanner.profiles.length === 1 ? "" : "s"} · Greet returning shoppers at checkout
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleToggleExpand}>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {expanded ? "Hide Scanner" : "Live Counter Widget"}
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/smart-counter">
              Full Counter <ArrowRight size={13} />
            </Link>
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-border">
          {scanner.activeGreeting && (
            <FaceGreetingBanner
              greeting={scanner.activeGreeting}
              parties={parties}
              locale={locale}
              compact
            />
          )}

          <div className="grid gap-4 md:grid-cols-[minmax(0,360px)_1fr] items-start">
            <div className="counter-stage compact">
              <video
                ref={scanner.videoRef}
                className="counter-video"
                autoPlay
                playsInline
                muted
              />
              <canvas ref={scanner.canvasRef} className="counter-canvas" />

              {!scanner.cameraActive && scanner.status !== "loading_models" && (
                <div className="counter-placeholder">
                  <Camera size={22} className="text-primary" />
                  <p className="text-xs max-w-xs">
                    {scanner.errorMessage ??
                      "Click Start Camera to activate live POS greeting right from your dashboard."}
                  </p>
                </div>
              )}

              {scanner.status === "loading_models" && (
                <div className="counter-placeholder">
                  <LoaderCircle size={22} className="animate-spin text-primary" />
                  <p className="text-xs">
                    {scanner.modelProgress?.stage ?? "Loading face recognition models..."}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {!scanner.cameraActive ? (
                  <Button
                    size="sm"
                    onClick={() => void scanner.startCamera()}
                    disabled={scanner.status === "loading_models"}
                  >
                    <Camera size={14} />
                    Start Camera
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={scanner.stopCamera}>
                    <CameraOff size={14} />
                    Stop Camera
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
                  variant={scanner.voiceEnabled ? "secondary" : "outline"}
                  onClick={() => scanner.setVoiceEnabled(!scanner.voiceEnabled)}
                >
                  {scanner.voiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  Voice: {scanner.voiceEnabled ? "On" : "Off"}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!scanner.cameraActive || !scanner.modelsReady || scanner.capturingManual}
                  onClick={() => void scanner.triggerManualCapture()}
                >
                  <UserPlus size={14} />
                  Capture &amp; Register
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Unrecognized faces stabilize for 1.5 seconds before opening registration. Returning customers are greeted automatically with a 20-second cooldown.
              </p>
            </div>
          </div>
        </div>
      )}

      {scanner.pendingRegistration && (
        <FaceRegistrationModal
          pending={scanner.pendingRegistration}
          onSave={scanner.completeRegistration}
          onCancel={scanner.cancelRegistration}
        />
      )}
    </section>
  );
}
