import { useState } from "react";
import { ShoppingBag, Package, Receipt, TrendingUp, Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useDemo } from "./store";
import { totals, money, recent, parties, addTransaction, type Kind } from "./model";
import { Heading, Stat, Status, Modal } from "./ui";
import { downloadCSV } from "./reports";
export function Expenses() {
  const { state, update } = useDemo();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All categories");
  const [date, setDate] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({
    partyId: "agarwal",
    kind: "Expense" as Kind,
    amount: "",
    description: "",
  });
  const t = totals(state);
  const rows = [...state.transactions, ...recent].filter(
    (row) =>
      (kind === "All categories" || row.kind === kind) &&
      (!date || row.date === date) &&
      (!min || row.amount >= Number(min)) &&
      (!max || row.amount <= Number(max)) &&
      (row.description + (parties.find((p) => p.id === row.partyId)?.name ?? ""))
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  function save() {
    if (!draft.description.trim()) {
      toast.error("Add a description.");
      return;
    }
    try {
      const next = addTransaction(state, {
        ...draft,
        amount: Number(draft.amount),
        id: "TXN-" + Date.now(),
        merchantId: "DEMO-1024",
        date: new Date().toISOString().slice(0, 10),
        source: "Manual",
        status: draft.kind === "Credit" ? "Pending" : "Completed",
      });
      update(() => next);
      setAdding(false);
      toast.success("Record saved to your business ledger.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check your record.");
    }
  }
  return (
    <>
      <Heading
        title="Your business, down to the last rupee."
        subtitle="Sales, purchases, expenses, credit, and payments in one connected ledger."
      >
        <Button
          variant="outline"
          onClick={() =>
            downloadCSV("transactions", [
              ["ID", "Description", "Party", "Category", "Amount", "Date", "Status"],
              ...rows.map((r) => [
                r.id,
                r.description,
                parties.find((p) => p.id === r.partyId)?.name ?? r.partyId,
                r.kind,
                r.amount,
                r.date,
                r.status,
              ]),
            ])
          }
        >
          <Download /> Export CSV
        </Button>
        <Button onClick={() => setAdding(true)}>
          <Plus /> Add record
        </Button>
      </Heading>
      <div className="stats-grid">
        <Stat label="Total Sales" value={money(t.sales)} icon={ShoppingBag} />
        <Stat label="Total Purchases" value={money(t.purchases)} icon={Package} tone="info" />
        <Stat
          label="Total Expenses"
          value={money(t.expenses)}
          icon={Receipt}
          tone="warning"
          trend="This month"
          note=""
          warning
        />
      </div>
      <div className="notice mb-6">
        <TrendingUp size={16} />
        <span>
          Net business activity:{" "}
          <strong className="text-foreground">{money(t.sales - t.purchases - t.expenses)}</strong> ·
          Illustrative sales less purchases and expenses; not a verified profit figure.
        </span>
      </div>
      <div className="toolbar">
        <input
          className="filter-input"
          placeholder="Search description, supplier or customer..."
          aria-label="Search transactions"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="filter-input"
          aria-label="Transaction category"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          {["All categories", "Sale", "Purchase", "Expense", "Credit", "Payment"].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <input
          className="filter-input max-w-40"
          type="date"
          aria-label="Transaction date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <input
          type="number"
          className="filter-input max-w-28"
          placeholder="Min ₹"
          aria-label="Minimum amount"
          value={min}
          onChange={(e) => setMin(e.target.value)}
        />
        <input
          type="number"
          className="filter-input max-w-28"
          placeholder="Max ₹"
          aria-label="Maximum amount"
          value={max}
          onChange={(e) => setMax(e.target.value)}
        />
      </div>
      <section className="panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Transaction</th>
                <th>Customer / Supplier</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.description}</strong>
                    <p className="text-[9px] text-muted-foreground mt-1">
                      {r.id} · {r.source}
                    </p>
                  </td>
                  <td>{parties.find((p) => p.id === r.partyId)?.name ?? r.partyId}</td>
                  <td>{r.kind}</td>
                  <td className="font-semibold">{money(r.amount)}</td>
                  <td>{r.date}</td>
                  <td>
                    <Status value={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <div className="empty">No transactions match these filters.</div>}
        </div>
      </section>
      {adding && (
        <Modal title="Add a business record" onClose={() => setAdding(false)}>
          <div className="form-grid">
            <label className="field">
              Category
              <select
                value={draft.kind}
                onChange={(e) => setDraft({ ...draft, kind: e.target.value as Kind })}
              >
                {["Sale", "Purchase", "Expense", "Credit", "Payment"].map((k) => (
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
            <label className="field wide">
              Amount (₹)
              <input
                type="number"
                min="0.01"
                value={draft.amount}
                onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
              />
            </label>
            <label className="field wide">
              Description
              <input
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </label>
          </div>
          <Button onClick={save}>Confirm & save</Button>
        </Modal>
      )}
    </>
  );
}
