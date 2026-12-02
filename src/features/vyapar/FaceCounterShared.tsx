import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Camera,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Mic,
  ScanFace,
  Sparkles,
  TriangleAlert,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActiveGreeting, PendingFaceRegistration, ScannerStatus } from "@/hooks/use-face-scanner";
import { formatLastSeen } from "@/lib/faceRecognition";
import type { Party } from "./model";
import { money } from "./model";
import { Modal } from "./ui";

export function FaceStatusBadge({
  status,
  recognizedName,
  stabilizeProgress,
}: {
  status: ScannerStatus;
  recognizedName: string | null;
  stabilizeProgress: number;
}) {
  if (status === "recognized" && recognizedName) {
    return (
      <span className="status">
        <CheckCircle2 size={11} />
        Recognized: {recognizedName}
      </span>
    );
  }
  if (status === "new_face_detected") {
    return (
      <span className="status warning">
        <UserPlus size={11} />
        New Face Detected
      </span>
    );
  }
  if (status === "new_face_stabilizing") {
    return (
      <span className="status warning">
        <ScanFace size={11} />
        New Face Detected ({stabilizeProgress}%)
      </span>
    );
  }
  if (status === "loading_models") {
    return (
      <span className="status info">
        <LoaderCircle size={11} className="animate-spin" />
        Loading Face AI...
      </span>
    );
  }
  if (status === "scanning") {
    return (
      <span className="status info">
        <Camera size={11} />
        Scanning...
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="status danger">
        <TriangleAlert size={11} />
        Camera Error
      </span>
    );
  }
  return <span className="status info">Camera Paused</span>;
}

export function findLinkedCustomerParty(
  parties: Party[],
  partyId?: string | null,
  name?: string,
): Party | undefined {
  if (partyId) {
    const byId = parties.find((p) => p.id === partyId);
    if (byId) return byId;
  }
  const cleanName = name?.trim().toLowerCase();
  if (!cleanName) return undefined;
  return parties.find(
    (p) => p.party_type === "customer" && p.name.trim().toLowerCase() === cleanName,
  );
}

export function FaceGreetingBanner({
  greeting,
  parties,
  locale = "en-IN",
  compact = false,
}: {
  greeting: ActiveGreeting;
  parties: Party[];
  locale?: string;
  compact?: boolean;
}) {
  const linkedParty = findLinkedCustomerParty(
    parties,
    greeting.profile.partyId,
    greeting.profile.name,
  );
  const udharBalance = Math.max(0, Number(linkedParty?.balance || 0));

  return (
    <section className="greeting-banner" aria-live="polite">
      <div className="greeting-banner-main">
        {greeting.profile.avatarThumbnail ? (
          <img
            src={greeting.profile.avatarThumbnail}
            alt={greeting.profile.name}
            className="face-thumb"
          />
        ) : (
          <span className="avatar">
            {greeting.profile.name.slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <strong className="text-sm font-semibold text-foreground">
              {greeting.message}
            </strong>
            <span className="status">
              <Sparkles size={10} />
              Visit #{greeting.profile.visitCount}
            </span>
            {udharBalance > 0 && (
              <span className="status warning">Udhar: {money(udharBalance)}</span>
            )}
          </div>
          <div className="flex items-center gap-3 flex-wrap text-[11px] text-muted-foreground mt-1">
            <span className="inline-flex items-center gap-1">
              <Clock size={11} />
              {greeting.isNewRegistration
                ? `Registered ${formatLastSeen(greeting.profile.createdAt, locale)}`
                : `Last visit: ${formatLastSeen(greeting.previousLastVisited ?? greeting.profile.lastVisited, locale)}`}
            </span>
            {greeting.profile.phone && <span>Phone: {greeting.profile.phone}</span>}
          </div>
        </div>
      </div>
      {!compact && (
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" asChild>
            <Link to="/customers">
              <Users size={13} /> Customers &amp; Udhar
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/voice">
              <Mic size={13} /> Record Order
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}

export function FaceRegistrationModal({
  pending,
  onSave,
  onCancel,
}: {
  pending: PendingFaceRegistration;
  onSave: (fullName: string, phone: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setFullName("");
    setPhone("");
    setFormError(null);
  }, [pending]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      setFormError("Please enter the customer's full name.");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await onSave(fullName, phone);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Unable to save customer profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="New Customer Detected" onClose={onCancel}>
      <form onSubmit={(e) => void handleSubmit(e)} className="mt-4">
        <div className="flex flex-col items-center text-center gap-2 mb-4">
          {pending.avatarThumbnail ? (
            <img
              src={pending.avatarThumbnail}
              alt="Captured customer face"
              className="face-thumb-lg"
            />
          ) : (
            <span className="avatar size-20 text-lg">
              <ScanFace size={28} />
            </span>
          )}
          <p className="subtext">
            We detected a new face at your counter. Save their profile so VyaparMitra greets them automatically on their next visit.
          </p>
        </div>
        <div className="form-grid my-4">
          <label className="field wide">
            Full Name *
            <input
              type="text"
              autoFocus
              required
              placeholder="e.g. Amit Sharma"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </label>
          <label className="field wide">
            Phone Number (optional)
            <input
              type="tel"
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
        </div>
        {formError && (
          <p className="text-xs text-destructive mb-3">{formError}</p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? <LoaderCircle size={14} className="animate-spin" /> : <UserPlus size={14} />}
            Save &amp; Greet Customer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
