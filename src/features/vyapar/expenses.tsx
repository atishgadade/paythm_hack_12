import { useState } from "react";
import { ShoppingBag, Package, Receipt, TrendingUp, Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import { money, totals, type PaymentStatus, type TransactionType } from "./model";
import { Heading, Stat, Status, Modal } from "./ui";
import { downloadCSV } from "./reports";

export function Expenses() {
  const { parties, transactions, state, saveTransaction } = useBusiness();
  const tr = useT();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({
    partyId: "",
    newPartyName: "",
    type: "Expense" as TransactionType,
    paymentStatus: "Paid" as PaymentStatus,
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    description: "",
  });

  const t = totals(state);
  const rows = transactions.filter(
    (row) =>
      (typeFilter === "All" || row.type === typeFilter) &&
      (statusFilter === "All" || row.payment_status === statusFilter) &&
      (!fromDate || row.date >= fromDate) &&
      (!toDate || row.date <= toDate) &&
      ((row.description ?? "") + " " + (row.party_name ?? ""))
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  async function handleSave() {
    if (!draft.description.trim()) {
      toast.error("Add a description.");
      return;
    }
    setBusy(true);
    try {
      const selectedParty = draft.partyId
        ? parties.find((p) => p.id === draft.partyId)
        : undefined;
      await saveTransaction({
        party_id: selectedParty?.id ?? null,
        party_name: selectedParty?.name ?? draft.newPartyName.trim(),
        type: draft.type,
        payment_status: draft.type === "Payment" ? "Paid" : draft.paymentStatus,
        amount: Number(draft.amount),
        description: draft.description.trim(),
        date: draft.date,
        source: "Manual",
      });
      setAdding(false);
      setDraft({
        partyId: "",
        newPartyName: "",
        type: "Expense",
        paymentStatus: "Paid",
        amount: "",
        date: new Date().toISOString().slice(0, 10),
        description: "",
      });
      toast.success("Record saved to Supabase ledger.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check your record.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading title={tr("expenses.title")} subtitle={tr("expenses.subtitle")}>
        <Button
          variant="outline"
          disabled={rows.length === 0}
          onClick={() =>
            downloadCSV("transactions", [
              ["ID", "Description", "Party", "Type", "Source", "Amount", "Date", "Payment Status"],
              ...rows.map((r) => [
                r.id,
                r.description ?? r.type,
                r.party_name || "Walk-in / Self",
                r.type,
                r.source,
                Number(r.amount),
                r.date,
                r.payment_status,
              ]),
            ])
          }
        >
          <Download /> {tr("common.exportCsv")}
        </Button>
        <Button onClick={() => setAdding(true)}>
          <Plus /> {tr("expenses.addBtn")}
        </Button>
      </Heading>
      <div className="stats-grid">
        <Stat label={tr("overview.totalSales")} value={money(t.sales)} icon={ShoppingBag} trend={money(t.sales)} note="" />
        <Stat label={tr("overview.totalPurchases")} value={money(t.purchases)} icon={Package} tone="info" trend={money(t.purchases)} note="" />
        <Stat
          label={tr("expenses.totalExpenses")}
          value={money(t.expenses)}
          icon={Receipt}
          tone="warning"
          trend={money(t.expenses)}
          note=""
          warning={t.expenses > 0}
        />
      </div>
      <div className="notice mb-6">
        <TrendingUp size={16} />
        <span>
          <strong className="text-foreground">{money(t.sales - t.purchases - t.expenses)}</strong> ·{" "}
          {tr("expenses.subtitle")}
        </span>
      </div>
      <div className="toolbar">
        <input
          className="filter-input"
          placeholder={tr("expenses.searchPlaceholder")}
          aria-label="Search transactions"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="filter-input"
          aria-label="Transaction type filter"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          {["All", "Sale", "Purchase", "Expense", "Payment"].map((k) => (
            <option key={k} value={k}>
              {k === "All" ? "All types" : k}
            </option>
          ))}
        </select>
        <select
          className="filter-input"
          aria-label="Payment status filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {["All", "Paid", "Credit"].map((s) => (
            <option key={s} value={s}>
              {s === "All" ? "All statuses" : s}
            </option>
          ))}
        </select>
        <input
          className="filter-input max-w-40"
          type="date"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
        />
        <input
          className="filter-input max-w-40"
          type="date"
          aria-label="To date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
        />
      </div>
      <section className="panel">
        <div className="table-scroll">
          {rows.length === 0 ? (
            <div className="empty">
              {transactions.length === 0
                ? "No transactions recorded yet. Click “+ Add Manual Entry / Expense” to log your first record."
                : "No transactions match these filters."}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Party</th>
                  <th>Type</th>
                  <th>Source</th>
                  <th>Payment Status</th>
                  <th>Date</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.description || r.type}</strong>
                    </td>
                    <td>{r.party_name || "Walk-in / Self"}</td>
                    <td>
                      <Status value={r.type} />
                    </td>
                    <td>
                      <span className="status info">{r.source}</span>
                    </td>
                    <td>
                      <Status value={r.payment_status} />
                    </td>
                    <td>{r.date}</td>
                    <td className="font-semibold">{money(Number(r.amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      {adding && (
        <Modal title="Add Manual Entry / Expense" onClose={() => setAdding(false)}>
          <div className="form-grid">
            <label className="field">
              Transaction Type
              <select
                value={draft.type}
                onChange={(e) => {
                  const nextType = e.target.value as TransactionType;
                  setDraft({
                    ...draft,
                    type: nextType,
                    paymentStatus: nextType === "Payment" ? "Paid" : draft.paymentStatus,
                  });
                }}
              >
                {["Sale", "Purchase", "Expense", "Payment"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Payment Status
              <select
                value={draft.paymentStatus}
                disabled={draft.type === "Payment"}
                onChange={(e) =>
                  setDraft({ ...draft, paymentStatus: e.target.value as PaymentStatus })
                }
              >
                <option value="Paid">Paid</option>
                <option value="Credit">Credit</option>
              </select>
            </label>
            <label className="field wide">
              Customer / Supplier
              <select
                value={draft.partyId}
                onChange={(e) => setDraft({ ...draft, partyId: e.target.value })}
              >
                <option value="">Walk-in / New party</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.party_type})
                  </option>
                ))}
              </select>
            </label>
            {!draft.partyId && (
              <label className="field wide">
                New party name (optional)
                <input
                  value={draft.newPartyName}
                  placeholder="Leave blank for walk-in / general expense"
                  onChange={(e) => setDraft({ ...draft, newPartyName: e.target.value })}
                />
              </label>
            )}
            <label className="field">
              Amount (₹)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={draft.amount}
                onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
              />
            </label>
            <label className="field">
              Date
              <input
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              />
            </label>
            <label className="field wide">
              Description
              <input
                value={draft.description}
                placeholder="e.g. Shop rent, stock bill, counter sale"
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </label>
          </div>
          <Button disabled={busy} onClick={() => void handleSave()}>
            Confirm & Save
          </Button>
        </Modal>
      )}
    </>
  );
}
