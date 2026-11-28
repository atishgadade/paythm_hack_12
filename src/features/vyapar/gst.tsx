import { useState } from "react";
import {
  FileText,
  CircleCheck,
  TriangleAlert,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useDemo } from "./store";
import { totals, money, reconcile, type Invoice } from "./model";
import { Heading, Stat, Notice, Status, Modal } from "./ui";
export function GST() {
  const { state, update } = useDemo();
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("All statuses");
  const [ran, setRan] = useState(false);
  const t = totals(state);
  function run() {
    setBusy(true);
    window.setTimeout(() => {
      update((s) => ({ ...s, invoices: s.invoices.map(reconcile) }));
      setBusy(false);
      setRan(true);
      toast.success("Demo comparison complete. Sample records updated.");
    }, 1400);
  }
  return (
    <>
      <Heading
        title="Know what matches. Know what needs attention."
        subtitle="Compare purchase invoices with illustrative GST return records."
      >
        <Button disabled={busy} onClick={run}>
          {busy ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}
          {busy ? "Comparing sample records…" : "Run reconciliation demo"}
        </Button>
      </Heading>
      <div className="stats-grid">
        <Stat
          label="Total Purchase Invoices"
          value={String(45 + state.invoices.length - 5)}
          icon={FileText}
          trend="Illustrative month"
          note=""
          tone="info"
        />
        <Stat
          label="Matched Invoices"
          value={String(32 + state.invoices.slice(5).filter((i) => i.match === "Matched").length)}
          icon={CircleCheck}
          trend="Sample GSTR-2B"
          note=""
        />
        <Stat
          label="Unmatched Invoices"
          value={String(t.pending)}
          icon={TriangleAlert}
          trend="Requires review"
          note=""
          tone="warning"
          warning
        />
      </div>
      <Notice>
        <strong className="text-foreground">Mock GSTR-2B data only.</strong> Potential ITC:{" "}
        {money(t.itc)}. No government portal is connected. These figures are illustrative, not
        guaranteed eligible credit. Final eligibility requires GST rule checks and professional
        review.
      </Notice>
      <div className="toolbar mt-6">
        <select
          className="filter-input"
          aria-label="Reconciliation status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All statuses", "Matched", "Mismatch", "Missing in GSTR-2B", "Needs review"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
        {ran && (
          <span className="text-xs text-primary flex gap-2 items-center">
            <ShieldCheck size={14} />
            Sample comparison complete
          </span>
        )}
      </div>
      <section className="panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Invoice number</th>
                <th>Books amount</th>
                <th>GSTR-2B amount</th>
                <th>Match status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {state.invoices
                .filter((i) => filter === "All statuses" || i.match === filter)
                .map((i) => (
                  <tr key={i.id} onClick={() => setSelected(i)} className="cursor-pointer">
                    <td>
                      <strong>{i.supplier}</strong>
                      <p className="text-[9px] text-muted-foreground mt-1">{i.gstin}</p>
                    </td>
                    <td>{i.number}</td>
                    <td>{money(i.total)}</td>
                    <td>{i.gstAmount === null ? "Not found" : money(i.gstAmount)}</td>
                    <td>
                      <Status value={i.match} />
                    </td>
                    <td>
                      <Button variant="ghost" size="sm" onClick={() => setSelected(i)}>
                        Compare <ArrowRight />
                      </Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <Modal title="Invoice comparison" onClose={() => setSelected(null)}>
          <p className="subtext mt-2">
            {selected.supplier} · {selected.number}
          </p>
          <div className="mt-4">
            <Status value={selected.match} />
          </div>
          <div className="detail-list">
            <div>
              <span>Supplier GSTIN</span>
              <strong>{selected.gstin}</strong>
            </div>
            <div>
              <span>Books invoice amount</span>
              <strong>{money(selected.total)}</strong>
            </div>
            <div>
              <span>Sample GSTR-2B amount</span>
              <strong>
                {selected.gstAmount === null ? "Not found" : money(selected.gstAmount)}
              </strong>
            </div>
            <div>
              <span>Amount difference</span>
              <strong className="text-warning">
                {selected.gstAmount === null
                  ? "No comparison available"
                  : money(Math.abs(selected.total - selected.gstAmount))}
              </strong>
            </div>
            <div>
              <span>Recorded GST (CGST + SGST + IGST)</span>
              <strong>{money(selected.cgst + selected.sgst + selected.igst)}</strong>
            </div>
          </div>
          <Notice>
            {selected.match === "Matched"
              ? "Amounts match in the sample records. Have your accountant review applicable eligibility rules."
              : selected.gstAmount === null
                ? "Ask your supplier to confirm the invoice and filing status, then review with your accountant."
                : "Review the original bill and ask your supplier to clarify the amount difference."}
          </Notice>
          <Button
            className="mt-5"
            onClick={() => {
              toast.success("Demo review noted for " + selected.number);
              setSelected(null);
            }}
          >
            Acknowledge review
          </Button>
        </Modal>
      )}
    </>
  );
}
