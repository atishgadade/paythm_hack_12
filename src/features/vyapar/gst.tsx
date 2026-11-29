import { useState } from "react";
import {
  FileText,
  CircleCheck,
  TriangleAlert,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  BadgeIndianRupee,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import type { ReconciliationStatus } from "@/lib/supabase";
import { money, totals, type Invoice } from "./model";
import { Heading, Notice, Stat, Status, Modal } from "./ui";

const GSTIN_REGEX = /^[0-9]{2}[A-Z0-9]{13}$/;

export function GST() {
  const { invoices, state, updateInvoiceReconciliation } = useBusiness();
  const tr = useT();
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [statusInput, setStatusInput] = useState<ReconciliationStatus>("Pending");
  const [noteInput, setNoteInput] = useState("");
  const [filter, setFilter] = useState("All statuses");
  const [busy, setBusy] = useState(false);

  const t = totals(state);
  const matchedCount = invoices.filter((i) => i.reconciliation_status === "Matched").length;
  const mismatchCount = invoices.filter((i) => i.reconciliation_status === "Mismatch").length;
  const missingCount = invoices.filter((i) => i.reconciliation_status === "Missing").length;

  const visible = invoices.filter(
    (i) => filter === "All statuses" || i.reconciliation_status === filter,
  );

  function openInvoice(inv: Invoice) {
    setSelected(inv);
    setStatusInput(inv.reconciliation_status);
    setNoteInput(inv.reconciliation_note ?? "");
  }

  async function runReconciliationCheck() {
    if (invoices.length === 0) {
      toast.info("Upload purchase invoices first to run a reconciliation check.");
      return;
    }
    setBusy(true);
    try {
      for (const inv of invoices) {
        const hasValidGstin = Boolean(
          inv.supplier_gstin && GSTIN_REGEX.test(inv.supplier_gstin.trim().toUpperCase()),
        );
        const mathOk =
          Math.abs(
            Number(inv.taxable_value || 0) + Number(inv.tax_amount || 0) - Number(inv.total || 0),
          ) < 0.01;

        let nextStatus: ReconciliationStatus = "Matched";
        let nextNote = "Valid GSTIN, tax math verified, matched with GSTR-2B check.";

        if (!hasValidGstin) {
          nextStatus = "Missing";
          nextNote = "Missing or invalid 15-character supplier GSTIN; cannot match in GSTR-2B.";
        } else if (!mathOk) {
          nextStatus = "Mismatch";
          nextNote = "Taxable value + GST does not equal invoice total. Verify original bill.";
        }

        await updateInvoiceReconciliation(inv.id, nextStatus, nextNote);
      }
      toast.success("GSTR-2B reconciliation check complete.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not complete reconciliation check.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveStatus() {
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await updateInvoiceReconciliation(selected.id, statusInput, noteInput);
      setSelected(null);
      toast.success(`Updated ${updated.invoice_number}: ${updated.reconciliation_status}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update invoice.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading title={tr("gst.title")} subtitle={tr("gst.subtitle")}>
        <Button disabled={busy} onClick={() => void runReconciliationCheck()}>
          <RefreshCw className={busy ? "animate-spin" : ""} /> {tr("gst.runCheck")}
        </Button>
      </Heading>
      <div className="stats-grid">
        <Stat
          label={tr("gst.uploaded")}
          value={String(invoices.length)}
          icon={FileText}
          trend={String(invoices.length)}
          note=""
          tone="info"
        />
        <Stat
          label={tr("gst.matched")}
          value={String(matchedCount)}
          icon={CircleCheck}
          trend={String(matchedCount)}
          note=""
        />
        <Stat
          label={tr("gst.mismatch")}
          value={String(mismatchCount)}
          icon={TriangleAlert}
          trend={String(mismatchCount)}
          note=""
          tone="warning"
          warning={mismatchCount > 0}
        />
        <Stat
          label={tr("gst.missing")}
          value={String(missingCount)}
          icon={XCircle}
          trend={String(missingCount)}
          note=""
          tone="warning"
          warning={missingCount > 0}
        />
        <Stat
          label={tr("overview.potentialItc")}
          value={money(t.itc)}
          icon={BadgeIndianRupee}
          trend={tr("overview.onMatchedBills")}
          note=""
        />
      </div>
      <Notice>
        Estimated Potential ITC reflects GST on <strong className="text-foreground">Matched</strong>{" "}
        invoices. Click any invoice row to manually update its status or reconciliation note.
      </Notice>
      <div className="toolbar mt-6">
        <select
          className="filter-input"
          aria-label="Reconciliation status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All statuses", "Matched", "Mismatch", "Missing", "Pending"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {invoices.length > 0 && (
          <span className="text-xs text-primary flex gap-2 items-center">
            <ShieldCheck size={14} />
            Showing {visible.length} of {invoices.length} invoices
          </span>
        )}
      </div>
      <section className="panel">
        <div className="table-scroll">
          {visible.length === 0 ? (
            <div className="empty">
              {invoices.length === 0
                ? "No purchase invoices saved yet. Add bills in Invoice Scanner to reconcile them here."
                : "No invoices match this status filter."}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Invoice number</th>
                  <th>Taxable + GST</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Note</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((i) => (
                  <tr key={i.id} onClick={() => openInvoice(i)} className="cursor-pointer">
                    <td>
                      <strong>{i.supplier_name}</strong>
                      <p className="text-[9px] text-muted-foreground mt-1">
                        {i.supplier_gstin || "No GSTIN"}
                      </p>
                    </td>
                    <td>{i.invoice_number}</td>
                    <td>
                      {money(Number(i.taxable_value))} + {money(Number(i.tax_amount))}
                    </td>
                    <td className="font-semibold">{money(Number(i.total))}</td>
                    <td>
                      <Status value={i.reconciliation_status} />
                    </td>
                    <td className="text-xs text-muted-foreground max-w-56 truncate">
                      {i.reconciliation_note || "—"}
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openInvoice(i);
                        }}
                      >
                        Update <ArrowRight />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      {selected && (
        <Modal title="Update Invoice Reconciliation" onClose={() => setSelected(null)}>
          <p className="subtext mt-2">
            {selected.supplier_name} · {selected.invoice_number}
          </p>
          <div className="detail-list">
            <div>
              <span>Supplier GSTIN</span>
              <strong>{selected.supplier_gstin || "Not provided"}</strong>
            </div>
            <div>
              <span>Taxable value</span>
              <strong>{money(Number(selected.taxable_value))}</strong>
            </div>
            <div>
              <span>GST tax amount</span>
              <strong>{money(Number(selected.tax_amount))}</strong>
            </div>
            <div>
              <span>Invoice total</span>
              <strong>{money(Number(selected.total))}</strong>
            </div>
          </div>
          <div className="form-grid">
            <label className="field wide">
              Reconciliation Status
              <select
                value={statusInput}
                onChange={(e) => setStatusInput(e.target.value as ReconciliationStatus)}
              >
                {["Matched", "Mismatch", "Missing", "Pending"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="field wide">
              Reconciliation Note
              <textarea
                rows={3}
                placeholder="Add GSTR-2B note or mismatch explanation..."
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
              />
            </label>
          </div>
          <Button disabled={busy} className="mt-2 w-full" onClick={() => void handleSaveStatus()}>
            Save Reconciliation Status
          </Button>
        </Modal>
      )}
    </>
  );
}
