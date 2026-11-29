import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { TriangleAlert, Check, Bell, ArrowRight, CreditCard, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import { money, type BusinessState, type Party } from "./model";
import { Heading, Status, Modal } from "./ui";

export interface AlertItem {
  id: string;
  title: string;
  description: string;
  priority: "High" | "Medium";
  kind: "udhar" | "invoice";
  party?: Party;
  to: "/gst" | "/customers" | "/invoices";
}

export function deriveAlerts(state: BusinessState): AlertItem[] {
  const items: AlertItem[] = [];

  for (const party of state.parties) {
    if (party.party_type !== "customer") continue;
    const due = Number(party.balance || 0);
    if (due > 0) {
      items.push({
        id: `udhar-${party.id}`,
        title: `Pending Udhar · ${party.name}`,
        description: `${party.name} has ${money(due)} outstanding Udhar. Follow up or record a payment.`,
        priority: "Medium",
        kind: "udhar",
        party,
        to: "/customers",
      });
    }
  }

  for (const inv of state.invoices) {
    const missingGstin = !inv.supplier_gstin || !inv.supplier_gstin.trim();
    if (inv.reconciliation_status === "Missing") {
      items.push({
        id: `inv-missing-${inv.id}`,
        title: `Missing in GSTR-2B · ${inv.invoice_number}`,
        description: `${inv.supplier_name} invoice ${inv.invoice_number} (${money(Number(inv.total))}) is flagged Missing.${inv.reconciliation_note ? ` ${inv.reconciliation_note}` : ""}`,
        priority: "High",
        kind: "invoice",
        to: "/gst",
      });
    } else if (inv.reconciliation_status === "Mismatch") {
      items.push({
        id: `inv-mismatch-${inv.id}`,
        title: `Invoice mismatch · ${inv.invoice_number}`,
        description: `${inv.supplier_name} invoice ${inv.invoice_number} (${money(Number(inv.total))}) has a mismatch.${inv.reconciliation_note ? ` ${inv.reconciliation_note}` : ""}`,
        priority: "High",
        kind: "invoice",
        to: "/gst",
      });
    } else if (missingGstin) {
      items.push({
        id: `inv-gstin-${inv.id}`,
        title: `Blank Supplier GSTIN · ${inv.invoice_number}`,
        description: `${inv.supplier_name} invoice ${inv.invoice_number} (${money(Number(inv.total))}) has no supplier GSTIN recorded.`,
        priority: "Medium",
        kind: "invoice",
        to: "/gst",
      });
    }
  }

  return items;
}

export function Alerts() {
  const { state, resolvedAlerts, toggleResolveAlert, recordCustomerPayment } = useBusiness();
  const tr = useT();
  const [filter, setFilter] = useState("all");
  const [payParty, setPayParty] = useState<Party | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState("");
  const [busy, setBusy] = useState(false);

  const alerts = deriveAlerts(state);
  const openCount = alerts.filter((a) => !resolvedAlerts.includes(a.id)).length;
  const visible = alerts.filter(
    (a) =>
      filter === "all" ||
      (filter === "resolved" ? resolvedAlerts.includes(a.id) : !resolvedAlerts.includes(a.id)),
  );

  async function handlePaymentSubmit() {
    if (!payParty) return;
    setBusy(true);
    try {
      await recordCustomerPayment(
        payParty.id,
        Number(payAmount),
        payDate,
        payNote.trim() || "Udhar payment collected",
      );
      setPayParty(null);
      setPayAmount("");
      setPayNote("");
      toast.success("Payment recorded and Udhar balance updated.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not record payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading title={tr("alerts.title")} subtitle={tr("alerts.subtitle")}>
        <span className="demo-badge">{openCount}</span>
      </Heading>
      <div className="toolbar">
        {(
          [
            { key: "all", label: tr("alerts.all") },
            { key: "open", label: tr("alerts.open") },
            { key: "resolved", label: tr("alerts.resolved") },
          ] as const
        ).map((f) => (
          <Button
            key={f.key}
            variant={filter === f.key ? "secondary" : "outline"}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </Button>
        ))}
      </div>
      {visible.length === 0 ? (
        <section className="panel empty">
          {alerts.length === 0
            ? "No alerts right now. Alerts appear automatically when customers have pending Udhar or invoices need GST review."
            : "No alerts match this filter."}
        </section>
      ) : (
        <div className="alert-grid">
          {visible.map((a) => {
            const done = resolvedAlerts.includes(a.id);
            return (
              <section className="panel alert-card" key={a.id}>
                <div className="alert-title">
                  <span
                    className={
                      "stat-icon " + (done ? "" : a.priority === "High" ? "warning" : "info")
                    }
                  >
                    {done ? <Check /> : a.priority === "High" ? <TriangleAlert /> : <Bell />}
                  </span>
                  {a.title}
                </div>
                <p>{a.description}</p>
                <div className="alert-bottom">
                  <Status value={done ? "Resolved" : a.priority} />
                  <div className="flex gap-2 flex-wrap">
                    {a.kind === "udhar" && a.party ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setPayParty(a.party ?? null);
                          setPayAmount(String(a.party?.balance ?? ""));
                          setPayDate(new Date().toISOString().slice(0, 10));
                          setPayNote("");
                        }}
                      >
                        <CreditCard size={13} /> {tr("customers.recordPayment")}
                      </Button>
                    ) : (
                      <Button variant="link" size="sm" asChild>
                        <Link to={a.to}>
                          {tr("alerts.reviewInvoice")} <ArrowRight />
                        </Link>
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        toggleResolveAlert(a.id);
                        toast.success(done ? "Alert reopened." : "Alert marked as resolved.");
                      }}
                    >
                      {done ? <RotateCcw size={13} /> : <Check size={13} />}
                      {done ? tr("alerts.reopen") : tr("alerts.markResolved")}
                    </Button>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {payParty && (
        <Modal title={`Record Payment · ${payParty.name}`} onClose={() => setPayParty(null)}>
          <p className="subtext mt-2">
            Current pending Udhar: {money(Number(payParty.balance || 0))}
          </p>
          <div className="form-grid">
            <label className="field">
              Amount (₹)
              <input
                type="number"
                min="0.01"
                max={Number(payParty.balance || 0)}
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
              />
            </label>
            <label className="field">
              Date
              <input
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
              />
            </label>
            <label className="field wide">
              Note
              <input
                value={payNote}
                placeholder="e.g. Paid via UPI / Cash"
                onChange={(e) => setPayNote(e.target.value)}
              />
            </label>
          </div>
          <Button
            disabled={!payAmount || busy}
            onClick={() => void handlePaymentSubmit()}
            className="w-full"
          >
            <CreditCard /> Confirm & Record Payment
          </Button>
        </Modal>
      )}
    </>
  );
}
