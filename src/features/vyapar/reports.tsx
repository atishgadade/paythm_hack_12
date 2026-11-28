import { useState } from "react";
import { Download, Send, FileText, Check, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useDemo } from "./store";
import { totals, money, parties, balance } from "./model";
import { Heading, Notice, Modal } from "./ui";
export function downloadCSV(name: string, rows: (string | number)[][]) {
  const csv =
    "\uFEFF" +
    rows
      .map((row) => row.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(","))
      .join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "VyaparMitra-demo-" + name + ".csv";
  anchor.click();
  URL.revokeObjectURL(url);
  toast.success("Demo CSV exported.");
}
const categories = [
  "Monthly Financial Summary",
  "Sales Report",
  "Purchase Report",
  "Expense Report",
  "Customer Udhar Report",
  "GST Summary",
  "ITC Reconciliation Report",
];
export function Reports() {
  const { state } = useDemo();
  const t = totals(state);
  const [category, setCategory] = useState(categories[0] ?? "Monthly Financial Summary");
  const [share, setShare] = useState(false);
  const [email, setEmail] = useState("");
  const rows =
    category === "Customer Udhar Report"
      ? parties
          .filter((p) => p.role === "Customer")
          .map((p) => [p.name, money(balance(state, p.id))])
      : category === "ITC Reconciliation Report"
        ? state.invoices.map((i) => [i.number, i.match])
        : category === "Sales Report"
          ? [["Total sales", money(t.sales)]]
          : category === "Purchase Report"
            ? [
                ["Total purchases", money(t.purchases)],
                ...state.invoices.map((i) => [i.supplier + " · " + i.number, money(i.total)]),
              ]
            : category === "Expense Report"
              ? [["Total expenses", money(t.expenses)]]
              : category === "GST Summary"
                ? [
                    ["Potential ITC (subject to review)", money(t.itc)],
                    ["Pending invoices", String(t.pending)],
                    ["Featured sample invoices", String(state.invoices.length)],
                  ]
                : [
                    ["Total sales", money(t.sales)],
                    ["Total purchases", money(t.purchases)],
                    ["Total expenses", money(t.expenses)],
                    ["Payments collected", money(t.collected)],
                    ["Outstanding Udhar", money(t.udhar)],
                    ["Potential ITC (subject to review)", money(t.itc)],
                    ["Pending invoices", String(t.pending)],
                  ];
  function exportReport() {
    downloadCSV(category, [
      ["Paytm VyaparMitra · DEMO SUMMARY"],
      ["Merchant", state.profile.shop],
      ["Merchant ID", "DEMO-1024"],
      ["Period", "November 2026"],
      ["Report", category],
      ["Metric / Record", "Value / Status"],
      ...rows.map((r) => [r[0] ?? "", r[1] ?? ""]),
      ["Disclaimer", "Sample records only. Potential ITC requires professional review."],
    ]);
  }
  return (
    <>
      <Heading
        title="Clear numbers. Confident conversations."
        subtitle="A business summary your accountant can start with."
      >
        <Button variant="outline" onClick={() => setShare(true)}>
          <Send /> Share with CA
        </Button>
        <Button onClick={exportReport}>
          <Download /> Export CSV
        </Button>
      </Heading>
      <Notice>
        All reports are demo summaries based on illustrative opening totals and confirmed sample
        records. Not a filed GST return or verified financial statement.
      </Notice>
      <div className="report-grid mt-6">
        <aside className="report-menu">
          {categories.map((c) => (
            <Button
              key={c}
              variant={category === c ? "secondary" : "ghost"}
              onClick={() => setCategory(c)}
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
              <h2>{category}</h2>
              <p className="subtext mt-2">{state.profile.shop}</p>
            </div>
            <span className="demo-badge">Demo summary</span>
          </div>
          <div className="report-rule" />
          <div className="flex justify-between gap-5 text-xs text-muted-foreground mb-5">
            <span>
              Merchant ID: DEMO-1024
              <br />
              Retail / Kirana · Demo GST profile
            </span>
            <span className="flex items-start gap-2">
              <CalendarDays size={14} />
              November 2026
            </span>
          </div>
          <div className="detail-list">
            {rows.map((r, i) => (
              <div key={i}>
                <span>{r[0]}</span>
                <strong>{r[1]}</strong>
              </div>
            ))}
          </div>
          <p className="subtext">
            Prepared for accountant review. Potential ITC is illustrative and subject to applicable
            GST eligibility checks.
          </p>
          <div className="flex items-center gap-2 mt-6 text-xs text-primary">
            <Check size={14} />
            Includes confirmed voice and invoice records
          </div>
        </section>
      </div>
      {share && (
        <Modal title="Share demo summary with your CA" onClose={() => setShare(false)}>
          <p className="subtext mt-3">
            Export the CSV and attach it to your email. No email is sent automatically.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              exportReport();
              const subject = encodeURIComponent("Demo business summary · " + state.profile.shop);
              const body = encodeURIComponent(
                "Please find my downloaded VyaparMitra demo CSV attached. It contains illustrative records for review, not a filed return.",
              );
              window.location.href = `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;
              setShare(false);
            }}
          >
            <label className="field mt-6 mb-5">
              Accountant email
              <input
                type="email"
                required
                value={email}
                placeholder="accountant@example.com"
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <Button type="submit">
              <Send /> Export & open email draft
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}
