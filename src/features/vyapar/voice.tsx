import { useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Sparkles,
  Check,
  ArrowRight,
  AudioLines,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Heading, Notice } from "./ui";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import {
  extractTransactionWithGemini,
  transcribeAudioWithElevenLabs,
} from "@/lib/aiServices";
import { parseCommand, type PaymentStatus, type TransactionType } from "./model";

interface SpeechRecognitionEventLike {
  results: ArrayLike<
    ArrayLike<{ transcript: string }> & {
      isFinal?: boolean;
    }
  >;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface EditableVoiceDraft {
  party_name: string;
  amount: string;
  type: TransactionType;
  payment_status: PaymentStatus;
  date: string;
  description: string;
}

function formatTimer(seconds: number) {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function Voice() {
  const { preferences, parties, saveTransaction } = useBusiness();
  const tr = useT();
  const [transcript, setTranscript] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ipBlockedFallback, setIpBlockedFallback] = useState(false);
  const [draft, setDraft] = useState<EditableVoiceDraft | null>(null);
  const [saved, setSaved] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const speechRecRef = useRef<SpeechRecognitionInstance | null>(null);
  const backupTranscriptRef = useRef<string>("");

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      try {
        speechRecRef.current?.stop();
      } catch {
        /* Ignore cleanup error. */
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function extractDetailsFromText(textToParse: string) {
    const clean = textToParse.trim();
    if (!clean) return;
    setExtracting(true);
    setSaved(false);
    try {
      const extracted = await extractTransactionWithGemini(clean);
      setDraft({
        party_name: extracted.party_name,
        amount: extracted.amount > 0 ? String(extracted.amount) : "",
        type: extracted.type,
        payment_status: extracted.payment_status,
        date: extracted.date,
        description: extracted.description,
      });
      toast.success("Details extracted. Review and confirm below.");
    } catch (err) {
      const fallback = parseCommand(clean, parties);
      setDraft({
        party_name: fallback.partyName,
        amount: fallback.amount > 0 ? String(fallback.amount) : "",
        type: fallback.type,
        payment_status: fallback.paymentStatus,
        date: fallback.date,
        description: fallback.note,
      });
      toast.warning(
        err instanceof Error
          ? `AI extraction fallback used: ${err.message}`
          : "Used local parser fallback. Please verify fields.",
      );
    } finally {
      setExtracting(false);
    }
  }

  function startBackgroundSpeechRecognition() {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    backupTranscriptRef.current = "";
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.lang =
        preferences.language === "Hindi"
          ? "hi-IN"
          : preferences.language === "Marathi"
            ? "mr-IN"
            : "en-IN";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i += 1) {
          combined += event.results[i]?.[0]?.transcript ?? "";
          combined += " ";
        }
        backupTranscriptRef.current = combined.trim();
      };
      rec.onerror = () => {
        /* Background fallback only; ignore errors silently. */
      };
      speechRecRef.current = rec;
      rec.start();
    } catch {
      /* Ignore if browser rejects simultaneous SpeechRecognition. */
    }
  }

  function stopBackgroundSpeechRecognition() {
    try {
      speechRecRef.current?.stop();
    } catch {
      /* Ignore stop error. */
    }
    speechRecRef.current = null;
  }

  async function startRecording() {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.info("Microphone recording is unavailable in this browser. Type your entry below.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stopBackgroundSpeechRecognition();
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size === 0) return;

        setTranscribing(true);
        try {
          const text = await transcribeAudioWithElevenLabs(blob);
          setIpBlockedFallback(false);
          setTranscript(text);
          setSaved(false);
          toast.success("Audio transcribed with ElevenLabs Scribe.");
          await extractDetailsFromText(text);
        } catch (err) {
          const isIpBlocked =
            err instanceof Error && err.message === "ELEVENLABS_IP_BLOCKED";
          if (isIpBlocked) {
            setIpBlockedFallback(true);
            const backup = backupTranscriptRef.current.trim();
            if (backup) {
              setTranscript(backup);
              setSaved(false);
              toast.warning(
                "ElevenLabs blocked this IP — switched to browser SpeechRecognition fallback.",
              );
              await extractDetailsFromText(backup);
            } else {
              toast.warning(
                "ElevenLabs blocked this shared IP. Type your transaction note below to continue.",
              );
            }
          } else {
            const backup = backupTranscriptRef.current.trim();
            if (backup) {
              setTranscript(backup);
              setSaved(false);
              toast.warning(
                "ElevenLabs transcription failed; filled from browser voice backup.",
              );
              await extractDetailsFromText(backup);
            } else {
              toast.error(
                err instanceof Error
                  ? err.message
                  : "Transcription failed. You can type your note below.",
              );
            }
          }
        } finally {
          setTranscribing(false);
        }
      };

      recorderRef.current = recorder;
      setSaved(false);
      setElapsed(0);
      setRecording(true);
      startBackgroundSpeechRecognition();
      recorder.start();
      timerRef.current = window.setInterval(() => {
        setElapsed((s) => s + 1);
      }, 1000);
    } catch {
      toast.error("Microphone permission denied. Type your transaction below.");
    }
  }

  function stopRecording() {
    setRecording(false);
    stopBackgroundSpeechRecognition();
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  async function handleConfirmSave() {
    if (!draft) return;
    setSaving(true);
    try {
      const savedTxn = await saveTransaction({
        party_name: draft.party_name.trim(),
        amount: Number(draft.amount || 0),
        type: draft.type,
        payment_status: draft.type === "Payment" ? "Paid" : draft.payment_status,
        date: draft.date,
        description: draft.description.trim() || `${draft.type} entry`,
        source: "Voice",
      });
      setSaved(true);
      setDraft(null);
      setTranscript("");
      toast.success(
        savedTxn
          ? "Transaction saved and customer ledger updated."
          : "New customer added to your Udhar ledger.",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check transaction details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Heading title={tr("voice.title")} subtitle={tr("voice.subtitle")} />
      {ipBlockedFallback && (
        <div
          role="status"
          className="notice mb-5 border border-warning/50 bg-warning-soft text-foreground"
        >
          <AlertTriangle size={16} className="text-warning shrink-0" />
          <span className="text-xs">
            ElevenLabs blocked this shared network IP. Switched to browser voice/text mode—switch
            to a mobile hotspot or update <code>VITE_ELEVENLABS_API_KEY</code> to re-enable
            ElevenLabs.
          </span>
        </div>
      )}
      <div className="workspace">
        <section className="panel form-panel">
          <div className="flex justify-between items-center">
            <h2>{tr("voice.recordTitle")}</h2>
            <AudioLines className="text-primary size-5" />
          </div>
          <div className="mic-stage">
            <Button
              className={"mic-button " + (recording ? "recording" : "")}
              size="icon"
              disabled={transcribing}
              aria-label={recording ? "Stop voice recording" : "Start voice recording"}
              onClick={() => (recording ? stopRecording() : void startRecording())}
            >
              {transcribing ? (
                <LoaderCircle className="animate-spin" />
              ) : recording ? (
                <Square />
              ) : (
                <Mic />
              )}
            </Button>
            <div className="waveform">
              {Array.from({ length: 21 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
            <p className="subtext mt-4">
              {recording
                ? `Recording… ${formatTimer(elapsed)} (tap to stop)`
                : transcribing
                  ? "Transcribing audio with ElevenLabs Scribe…"
                  : tr("voice.transcriptPlaceholder")}
            </p>
            {recording && (
              <Button variant="outline" size="sm" className="mt-3" onClick={stopRecording}>
                <Square size={12} /> Stop ({formatTimer(elapsed)})
              </Button>
            )}
          </div>

          <label className="field">
            {tr("voice.transcriptLabel")}
            <textarea
              rows={3}
              value={transcript}
              placeholder={tr("voice.transcriptPlaceholder")}
              onChange={(e) => {
                setTranscript(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <Button
            className="mt-4 w-full"
            disabled={!transcript.trim() || recording || transcribing || extracting}
            onClick={() => void extractDetailsFromText(transcript)}
          >
            {extracting ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
            {extracting ? tr("voice.extracting") : tr("voice.extractBtn")}
          </Button>
          <div className="mt-6">
            <Notice>{tr("voice.detailsSub")}</Notice>
          </div>
        </section>
        <div>
          {draft ? (
            <section className="panel form-panel">
              <span className="demo-badge">{tr("voice.readyBadge")}</span>
              <h2 className="mt-4">{tr("voice.detailsTitle")}</h2>
              <p className="subtext">{tr("voice.detailsSub")}</p>
              <div className="form-grid">
                <label className="field wide">
                  {tr("voice.partyName")}
                  <input
                    list="vyapar-party-suggestions"
                    value={draft.party_name}
                    placeholder="Customer or supplier name (optional for walk-in)"
                    onChange={(e) => setDraft({ ...draft, party_name: e.target.value })}
                  />
                  <datalist id="vyapar-party-suggestions">
                    {parties.map((p) => (
                      <option key={p.id} value={p.name} />
                    ))}
                  </datalist>
                </label>
                <label className="field">
                  {tr("common.amount")} (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draft.amount}
                    placeholder="0.00"
                    onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
                  />
                </label>
                <label className="field">
                  {tr("voice.txType")}
                  <select
                    value={draft.type}
                    onChange={(e) => {
                      const nextType = e.target.value as TransactionType;
                      setDraft({
                        ...draft,
                        type: nextType,
                        payment_status: nextType === "Payment" ? "Paid" : draft.payment_status,
                      });
                    }}
                  >
                    {["Sale", "Purchase", "Expense", "Payment"].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  {tr("voice.payStatus")}
                  <select
                    value={draft.payment_status}
                    disabled={draft.type === "Payment"}
                    onChange={(e) =>
                      setDraft({ ...draft, payment_status: e.target.value as PaymentStatus })
                    }
                  >
                    <option value="Paid">Paid</option>
                    <option value="Credit">Credit</option>
                  </select>
                </label>
                <label className="field">
                  {tr("common.date")}
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  />
                </label>
                <label className="field wide">
                  {tr("common.description")}
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  />
                </label>
              </div>
              <Button disabled={saving} onClick={() => void handleConfirmSave()} className="w-full">
                {saving ? <LoaderCircle className="animate-spin" /> : <Check />} {tr("common.save")}
              </Button>
            </section>
          ) : saved ? (
            <section className="panel form-panel text-center">
              <span className="stat-icon mx-auto mb-4">
                <Check />
              </span>
              <h2>Saved to your business ledger</h2>
              <p className="subtext">Customer balances and dashboard totals have been updated.</p>
              <Button asChild className="mt-5">
                <Link to="/customers">
                  View customer ledger <ArrowRight />
                </Link>
              </Button>
            </section>
          ) : (
            <section className="panel form-panel">
              <h2>How voice entry works</h2>
              <p className="subtext mt-1">
                Record audio via ElevenLabs Scribe (with live browser backup) or type directly,
                then Gemini extracts editable fields before saving.
              </p>
              <div className="detail-list">
                <div>
                  <span>01 · Record audio or type your note</span>
                  <Check size={14} className="text-primary" />
                </div>
                <div>
                  <span>02 · Automatic Gemini extraction into fields</span>
                  <Check size={14} className="text-primary" />
                </div>
                <div>
                  <span>03 · Review & Confirm & Save to Supabase</span>
                  <Check size={14} className="text-primary" />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

export const VoiceTransactions = Voice;
