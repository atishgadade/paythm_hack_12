import { useMemo, useState } from "react";
import {
  Camera,
  CameraOff,
  LoaderCircle,
  ScanFace,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBusiness } from "@/context/BusinessContext";
import { useFaceScanner } from "@/hooks/use-face-scanner";
import { formatLastSeen } from "@/lib/faceRecognition";
import { money } from "./model";
import { Heading, Notice, Stat } from "./ui";
import {
  FaceGreetingBanner,
  FaceRegistrationModal,
  FaceStatusBadge,
  findLinkedCustomerParty,
} from "./FaceCounterShared";

export function SmartCounter() {
  const { parties, preferences } = useBusiness();
  const scanner = useFaceScanner();
  const [searchQuery, setSearchQuery] = useState("");

  const locale =
    preferences.language === "Hindi"
      ? "hi-IN"
      : preferences.language === "Marathi"
        ? "mr-IN"
        : "en-IN";

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scanner.profiles;
    return scanner.profiles.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q),
    );
  }, [scanner.profiles, searchQuery]);

  const totalVisits = useMemo(
    () => scanner.profiles.reduce((sum, p) => sum + p.visitCount, 0),
    [scanner.profiles],
  );

  return (
    <>
      <Heading
        title="Smart Counter & Customer Recognition"
        subtitle="Greet returning customers automatically by face and register walk-in visitors in one tap."
      >
        <FaceStatusBadge
          status={scanner.status}
          recognizedName={scanner.recognizedName}
          stabilizeProgress={scanner.stabilizeProgress}
        />
      </Heading>

      <div className="stats-grid">
        <Stat
          label="Registered Faces"
          value={String(scanner.profiles.length)}
          icon={ScanFace}
          trend={scanner.profiles.length ? "Active gallery" : "Ready"}
          note=""
        />
        <Stat
          label="Total Visits Greeted"
          value={String(totalVisits)}
          icon={UserCheck}
          trend={scanner.activeGreeting ? scanner.activeGreeting.profile.name : "Counter ready"}
          note=""
        />
        <Stat
          label="Voice Greeting"
          value={scanner.voiceEnabled ? "On" : "Muted"}
          icon={scanner.voiceEnabled ? Volume2 : VolumeX}
          trend={scanner.cameraActive ? "Camera live" : "Standby"}
          note=""
          tone="info"
        />
      </div>

      {scanner.activeGreeting && (
        <FaceGreetingBanner
          greeting={scanner.activeGreeting}
          parties={parties}
          locale={locale}
        />
      )}

      <div className="workspace">
        <section className="panel form-panel">
          <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
            <div>
              <h2>Live Counter Camera</h2>
              <p className="subtext">
                128-D facial descriptors stay on this device in browser storage and link new customers directly to your Udhar ledger.
              </p>
            </div>
            <FaceStatusBadge
              status={scanner.status}
              recognizedName={scanner.recognizedName}
              stabilizeProgress={scanner.stabilizeProgress}
            />
          </div>

          <div className="counter-stage">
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
                <span className="stat-icon">
                  <Camera size={20} />
                </span>
                <strong className="text-sm font-semibold text-foreground">
                  {scanner.errorMessage ? "Camera permission or device issue" : "Smart Counter camera is off"}
                </strong>
                <p className="text-xs max-w-sm">
                  {scanner.errorMessage ??
                    "Click Start Camera to load face detection models and begin recognizing returning customers at your counter."}
                </p>
              </div>
            )}

            {scanner.status === "loading_models" && (
              <div className="counter-placeholder">
                <LoaderCircle size={28} className="animate-spin text-primary" />
                <strong className="text-sm font-semibold text-foreground">
                  {scanner.modelProgress?.stage ?? "Initializing webcam & face models..."}
                </strong>
                <p className="text-xs">
                  {scanner.modelProgress
                    ? `${scanner.modelProgress.percent}% (${scanner.modelProgress.source === "local" ? "local models" : "CDN models"})`
                    : "Downloading TinyFaceDetector, Landmarks, and Recognition weights..."}
                </p>
              </div>
            )}
          </div>

          <div className="counter-controls">
            {!scanner.cameraActive ? (
              <Button
                onClick={() => void scanner.startCamera()}
                disabled={scanner.status === "loading_models"}
              >
                <Camera size={15} />
                Start Camera
              </Button>
            ) : (
              <Button variant="outline" onClick={scanner.stopCamera}>
                <CameraOff size={15} />
                Stop Camera
              </Button>
            )}

            <Button
              type="button"
              variant={scanner.voiceEnabled ? "secondary" : "outline"}
              onClick={() => scanner.setVoiceEnabled(!scanner.voiceEnabled)}
            >
              {scanner.voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              Voice Greeting: {scanner.voiceEnabled ? "On" : "Off"}
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={!scanner.cameraActive || !scanner.modelsReady || scanner.capturingManual}
              onClick={() => void scanner.triggerManualCapture()}
            >
              {scanner.capturingManual ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <UserPlus size={15} />
              )}
              Capture &amp; Register New Face
            </Button>
          </div>

          <div className="mt-4">
            <Notice>
              Returning faces within Euclidean distance ≤ 0.50 are greeted once every 20 seconds. Unrecognized faces stabilize for 1.5s before prompting registration so passersby don&apos;t interrupt checkout.
            </Notice>
          </div>
        </section>

        <section className="panel form-panel">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2>Registered Customers</h2>
              <p className="subtext">
                {scanner.profiles.length} saved face profile{scanner.profiles.length === 1 ? "" : "s"}
              </p>
            </div>
            <span className="status">
              <Users size={11} /> {filteredProfiles.length}
            </span>
          </div>

          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              className="filter-input w-full pl-9"
              placeholder="Search customer name or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="customer-face-list">
            {filteredProfiles.length === 0 ? (
              <div className="empty">
                {scanner.profiles.length === 0
                  ? "No customer faces saved yet. Start the camera and register your first customer."
                  : "No registered customers match your search."}
              </div>
            ) : (
              filteredProfiles.map((profile) => {
                const linkedParty = findLinkedCustomerParty(
                  parties,
                  profile.partyId,
                  profile.name,
                );
                const udhar = Math.max(0, Number(linkedParty?.balance || 0));

                return (
                  <div key={profile.id} className="customer-face-row">
                    {profile.avatarThumbnail ? (
                      <img
                        src={profile.avatarThumbnail}
                        alt={profile.name}
                        className="face-thumb"
                      />
                    ) : (
                      <span className="avatar">
                        {profile.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-xs font-semibold truncate">
                          {profile.name}
                        </strong>
                        <span className="status">
                          {profile.visitCount} {profile.visitCount === 1 ? "visit" : "visits"}
                        </span>
                        {udhar > 0 && (
                          <span className="status warning">{money(udhar)}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-1 truncate">
                        {profile.phone ? `${profile.phone} · ` : ""}
                        Last seen {formatLastSeen(profile.lastVisited, locale)}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${profile.name}`}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => scanner.removeProfile(profile.id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {scanner.pendingRegistration && (
        <FaceRegistrationModal
          pending={scanner.pendingRegistration}
          onSave={scanner.completeRegistration}
          onCancel={scanner.cancelRegistration}
        />
      )}
    </>
  );
}
