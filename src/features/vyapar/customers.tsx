import { useState } from "react";
import { Users, Wallet, UserRoundCheck, ArrowRight, CreditCard, QrCode } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Heading, Stat, Status, Modal, Notice } from "./ui";
import { useDemo } from "./store";
import { parties, balance, totals, money, addTransaction, recent, type Party } from "./model";
export function Customers() {
  const { state, update } = useDemo();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Party | null>(null);
  const [amount, setAmount] = useState("");
  const [qr, setQr] = useState(false);
  function payment() {
    if (!selected) return;
    try {
      const next = addTransaction(state, {
        id: "PAY-" + Date.now(),
        merchantId: "DEMO-1024",
        partyId: selected.id,
        kind: "Payment",
        amount: Number(amount),
        description: qr ? "Simulated QR settlement" : "Customer payment received",
        date: new Date().toISOString().slice(0, 10),
        source: "Manual",
        status: "Collected",
      });
      update(() => next);
      setAmount("");
      setQr(false);
      toast.success("Demo payment recorded. Balance updated.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Check payment amount.");
    }
  }
  return (
    <>
      <Heading
        title="Good relationships. Clear balances."
        subtitle="Your customers and their Udhar, all in one place."
      >
        <span className="demo-badge">Sample customer ledger</span>
      </Heading>
      <div className="stats-grid">
        <Stat
          label="Total Customers"
          value="42"
          icon={Users}
          trend="7 featured"
          note="sample profiles"
        />
        <Stat
          label="Pending Customers"
          value={String(
            11 + parties.filter((p) => p.role === "Customer" && balance(state, p.id) > 0).length,
          )}
          icon={UserRoundCheck}
          trend="With outstanding dues"
          note=""
          tone="warning"
          warning
        />
        <Stat
          label="Total Outstanding"
          value={money(totals(state).udhar)}
          icon={Wallet}
          trend="Across your customers"
          note=""
          tone="warning"
          warning
        />
      </div>
      <div className="toolbar">
        <input
          className="filter-input"
          aria-label="Search customers"
          placeholder="Search customer name or phone..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="text-xs text-muted-foreground">Showing featured sample customers</span>
      </div>
      <section className="panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Customer name</th>
                <th>Phone number</th>
                <th>Total Udhar</th>
                <th>Last transaction</th>
                <th>Payment status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {parties
                .filter(
                  (p) =>
                    p.role === "Customer" &&
                    (p.name + p.phone).toLowerCase().includes(query.toLowerCase()),
                )
                .map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="activity-cell">
                        <span className="avatar">
                          {p.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </span>
                        <strong>{p.name}</strong>
                      </div>
                    </td>
                    <td className="text-muted-foreground">{p.phone}</td>
                    <td className="font-semibold">{money(balance(state, p.id))}</td>
                    <td>
                      {state.transactions.find((t) => t.partyId === p.id)?.date ?? "2026-11-27"}
                    </td>
                    <td>
                      <Status value={balance(state, p.id) > 0 ? "Pending" : "Settled"} />
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelected(p);
                          setAmount("");
                          setQr(false);
                        }}
                      >
                        View details <ArrowRight />
                      </Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)}>
          <p className="subtext mt-2">{selected.phone} · Customer ledger</p>
          <div className="detail-list">
            <div>
              <span>Opening outstanding balance</span>
              <strong>{money(selected.openingBalance)}</strong>
            </div>
            <div>
              <span>New purchases on credit</span>
              <strong>
                {money(
                  state.transactions
                    .filter((t) => t.partyId === selected.id && t.kind === "Credit")
                    .reduce((s, t) => s + t.amount, 0),
                )}
              </strong>
            </div>
            <div>
              <span>Payments recorded in this demo</span>
              <strong>
                {money(
                  state.transactions
                    .filter((t) => t.partyId === selected.id && t.kind === "Payment")
                    .reduce((s, t) => s + t.amount, 0),
                )}
              </strong>
            </div>
            <div>
              <span>Outstanding balance</span>
              <strong className="text-xl text-primary">{money(balance(state, selected.id))}</strong>
            </div>
          </div>
          <h3 className="text-sm font-semibold">Transaction history</h3>
          <div className="table-scroll mt-3">
            <table>
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Type</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {[...state.transactions, ...recent]
                  .filter((t) => t.partyId === selected.id)
                  .map((t) => (
                    <tr key={t.id}>
                      <td>
                        {t.description}
                        <p className="text-[9px] text-muted-foreground mt-1">{t.date}</p>
                      </td>
                      <td>{t.kind}</td>
                      <td>{money(t.amount)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {balance(state, selected.id) > 0 && (
            <>
              <div className="form-grid">
                <label className="field wide">
                  Record demo payment (₹)
                  <input
                    type="number"
                    aria-label="Payment amount"
                    min="0.01"
                    max={balance(state, selected.id)}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </label>
              </div>
              <div className="flex gap-3 flex-wrap">
                <Button disabled={!amount} onClick={payment}>
                  <CreditCard /> Record payment
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setQr(!qr);
                    setAmount(String(balance(state, selected.id)));
                  }}
                >
                  <QrCode /> Simulate QR settlement
                </Button>
              </div>
              {qr && (
                <div className="mt-4">
                  <Notice>
                    QR settlement simulation · No money is transferred. Total payable:{" "}
                    {money(balance(state, selected.id))}. Confirm with “Record payment”.
                  </Notice>
                </div>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
