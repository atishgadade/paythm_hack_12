import { useEffect, useRef, useState } from "react";
import { Upload, Check, Package, ScanLine, ArrowRight, X, LoaderCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import { extractInvoiceWithGemini } from "@/lib/aiServices";
import { money } from "./model";
import { Heading, Notice, Status } from "./ui";

interface InvoiceFormState {
  supplier_name: string;
  supplier_gstin: string;
  invoice_number: string;
  invoice_date: string;
  taxable_value: string;
  tax_amount: string;
}

function createEmptyForm(): InvoiceFormState {
  return {
    supplier_name: "",
    supplier_gstin: "",
    invoice_number: "",
    invoice_date: new Date().toISOString().slice(0, 10),
    taxable_value: "",
    tax_amount: "",
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

export function Invoices() {
  const { invoices, saveInvoice } = useBusiness();
  const tr = useT();
  const [form, setForm] = useState<InvoiceFormState | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleFile(uploaded: File | undefined) {
    if (!uploaded) return;
    if (!["application/pdf", "image/jpeg", "image/png"].includes(uploaded.type)) {
      toast.error("Choose a PDF, JPG or PNG invoice.");
      return;
    }
    if (uploaded.size > 10 * 1024 * 1024) {
      toast.error("Choose an invoice smaller than 10 MB.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(uploaded));
    setFileName(uploaded.name);
    setFileType(uploaded.type);
    setForm(createEmptyForm());
    setExtracting(true);

    try {
      const base64 = await fileToBase64(uploaded);
      const extracted = await extractInvoiceWithGemini(base64, uploaded.type);
      setForm({
        supplier_name: extracted.supplier_name,
        supplier_gstin: extracted.supplier_gstin,
        invoice_number: extracted.invoice_number,
        invoice_date: extracted.invoice_date,
        taxable_value: extracted.taxable_value > 0 ? String(extracted.taxable_value) : "",
        tax_amount: extracted.tax_amount >= 0 ? String(extracted.tax_amount) : "",
      });
      toast.success("Invoice fields extracted with Gemini OCR. Please review before saving.");
    } catch (err) {
      toast.warning(
        err instanceof Error
          ? `Could not auto-extract invoice (${err.message}). Enter fields manually.`
          : "Enter invoice fields manually.",
      );
    } finally {
      setExtracting(false);
    }
  }

  function resetUpload() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFileName("");
    setFileType("");
    setForm(null);
    setExtracting(false);
  }

  const taxableNum = Number(form?.taxable_value || 0);
  const taxNum = Number(form?.tax_amount || 0);
  const calculatedTotal =
    Number.isFinite(taxableNum) && Number.isFinite(taxNum)
      ? Math.round((taxableNum + taxNum) * 100) / 100
      : 0;

  async function handleSave() {
    if (!form) return;
    setSaving(true);
    try {
      await saveInvoice({
        supplier_name: form.supplier_name,
        supplier_gstin: form.supplier_gstin,
        invoice_number: form.invoice_number,
        invoice_date: form.invoice_date,
        taxable_value: Number(form.taxable_value),
        tax_amount: Number(form.tax_amount || 0),
        total: calculatedTotal,
      });
      resetUpload();
      toast.success("Invoice saved to Supabase and recorded as a Purchase.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check invoice details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Heading title={tr("invoices.title")} subtitle={tr("invoices.subtitle")} />
      <div className="workspace">
        <section className="panel form-panel">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2>{tr("invoices.previewTitle")}</h2>
              <p className="subtext">
                {fileName || tr("invoices.subtitle")}
              </p>
            </div>
            {previewUrl && (
              <Button variant="ghost" size="sm" onClick={resetUpload}>
                <X /> {tr("common.cancel")}
              </Button>
            )}
          </div>

          {previewUrl ? (
            <div className="rounded-lg border border-border bg-background overflow-hidden">
              {fileType === "application/pdf" ? (
                <iframe
                  title="Uploaded invoice PDF preview"
                  src={previewUrl}
                  className="w-full h-[460px] border-0"
                />
              ) : (
                <img
                  src={previewUrl}
                  alt={fileName || "Uploaded invoice preview"}
                  className="w-full max-h-[460px] object-contain bg-white"
                />
              )}
            </div>
          ) : (
            <div
              className="upload-zone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFile(e.dataTransfer.files[0]);
              }}
            >
              <Upload size={34} />
              <h3>{tr("invoices.dropTitle")}</h3>
              <p>PDF, JPG or PNG · up to 10 MB</p>
              <input
                type="file"
                ref={input}
                accept="application/pdf,image/jpeg,image/png"
                className="hidden"
                aria-label="Upload invoice"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              <Button variant="default" onClick={() => input.current?.click()}>
                <Upload /> {tr("invoices.browse")}
              </Button>
            </div>
          )}

          {!form && (
            <Button
              variant="outline"
              className="w-full mt-4"
              onClick={() => setForm(createEmptyForm())}
            >
              {tr("invoices.manualBtn")}
            </Button>
          )}

          <div className="mt-5">
            <Notice>{tr("invoices.subtitle")}</Notice>
          </div>
        </section>

        <section className="panel form-panel">
          {form ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="demo-badge">
                  {fileName ? fileName : tr("invoices.detailsTitle")}
                </span>
                {extracting && (
                  <span className="text-xs text-primary flex items-center gap-1.5">
                    <LoaderCircle size={13} className="animate-spin" />
                    Scanning…
                  </span>
                )}
              </div>
              <h2 className="mt-4">{tr("invoices.detailsTitle")}</h2>
              <div className="form-grid">
                <label className="field wide">
                  {tr("invoices.supplierName")}
                  <input
                    value={form.supplier_name}
                    placeholder="Supplier legal or trade name"
                    onChange={(e) => setForm({ ...form, supplier_name: e.target.value })}
                  />
                </label>
                <label className="field wide">
                  {tr("invoices.supplierGstin")}
                  <input
                    value={form.supplier_gstin}
                    maxLength={15}
                    placeholder="15-character GSTIN (optional)"
                    onChange={(e) =>
                      setForm({ ...form, supplier_gstin: e.target.value.toUpperCase() })
                    }
                  />
                </label>
                <label className="field">
                  {tr("invoices.invoiceNo")}
                  <input
                    value={form.invoice_number}
                    placeholder="e.g. INV-2026-001"
                    onChange={(e) => setForm({ ...form, invoice_number: e.target.value })}
                  />
                </label>
                <label className="field">
                  {tr("invoices.invoiceDate")}
                  <input
                    type="date"
                    value={form.invoice_date}
                    onChange={(e) => setForm({ ...form, invoice_date: e.target.value })}
                  />
                </label>
                <label className="field">
                  {tr("invoices.taxable")}
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={form.taxable_value}
                    onChange={(e) => setForm({ ...form, taxable_value: e.target.value })}
                  />
                </label>
                <label className="field">
                  {tr("invoices.gstAmount")}
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form.tax_amount}
                    onChange={(e) => setForm({ ...form, tax_amount: e.target.value })}
                  />
                </label>
              </div>
              <div className="detail-list">
                <div>
                  <span>{tr("invoices.totalAuto")}</span>
                  <strong className="text-lg">{money(calculatedTotal)}</strong>
                </div>
              </div>
              <Button
                disabled={saving || extracting}
                onClick={() => void handleSave()}
                className="w-full"
              >
                {saving ? <LoaderCircle className="animate-spin" /> : <Check />} {tr("invoices.confirmSave")}
              </Button>
            </>
          ) : (
            <div className="py-14 text-center">
              <span className="stat-icon mx-auto mb-4">
                <ScanLine />
              </span>
              <h2>{tr("invoices.detailsTitle")}</h2>
              <p className="subtext">{tr("invoices.subtitle")}</p>
            </div>
          )}
        </section>
      </div>
      <section className="panel mt-6">
        <div className="panel-head pb-5">
          <h3>
            {tr("invoices.savedList")}{" "}
            <span className="text-muted-foreground font-normal ml-2">
              {invoices.length}
            </span>
          </h3>
          <Button variant="link" asChild size="sm">
            <Link to="/gst">
              {tr("nav.gst")} <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="table-scroll">
          {invoices.length === 0 ? (
            <div className="empty">No purchase invoices saved yet.</div>
          ) : (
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
                {invoices.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <div className="activity-cell">
                        <Package size={16} className="text-primary" />
                        <strong>{i.invoice_number}</strong>
                      </div>
                    </td>
                    <td>{i.supplier_name}</td>
                    <td>{i.invoice_date}</td>
                    <td>{money(Number(i.total))}</td>
                    <td>
                      <Status value={i.reconciliation_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
