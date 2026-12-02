import { Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ShoppingBag,
  Package,
  Users,
  Wallet,
  BadgeIndianRupee,
  FileClock,
  Mic,
  Upload,
  ShieldCheck,
  FileDown,
  ArrowRight,
  CircleCheck,
  FileText,
  TriangleAlert,
  TrendingUp,
  ScanFace,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import { money, totals } from "./model";
import { Heading, Stat, Status } from "./ui";
import { CounterScannerWidget } from "./CounterScannerWidget";

function buildWindowSeries(
  transactions: { date: string; type: string; amount: number }[],
  offsetDays: number,
  locale: string,
) {
  const days: { day: string; sales: number; purchases: number }[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i - offsetDays);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString(locale, { weekday: "short" });
    const dayTxns = transactions.filter((t) => t.date === iso);
    const sales = dayTxns
      .filter((t) => t.type === "Sale")
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const purchases = dayTxns
      .filter((t) => t.type === "Purchase")
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    days.push({ day: label, sales, purchases });
  }
  return days;
}

export function Overview() {
  const { session, merchant, preferences, state } = useBusiness();
  const tr = useT();
  const t = totals(state);
  const [period, setPeriod] = useState("this");

  const meta = (session?.user?.user_metadata ?? {}) as Record<string, unknown>;
  const resolvedOwner =
    merchant?.owner_name.trim() ||
    (typeof meta["owner_name"] === "string" ? meta["owner_name"].trim() : "") ||
    "Merchant";
  const ownerFirst = resolvedOwner.split(/\s+/)[0] || "Merchant";
  const locale =
    preferences.language === "Hindi"
      ? "hi-IN"
      : preferences.language === "Marathi"
        ? "mr-IN"
        : "en-IN";
  const currentMonthLabel = new Date().toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

  const data = buildWindowSeries(
    state.transactions,
    period === "this" ? 0 : 7,
    locale,
  );

  const pendingCustomers = state.parties.filter(
    (p) => p.party_type === "customer" && Number(p.balance || 0) > 0,
  ).length;
  const matchedInvoices = state.invoices.filter(
    (i) => i.reconciliation_status === "Matched",
  ).length;

  const paidSales = state.transactions
    .filter((tx) => tx.type === "Sale" && tx.payment_status === "Paid")
    .reduce((s, tx) => s + Number(tx.amount || 0), 0);
  const udharPayments = state.transactions
    .filter((tx) => tx.type === "Payment")
    .reduce((s, tx) => s + Number(tx.amount || 0), 0);

  const collectionBase = paidSales + udharPayments + t.udhar;
  const paidPct = collectionBase > 0 ? (paidSales / collectionBase) * 100 : 0;
  const paymentPct = collectionBase > 0 ? (udharPayments / collectionBase) * 100 : 0;
  const collectionRate =
    t.collected + t.udhar > 0
      ? Math.round((t.collected / (t.collected + t.udhar)) * 1000) / 10
      : 0;

  const donutBackground =
    collectionBase > 0
      ? `conic-gradient(var(--primary) 0 ${paidPct}%, var(--info) ${paidPct}% ${paidPct + paymentPct}%, var(--warning) ${paidPct + paymentPct}% 100%)`
      : "conic-gradient(var(--border) 0 100%)";

  const periodSales = data.reduce((s, d) => s + d.sales, 0);
  const periodPurchases = data.reduce((s, d) => s + d.purchases, 0);

  return (
    <>
      <Heading title={`${tr("overview.welcome")}, ${ownerFirst}!`} subtitle={tr("overview.subtitle")}>
        <Button variant="outline" size="sm" asChild>
          <Link to="/reports">
            <FileDown /> {tr("overview.exportReport")}
          </Link>
        </Button>
      </Heading>
      <div className="stats-grid">
        <Stat
          label={tr("overview.totalSales")}
          value={money(t.sales)}
          icon={ShoppingBag}
          trend={
            state.transactions.length
              ? `${state.transactions.filter((x) => x.type === "Sale").length}`
              : "0"
          }
          note=""
        />
        <Stat
          label={tr("overview.totalPurchases")}
          value={money(t.purchases)}
          icon={Package}
          trend={state.invoices.length ? `${state.invoices.length}` : "0"}
          note=""
          tone="info"
        />
        <Stat
          label={tr("overview.outstandingUdhar")}
          value={money(t.udhar)}
          icon={Users}
          trend={`${pendingCustomers}`}
          note={tr("overview.withPendingDues")}
          tone="warning"
          warning={pendingCustomers > 0}
        />
        <Stat
          label={tr("overview.paymentsCollected")}
          value={money(t.collected)}
          icon={Wallet}
          trend={`${collectionRate}%`}
          note={tr("overview.collectionRate")}
        />
        <Stat
          label={tr("overview.potentialItc")}
          value={money(t.itc)}
          icon={BadgeIndianRupee}
          trend={`${matchedInvoices}`}
          note={tr("overview.onMatchedBills")}
        />
        <Stat
          label={tr("overview.pendingInvoices")}
          value={String(t.pending)}
          icon={FileClock}
          trend={t.pending > 0 ? tr("overview.needsReview") : tr("overview.allClear")}
          note=""
          tone="warning"
          warning={t.pending > 0}
        />
      </div>
      <div className="section-caption">
        <h2>{tr("overview.businessPerformance")}</h2>
        <span>{currentMonthLabel}</span>
      </div>
      <div className="performance-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>{tr("overview.salesPurchases")}</h3>
              <p>{tr("overview.salesPurchasesSub")}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="legend">
                <span>
                  <i />
                  {tr("overview.totalSales")}
                </span>
                <span>
                  <i className="purchase" />
                  {tr("overview.totalPurchases")}
                </span>
              </div>
              <select
                aria-label="Chart period"
                className="bg-card border border-border rounded-md text-[10px] p-1.5 text-muted-foreground"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                <option value="this">{tr("overview.thisWeek")}</option>
                <option value="last">{tr("overview.lastWeek")}</option>
              </select>
            </div>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 15, right: 15, left: 0, bottom: 8 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="purchaseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--info)" stopOpacity={0.08} />
                    <stop offset="100%" stopColor="var(--info)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
                  tickFormatter={(v) => "₹" + Number(v) / 1000 + "k"}
                  width={53}
                />
                <Tooltip formatter={(v) => money(Number(v))} />
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="sales"
                  name={tr("overview.totalSales")}
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                />
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="purchases"
                  name={tr("overview.totalPurchases")}
                  stroke="var(--info)"
                  strokeWidth={2}
                  fill="url(#purchaseFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footer">
            <span>
              {periodSales === 0 && periodPurchases === 0
                ? tr("overview.salesPurchasesSub")
                : `${tr("overview.totalSales")}: ${money(periodSales)} · ${tr("overview.totalPurchases")}: ${money(periodPurchases)}`}
            </span>
            <strong>
              <TrendingUp size={11} className="inline mr-1" />
              {money(periodSales)}
            </strong>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>{tr("overview.paymentCollection")}</h3>
              <p>{tr("overview.paymentCollectionSub")}</p>
            </div>
            <Button variant="ghost" size="icon" asChild title={tr("overview.viewAll")}>
              <Link to="/expenses">
                <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="collection-body">
            <div className="collection-donut" style={{ background: donutBackground }}>
              <div className="donut-label">
                {tr("overview.totalCollected")}
                <strong>{money(t.collected)}</strong>
                {tr("overview.recorded")}
              </div>
            </div>
            <div className="collection-legend">
              <div>
                <i />
                <span>{tr("overview.paidSales")}</span>
                <strong>{money(paidSales)}</strong>
              </div>
              <div>
                <i className="cash" />
                <span>{tr("overview.udharPayments")}</span>
                <strong>{money(udharPayments)}</strong>
              </div>
              <div>
                <i className="credit" />
                <span>{tr("overview.outstandingUdhar")}</span>
                <strong>{money(t.udhar)}</strong>
              </div>
            </div>
          </div>
          <div className="chart-footer">
            <span>{tr("overview.collectionRate")}</span>
            <strong>{collectionRate}%</strong>
          </div>
        </section>
      </div>
      <div className="section-caption">
        <h2>{tr("overview.taxOverview")}</h2>
        <Button variant="link" size="sm" asChild>
          <Link to="/gst">
            {tr("overview.viewReconciliation")} <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="tax-band">
        {[
          {
            label: tr("overview.invoicesUploaded"),
            value: String(state.invoices.length),
            icon: FileText,
            tone: "info",
            note: "",
          },
          {
            label: tr("overview.matchedInvoices"),
            value: String(matchedInvoices),
            icon: CircleCheck,
            tone: "",
            note: "",
          },
          {
            label: tr("overview.unmatchedInvoices"),
            value: String(t.pending),
            icon: TriangleAlert,
            tone: "warning",
            note: "",
          },
          {
            label: tr("overview.potentialItc"),
            value: money(t.itc),
            icon: ShieldCheck,
            tone: "",
            note: "",
          },
        ].map((item) => (
          <div className="tax-item" key={item.label}>
            <span className={"stat-icon " + item.tone}>
              <item.icon />
            </span>
            <div>
              <p>{item.label}</p>
              <strong>{item.value}</strong>
              {item.note ? <small>{item.note}</small> : null}
            </div>
          </div>
        ))}
      </div>
      <section className="panel activity-panel">
        <div className="panel-head pb-4">
          <div>
            <h3>{tr("overview.recentActivity")}</h3>
            <p>{tr("overview.recentActivitySub")}</p>
          </div>
          <Button variant="link" size="sm" asChild>
            <Link to="/expenses">
              {tr("overview.viewAll")} <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="table-scroll">
          {state.transactions.length === 0 ? (
            <div className="empty">{tr("overview.emptyActivity")}</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{tr("common.activity")}</th>
                  <th>{tr("common.party")}</th>
                  <th>{tr("common.amount")}</th>
                  <th>{tr("common.category")}</th>
                  <th>{tr("common.date")}</th>
                  <th>{tr("common.status")}</th>
                </tr>
              </thead>
              <tbody>
                {state.transactions.slice(0, 5).map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="activity-cell">
                        <span
                          className={
                            "stat-icon " +
                            (row.type === "Purchase"
                              ? "info"
                              : row.payment_status === "Credit"
                                ? "warning"
                                : "")
                          }
                        >
                          {row.type === "Purchase" ? (
                            <Package />
                          ) : row.type === "Payment" ? (
                            <Wallet />
                          ) : row.payment_status === "Credit" ? (
                            <Users />
                          ) : (
                            <ShoppingBag />
                          )}
                        </span>
                        <div>
                          <strong>{row.description || row.type}</strong>
                          <small>{row.source}</small>
                        </div>
                      </div>
                    </td>
                    <td>{row.party_name || "Walk-in / Self"}</td>
                    <td className="font-semibold">{money(Number(row.amount))}</td>
                    <td>{row.type}</td>
                    <td className="text-muted-foreground">
                      {new Date(row.date + "T12:00:00").toLocaleDateString(locale, {
                        day: "2-digit",
                        month: "short",
                      })}
                    </td>
                    <td>
                      <Status value={row.payment_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      <CounterScannerWidget />
      <div className="section-caption">
        <h2>{tr("overview.quickActions")}</h2>
        <span>{tr("overview.quickActionsSub")}</span>
      </div>
      <div className="quick-actions">
        {(
          [
            { to: "/smart-counter", label: tr("overview.qaSmartCounter"), icon: ScanFace },
            { to: "/voice", label: tr("overview.qaVoice"), icon: Mic },
            { to: "/invoices", label: tr("overview.qaInvoice"), icon: Upload },
            { to: "/gst", label: tr("overview.qaGst"), icon: ShieldCheck },
          ] as const
        ).map((action) => (
          <Button key={action.to} variant="outline" asChild className="quick-action">
            <Link to={action.to}>
              <action.icon />
              {action.label}
              <ArrowRight className="ml-auto size-3" />
            </Link>
          </Button>
        ))}
      </div>
    </>
  );
}
