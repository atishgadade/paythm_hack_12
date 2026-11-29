import { useState } from "react";
import { Download, Printer, FileText, CalendarDays, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import { money } from "./model";
import { Heading, Notice, Status } from "./ui";

export function downloadCSV(name: string, rows: (string | number)[][]) {
  const csv =
    "\uFEFF" +
    rows
      .map((row) => row.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(","))
      .join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "VyaparMitra-" + name.toLowerCase().replaceAll(/\s+/g, "-") + ".csv";
  anchor.click();
  URL.revokeObjectURL(url);
  toast.success("CSV exported.");
}

type ReportTab =
  | "Sales Register"
  | "Purchase & GST ITC Summary"
  | "Customer Udhar Statement";

type PeriodOption = "This Month" | "Last 30 Days" | "All Time" | "Custom Range";

const tabs: ReportTab[] = [
  "Sales Register",
  "Purchase & GST ITC Summary",
  "Customer Udhar Statement",
];

function isInPeriod(
  isoDate: string,
  period: PeriodOption,
  customFrom: string,
  customTo: string,
) {
  if (period === "All Time") return true;
  const now = new Date();
  if (period === "This Month") {
    const monthPrefix = now.toISOString().slice(0, 7);
    return isoDate.startsWith(monthPrefix);
  }
  if (period === "Last 30 Days") {
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - 30);
    return isoDate >= cutoff.toISOString().slice(0, 10);
  }
  if (customFrom && isoDate < customFrom) return false;
  if (customTo && isoDate > customTo) return false;
  return true;
}

export function Reports() {
  const { merchant, parties, transactions, invoices } = useBusiness();
  const tr = useT();
  const [tab, setTab] = useState<ReportTab>("Sales Register");
  const [period, setPeriod] = useState<PeriodOption>("This Month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const shopName = merchant?.business_name.trim() || "My Business";
  const periodLabel =
    period === "Custom Range"
      ? `${customFrom || "Start"} to ${customTo || "Today"}`
      : period;

  const salesRows = transactions.filter(
    (t) => t.type === "Sale" && isInPeriod(t.date, period, customFrom, customTo),
  );
  const invoiceRows = invoices.filter((i) =>
    isInPeriod(i.invoice_date, period, customFrom, customTo),
  );
  const customerRows = parties.filter((p) => p.party_type === "customer");

  const totalSales = salesRows.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalTaxable = invoiceRows.reduce((s, i) => s + Number(i.taxable_value || 0), 0);
  const totalGst = invoiceRows.reduce((s, i) => s + Number(i.tax_amount || 0), 0);
  const totalUdhar = customerRows.reduce((s, c) => s + Math.max(0, Number(c.balance || 0)), 0);

  function handleDownloadCSV() {
    if (tab === "Sales Register") {
      downloadCSV("sales-register", [
        ["Date", "Party", "Description", "Payment Status", "Source", "Amount (INR)"],
        ...salesRows.map((r) => [
          r.date,
          r.party_name || "Walk-in / Self",
          r.description ?? r.type,
          r.payment_status,
          r.source,
          Number(r.amount),
        ]),
        ["TOTAL", "", "", "", "", totalSales],
      ]);
      return;
    }

    if (tab === "Purchase & GST ITC Summary") {
      downloadCSV("purchase-gst-itc-summary", [
        [
          "Date",
          "Invoice No",
          "Supplier",
          "GSTIN",
          "Taxable Value",
          "CGST (50%)",
          "SGST (50%)",
          "Total Tax",
          "Total",
          "Status",
        ],
        ...invoiceRows.map((i) => {
          const tax = Number(i.tax_amount || 0);
          const half = Math.round((tax / 2) * 100) / 100;
          return [
            i.invoice_date,
            i.invoice_number,
            i.supplier_name,
            i.supplier_gstin || "",
            Number(i.taxable_value),
            half,
            half,
            tax,
            Number(i.total),
            i.reconciliation_status,
          ];
        }),
        [
          "TOTAL",
          "",
          "",
          "",
          totalTaxable,
          Math.round((totalGst / 2) * 100) / 100,
          Math.round((totalGst / 2) * 100) / 100,
          totalGst,
          totalTaxable + totalGst,
          "",
        ],
      ]);
      return;
    }

    downloadCSV("customer-udhar-statement", [
      ["Customer", "Phone", "GSTIN", "Pending Udhar (INR)"],
      ...customerRows.map((c) => [
        c.name,
        c.phone || "",
        c.gstin || "",
        Number(c.balance || 0),
      ]),
      ["TOTAL", "", "", totalUdhar],
    ]);
  }

  return (
    <>
      <Heading title={tr("reports.title")} subtitle={tr("reports.subtitle")}>
        <Button variant="outline" className="no-print" onClick={() => window.print()}>
          <Printer /> {tr("reports.printPdf")}
        </Button>
        <Button className="no-print" onClick={handleDownloadCSV}>
          <Download /> {tr("reports.downloadCsv")}
        </Button>
      </Heading>

      <div className="no-print mb-5">
        <Notice>
          Select a reporting period and tab below to preview, download CSV, or print a clean PDF for
          your CA.
        </Notice>
      </div>

      <div className="toolbar no-print">
        <select
          aria-label="Report period"
          className="filter-input"
          value={period}
          onChange={(e) => setPeriod(e.target.value as PeriodOption)}
        >
          {(["This Month", "Last 30 Days", "All Time", "Custom Range"] as const).map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        {period === "Custom Range" && (
          <>
            <input
              type="date"
              aria-label="Period start date"
              className="filter-input max-w-40"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
            />
            <input
              type="date"
              aria-label="Period end date"
              className="filter-input max-w-40"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
            />
          </>
        )}
      </div>

      <div className="report-grid mt-4">
        <aside className="report-menu no-print">
          {tabs.map((c) => (
            <Button
              key={c}
              variant={tab === c ? "secondary" : "ghost"}
              onClick={() => setTab(c)}
            >
              <FileText />
              {c}
            </Button>
          ))}
        </aside>
        <section className="panel report-preview">
          <div className="flex justify-between items-start gap-4">
            <div>
              <div className="brand-paytm mb-2">Paytm VyaparMitra</div>
              <h2>{tab}</h2>
              <p className="subtext mt-2">{shopName}</p>
            </div>
            <span className="demo-badge">{periodLabel}</span>
          </div>
          <div className="report-rule" />
          <div className="flex justify-between gap-5 text-xs text-muted-foreground mb-5">
            <span>
              {merchant?.business_type || "Merchant Account"}
              {merchant?.gstin ? ` · GSTIN ${merchant.gstin}` : ""}
              <br />
              {merchant?.contact_identifier || ""}
            </span>
            <span className="flex items-start gap-2">
              <CalendarDays size={14} />
              {periodLabel}
            </span>
          </div>

          {tab === "Sales Register" && (
            <div className="table-scroll">
              {salesRows.length === 0 ? (
                <div className="empty">No sales recorded for {periodLabel}.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesRows.map((r) => (
                      <tr key={r.id}>
                        <td>{r.date}</td>
                        <td>{r.party_name || "Walk-in / Self"}</td>
                        <td>{r.description || "Sale"}</td>
                        <td>
                          <Status value={r.payment_status} />
                        </td>
                        <td className="font-semibold">{money(Number(r.amount))}</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={4} className="font-semibold">
                        Total Sales
                      </td>
                      <td className="font-bold text-primary">{money(totalSales)}</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === "Purchase & GST ITC Summary" && (
            <div className="table-scroll">
              {invoiceRows.length === 0 ? (
                <div className="empty">No purchase invoices recorded for {periodLabel}.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Supplier</th>
                      <th>Taxable Value</th>
                      <th>CGST (50%)</th>
                      <th>SGST (50%)</th>
                      <th>Total Tax</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceRows.map((i) => {
                      const tax = Number(i.tax_amount || 0);
                      const half = Math.round((tax / 2) * 100) / 100;
                      return (
                        <tr key={i.id}>
                          <td>
                            <strong>{i.invoice_number}</strong>
                            <p className="text-[9px] text-muted-foreground">{i.invoice_date}</p>
                          </td>
                          <td>{i.supplier_name}</td>
                          <td>{money(Number(i.taxable_value))}</td>
                          <td>{money(half)}</td>
                          <td>{money(half)}</td>
                          <td className="font-semibold">{money(tax)}</td>
                          <td>
                            <Status value={i.reconciliation_status} />
                          </td>
                        </tr>
                      );
                    })}
                    <tr>
                      <td colSpan={2} className="font-semibold">
                        Totals
                      </td>
                      <td className="font-semibold">{money(totalTaxable)}</td>
                      <td className="font-semibold">{money(totalGst / 2)}</td>
                      <td className="font-semibold">{money(totalGst / 2)}</td>
                      <td className="font-bold text-primary">{money(totalGst)}</td>
                      <td />
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === "Customer Udhar Statement" && (
            <div className="table-scroll">
              {customerRows.length === 0 ? (
                <div className="empty">No customers added yet.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Phone</th>
                      <th>GSTIN</th>
                      <th>Pending Udhar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customerRows.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.name}</strong>
                        </td>
                        <td>{c.phone || "—"}</td>
                        <td>{c.gstin || "—"}</td>
                        <td className="font-semibold">{money(Number(c.balance || 0))}</td>
                      </tr>
                    ))}
                    <tr>
                      <td colSpan={3} className="font-semibold">
                        Total Outstanding Udhar
                      </td>
                      <td className="font-bold text-primary">{money(totalUdhar)}</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          )}

          <p className="subtext mt-6">
            Prepared for accountant review. Potential ITC reflects GST recorded on saved bills.
          </p>
          <div className="flex items-center gap-2 mt-4 text-xs text-primary">
            <Check size={14} />
            Synced with your live Supabase ledger records
          </div>
        </section>
      </div>
    </>
  );
}
