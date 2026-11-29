import { useState } from "react";
import { Users, Wallet, UserRoundCheck, ArrowRight, CreditCard, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Heading, Stat, Status, Modal } from "./ui";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import { money, totals, type Party } from "./model";

export function Customers() {
  const { parties, transactions, state, addParty, recordCustomerPayment } = useBusiness();
  const tr = useT();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payNote, setPayNote] = useState("");
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newGstin, setNewGstin] = useState("");
  const [newOpening, setNewOpening] = useState("0");
  const [busy, setBusy] = useState(false);

  const customers = parties.filter((p) => p.party_type === "customer");
  const selected: Party | null = selectedId
    ? customers.find((c) => c.id === selectedId) ?? null
    : null;
  const filtered = customers.filter((p) =>
    (p.name + " " + (p.phone ?? "") + " " + (p.gstin ?? ""))
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const pendingCount = customers.filter((p) => Number(p.balance || 0) > 0).length;

  function customerTotalSales(customerId: string) {
    return transactions
      .filter((t) => t.party_id === customerId && t.type === "Sale")
      .reduce((s, t) => s + Number(t.amount || 0), 0);
  }

  async function createCustomer() {
    setBusy(true);
    try {
      await addParty({
        name: newName,
        phone: newPhone,
        gstin: newGstin,
        balance: Number(newOpening) || 0,
        party_type: "customer",
      });
      setAddingCustomer(false);
      setNewName("");
      setNewPhone("");
      setNewGstin("");
      setNewOpening("0");
      toast.success("Customer added to Supabase ledger.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check customer details.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePayment() {
    if (!selected) return;
    setBusy(true);
    try {
      await recordCustomerPayment(
        selected.id,
        Number(payAmount),
        payDate,
        payNote.trim() || "Customer payment received",
      );
      setPayAmount("");
      setPayNote("");
      toast.success("Payment recorded. Balance updated.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check payment amount.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Heading title={tr("customers.title")} subtitle={tr("customers.subtitle")}>
        <Button onClick={() => setAddingCustomer(true)}>
          <Plus /> {tr("customers.addBtn")}
        </Button>
      </Heading>
      <div className="stats-grid">
        <Stat
          label={tr("customers.totalCustomers")}
          value={String(customers.length)}
          icon={Users}
          trend={String(customers.length)}
          note=""
        />
        <Stat
          label={tr("customers.pendingCustomers")}
          value={String(pendingCount)}
          icon={UserRoundCheck}
          trend={tr("overview.withPendingDues")}
          note=""
          tone="warning"
          warning={pendingCount > 0}
        />
        <Stat
          label={tr("customers.totalOutstanding")}
          value={money(totals(state).udhar)}
          icon={Wallet}
          trend={money(totals(state).udhar)}
          note=""
          tone="warning"
          warning={totals(state).udhar > 0}
        />
      </div>
      <div className="toolbar">
        <input
          className="filter-input"
          aria-label="Search customers"
          placeholder={tr("customers.searchPlaceholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="text-xs text-muted-foreground">
          {filtered.length} / {customers.length}
        </span>
      </div>
      <section className="panel">
        <div className="table-scroll">
          {filtered.length === 0 ? (
            <div className="empty">
              {customers.length === 0
                ? "No customers added yet. Click “+ Add Customer” to create your first Udhar ledger."
                : "No customers match your search."}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Customer name</th>
                  <th>Phone</th>
                  <th>GSTIN</th>
                  <th>Total sales</th>
                  <th>Pending Udhar</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const bal = Number(p.balance || 0);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="activity-cell">
                          <span className="avatar">
                            {p.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </span>
                          <strong>{p.name}</strong>
                        </div>
                      </td>
                      <td className="text-muted-foreground">{p.phone || "—"}</td>
                      <td className="text-muted-foreground">{p.gstin || "—"}</td>
                      <td>{money(customerTotalSales(p.id))}</td>
                      <td className="font-semibold">{money(bal)}</td>
                      <td>
                        <Status value={bal > 0 ? "Pending" : "Settled"} />
                      </td>
                      <td>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedId(p.id);
                            setPayAmount("");
                            setPayDate(new Date().toISOString().slice(0, 10));
                            setPayNote("");
                          }}
                        >
                          View details <ArrowRight />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {addingCustomer && (
        <Modal title="Add Customer" onClose={() => setAddingCustomer(false)}>
          <div className="form-grid">
            <label className="field wide">
              Name
              <input
                value={newName}
                placeholder="Customer full name"
                onChange={(e) => setNewName(e.target.value)}
              />
            </label>
            <label className="field">
              Phone
              <input
                type="tel"
                value={newPhone}
                placeholder="+91 ..."
                onChange={(e) => setNewPhone(e.target.value)}
              />
            </label>
            <label className="field">
              Opening Udhar Balance (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={newOpening}
                onChange={(e) => setNewOpening(e.target.value)}
              />
            </label>
            <label className="field wide">
              GSTIN (Optional)
              <input
                maxLength={15}
                value={newGstin}
                placeholder="15-character GSTIN"
                onChange={(e) => setNewGstin(e.target.value.toUpperCase())}
              />
            </label>
          </div>
          <Button disabled={busy} onClick={() => void createCustomer()} className="w-full">
            <Plus /> Save Customer
          </Button>
        </Modal>
      )}

      {selected && (
        <Modal title={selected.name} onClose={() => setSelectedId(null)}>
          <p className="subtext mt-2">
            {selected.phone || "No phone"}
            {selected.gstin ? ` · GSTIN ${selected.gstin}` : ""} · Customer ledger
          </p>
          <div className="detail-list">
            <div>
              <span>Total sales</span>
              <strong>{money(customerTotalSales(selected.id))}</strong>
            </div>
            <div>
              <span>Payments recorded</span>
              <strong>
                {money(
                  transactions
                    .filter((t) => t.party_id === selected.id && t.type === "Payment")
                    .reduce((s, t) => s + Number(t.amount || 0), 0),
                )}
              </strong>
            </div>
            <div>
              <span>Pending Udhar balance</span>
              <strong className="text-xl text-primary">
                {money(Number(selected.balance || 0))}
              </strong>
            </div>
          </div>
          <h3 className="text-sm font-semibold">Transaction history</h3>
          <div className="table-scroll mt-3">
            {transactions.filter((t) => t.party_id === selected.id).length === 0 ? (
              <p className="text-xs text-muted-foreground py-3">
                No transactions recorded for this customer yet.
              </p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Type</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions
                    .filter((t) => t.party_id === selected.id)
                    .map((t) => (
                      <tr key={t.id}>
                        <td>
                          {t.description || t.type}
                          <p className="text-[9px] text-muted-foreground mt-1">
                            {t.date} · {t.payment_status}
                          </p>
                        </td>
                        <td>{t.type}</td>
                        <td>{money(Number(t.amount))}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </div>
          {Number(selected.balance || 0) > 0 && (
            <>
              <div className="form-grid">
                <label className="field">
                  Amount (₹)
                  <input
                    type="number"
                    aria-label="Payment amount"
                    min="0.01"
                    max={Number(selected.balance || 0)}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                  />
                </label>
                <label className="field">
                  Date
                  <input
                    type="date"
                    aria-label="Payment date"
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
              <Button disabled={!payAmount || busy} onClick={() => void handlePayment()}>
                <CreditCard /> Record Payment
              </Button>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
