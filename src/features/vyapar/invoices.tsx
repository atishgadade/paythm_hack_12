import { useState, useRef } from "react";
import { Upload, FileText, Check, Package, ScanLine, ArrowRight, LoaderCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useDemo } from "./store";
import { addInvoice, money, seedInvoices, type Invoice } from "./model";
import { Heading, Notice, Status } from "./ui";
export function Invoices() {
  const { state, update } = useDemo();
  const [draft, setDraft] = useState<Invoice | null>(null);
  const [processing, setProcessing] = useState(false);
  const [fileName, setFileName] = useState("");
  const input = useRef<HTMLInputElement>(null);
  function process(name: string) {
    setFileName(name);
    setProcessing(true);
    setDraft(null);
    window.setTimeout(() => {
      const sample = seedInvoices[0];
      if (sample)
        setDraft({
          ...sample,
          id: "inv-" + Date.now(),
          number: "AGT-2026-" + (1025 + state.invoices.length - 5),
          gstAmount: null,
          match: "Needs review",
        });
      setProcessing(false);
    }, 1600);
  }
  function file(file: File | undefined) {
    if (!file) return;
    if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
      toast.error("Choose a PDF, JPG or PNG invoice.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Choose an invoice smaller than 10 MB.");
      return;
    }
    process(file.name);
  }
  function setNumber(key: "taxable" | "cgst" | "sgst" | "igst", value: string) {
    if (!draft) return;
    const next = { ...draft, [key]: Number(value) };
    setDraft({
      ...next,
      total: Math.round((next.taxable + next.cgst + next.sgst + next.igst) * 100) / 100,
    });
  }
  function save() {
    if (!draft) return;
    if (
      !draft.supplier.trim() ||
      !draft.number.trim() ||
      !draft.date ||
      !/^[0-9]{2}[A-Z0-9]{13}$/.test(draft.gstin)
    ) {
      toast.error("Enter supplier, invoice number, date and a 15-character GSTIN.");
      return;
    }
    try {
      const next = addInvoice(state, draft);
      update(() => next);
      setDraft(null);
      setFileName("");
      toast.success("Invoice confirmed and purchase saved to your ledger.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check invoice details.");
    }
  }
  return (
    <>
      <Heading
        title="Every invoice matters."
        subtitle="Keep your purchase bills organized, and your business a step ahead."
      >
        <span className="demo-badge">TaxMitra · Demo</span>
      </Heading>
      <div className="workspace">
        <section className="panel form-panel">
          <h2>Smart invoice scanner</h2>
          <p className="subtext mb-6">Purchase bills, without the paperwork pile.</p>
          <div
            className="upload-zone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              file(e.dataTransfer.files[0]);
            }}
          >
            {processing ? (
              <LoaderCircle size={38} className="animate-spin" />
            ) : (
              <Upload size={34} />
            )}
            <h3>
              {processing ? "Processing sample invoice…" : fileName || "Drop your invoice here"}
            </h3>
            <p>PDF, JPG or PNG · up to 10 MB</p>
            <input
              type="file"
              ref={input}
              accept="application/pdf,image/jpeg,image/png"
              className="hidden"
              aria-label="Upload invoice"
              onChange={(e) => file(e.target.files?.[0])}
            />
            <Button variant="default" disabled={processing} onClick={() => input.current?.click()}>
              <Upload /> Browse files
            </Button>
          </div>
          <Button
            variant="outline"
            className="w-full mt-4"
            disabled={processing}
            onClick={() => process("Agarwal_Traders_sample.pdf")}
          >
            <FileText /> Try sample invoice
          </Button>
          <div className="mt-5">
            <Notice>
              Extraction uses illustrative sample fields, not OCR. Your document is not sent to a
              server. Confirm the details before saving.
            </Notice>
          </div>
        </section>
        <section className="panel form-panel">
          {draft ? (
            <>
              <span className="demo-badge">Extracted · Sample fields</span>
              <h2 className="mt-4">Review invoice details</h2>
              <div className="form-grid">
                <label className="field wide">
                  Supplier name
                  <input
                    value={draft.supplier}
                    onChange={(e) => setDraft({ ...draft, supplier: e.target.value })}
                  />
                </label>
                <label className="field wide">
                  Supplier GSTIN
                  <input
                    value={draft.gstin}
                    onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })}
                  />
                </label>
                <label className="field">
                  Invoice number
                  <input
                    value={draft.number}
                    onChange={(e) => setDraft({ ...draft, number: e.target.value })}
                  />
                </label>
                <label className="field">
                  Invoice date
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  />
                </label>
                {(["taxable", "cgst", "sgst", "igst"] as const).map((key) => (
                  <label className="field" key={key}>
                    {key === "taxable" ? "Taxable value" : key.toUpperCase()} (₹)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft[key]}
                      onChange={(e) => setNumber(key, e.target.value)}
                    />
                  </label>
                ))}
              </div>
              <div className="detail-list">
                <div>
                  <span>Total invoice amount</span>
                  <strong className="text-lg">{money(draft.total)}</strong>
                </div>
              </div>
              <Button onClick={save} className="w-full">
                <Check /> Confirm invoice & save purchase
              </Button>
            </>
          ) : (
            <div className="py-14 text-center">
              <span className="stat-icon mx-auto mb-4">
                <ScanLine />
              </span>
              <h2>{processing ? "Extracting sample details" : "Your invoice, neatly organized"}</h2>
              <p className="subtext">
                {processing
                  ? "Supplier, taxable value and GST fields will appear here."
                  : "Upload a bill or try the sample to review extracted fields."}
              </p>
            </div>
          )}
        </section>
      </div>
      <section className="panel mt-6">
        <div className="panel-head pb-5">
          <h3>
            Purchase invoices{" "}
            <span className="text-muted-foreground font-normal ml-2">
              {state.invoices.length} sample records
            </span>
          </h3>
          <Button variant="link" asChild size="sm">
            <Link to="/gst">
              GST reconciliation <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Supplier</th>
                <th>Date</th>
                <th>Total amount</th>
                <th>GST comparison</th>
              </tr>
            </thead>
            <tbody>
              {[...state.invoices].reverse().map((i) => (
                <tr key={i.id}>
                  <td>
                    <div className="activity-cell">
                      <Package size={16} className="text-primary" />
                      <strong>{i.number}</strong>
                    </div>
                  </td>
                  <td>{i.supplier}</td>
                  <td>{i.date}</td>
                  <td>{money(i.total)}</td>
                  <td>
                    <Status value={i.match} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
