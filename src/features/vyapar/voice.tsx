import { useState } from "react";
import { Mic, Sparkles, Check, ArrowRight, AudioLines } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Heading, Notice } from "./ui";
import { useDemo } from "./store";
import { addTransaction, parseCommand, parties, type Kind } from "./model";
const commands = [
  "Ramesh ko 280 rupaye udhar.",
  "Amit ne 300 rupaye wapas diye.",
  "Supplier ko 5,000 rupaye payment kiya.",
  "Shop ke liye 2,000 rupaye ka stock kharida.",
];
export function Voice() {
  const { state, update } = useDemo();
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [draft, setDraft] = useState<ReturnType<typeof parseCommand> | null>(null);
  const [saved, setSaved] = useState(false);
  function extract(command: string) {
    setText(command);
    setDraft(parseCommand(command));
    setSaved(false);
  }
  function record() {
    setRecording(true);
    setSaved(false);
    window.setTimeout(() => {
      extract(commands[0] ?? "Ramesh ko 280 rupaye udhar.");
      setRecording(false);
    }, 1700);
  }
  function save() {
    if (!draft) return;
    try {
      const next = addTransaction(state, {
        ...draft,
        id: "TXN-" + Date.now(),
        merchantId: "DEMO-1024",
        date: new Date().toISOString().slice(0, 10),
        source: "Voice",
        status:
          draft.kind === "Credit"
            ? "Pending"
            : draft.kind === "Payment"
              ? "Collected"
              : "Completed",
      });
      update(() => next);
      setSaved(true);
      setDraft(null);
      toast.success("Transaction saved. Your ledger is up to date.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check the transaction.");
    }
  }
  return (
    <>
      <Heading
        title="Your voice is your ledger."
        subtitle="A simpler way to record sales, purchases, and customer credit."
      >
        <span className="demo-badge">SoundSense · Demo</span>
      </Heading>
      <div className="workspace">
        <section className="panel form-panel">
          <div className="flex justify-between items-center">
            <h2>Record a transaction</h2>
            <AudioLines className="text-primary size-5" />
          </div>
          <div className="mic-stage">
            <Button
              className={"mic-button " + (recording ? "recording" : "")}
              size="icon"
              aria-label="Simulate voice recording"
              disabled={recording}
              onClick={record}
            >
              <Mic />
            </Button>
            <div className="waveform">
              {Array.from({ length: 21 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
            <p className="subtext mt-4">
              {recording ? "Simulating recording…" : "Ready when you are"}
            </p>
            <p className="text-[10px] text-muted-foreground mt-2">
              Sample recording · no microphone audio is captured
            </p>
          </div>
          <label className="field">
            Or type your transaction
            <textarea
              rows={3}
              value={text}
              placeholder="Ramesh ko 280 rupaye udhar..."
              onChange={(e) => {
                setText(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <Button
            className="mt-4 w-full"
            disabled={!text.trim() || recording}
            onClick={() => extract(text)}
          >
            <Sparkles /> Extract transaction
          </Button>
          <div className="mt-6">
            <Notice>
              Voice transcription and extraction are simulated. Review every amount before
              confirming.
            </Notice>
          </div>
        </section>
        <div>
          {draft ? (
            <section className="panel form-panel">
              <span className="demo-badge">Ready for review</span>
              <h2 className="mt-4">Transaction details</h2>
              <p className="subtext">Your confirmation keeps you in control.</p>
              <div className="form-grid">
                <label className="field">
                  Transaction type
                  <select
                    value={draft.kind}
                    onChange={(e) => setDraft({ ...draft, kind: e.target.value as Kind })}
                  >
                    {["Sale", "Credit", "Payment", "Purchase", "Expense"].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Customer / Supplier
                  <select
                    value={draft.partyId}
                    onChange={(e) => setDraft({ ...draft, partyId: e.target.value })}
                  >
                    {parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Amount (₹)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={draft.amount}
                    onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })}
                  />
                </label>
                <label className="field">
                  Date
                  <input type="date" value={new Date().toISOString().slice(0, 10)} readOnly />
                </label>
                <label className="field wide">
                  Description
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  />
                </label>
              </div>
              <Button onClick={save} className="w-full">
                <Check /> Confirm & save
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
              <h2>Try an everyday conversation</h2>
              <p className="subtext">Sample commands</p>
              {commands.map((command) => (
                <Button
                  key={command}
                  variant="outline"
                  className="sample-command"
                  onClick={() => extract(command)}
                >
                  <Mic className="text-primary" />
                  {command}
                </Button>
              ))}
            </section>
          )}
          <div className="mt-5 panel form-panel">
            <h3 className="font-semibold text-sm">One conversation. Connected records.</h3>
            <div className="detail-list">
              <div>
                <span>01 · Review the transaction</span>
                <Check size={14} className="text-primary" />
              </div>
              <div>
                <span>02 · Confirm & update the ledger</span>
                <Check size={14} className="text-primary" />
              </div>
              <div>
                <span>03 · See your updated balances</span>
                <Check size={14} className="text-primary" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
