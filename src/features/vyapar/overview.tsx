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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useDemo } from "./store";
import { money, totals, recent, parties } from "./model";
import { Heading, Stat, Status } from "./ui";
const weekly = [
  { day: "Mon", sales: 12500, purchases: 7000 },
  { day: "Tue", sales: 16000, purchases: 9500 },
  { day: "Wed", sales: 14000, purchases: 8000 },
  { day: "Thu", sales: 21500, purchases: 13000 },
  { day: "Fri", sales: 19000, purchases: 11000 },
  { day: "Sat", sales: 25500, purchases: 12500 },
  { day: "Sun", sales: 16000, purchases: 7000 },
];
export function Overview() {
  const { state } = useDemo();
  const t = totals(state);
  const [period, setPeriod] = useState("This week");
  const data =
    period === "This week"
      ? weekly
      : weekly.map((d) => ({ ...d, sales: d.sales * 0.82, purchases: d.purchases * 0.9 }));
  return (
    <>
      <Heading
        title="Good Morning, Ramesh! 👋"
        subtitle="Your business activity and financial health at a glance."
      >
        <span className="demo-badge">Demo workspace</span>
        <Button variant="outline" size="sm" asChild>
          <Link to="/reports">
            <FileDown /> Export report
          </Link>
        </Button>
      </Heading>
      <div className="stats-grid">
        <Stat label="Total Sales" value={money(t.sales)} icon={ShoppingBag} />
        <Stat
          label="Total Purchases"
          value={money(t.purchases)}
          icon={Package}
          trend="8.2%"
          tone="info"
        />
        <Stat
          label="Outstanding Udhar"
          value={money(t.udhar)}
          icon={Users}
          trend="18 customers"
          note="with pending dues"
          tone="warning"
          warning
        />
        <Stat label="Payments Collected" value={money(t.collected)} icon={Wallet} trend="18.6%" />
        <Stat
          label="Potential ITC"
          value={money(t.itc)}
          icon={BadgeIndianRupee}
          trend="Illustrative"
          note="subject to review"
        />
        <Stat
          label="Pending Invoices"
          value={String(t.pending)}
          icon={FileClock}
          trend="Needs attention"
          note=""
          tone="warning"
          warning
        />
      </div>
      <div className="section-caption">
        <h2>Business performance</h2>
        <span>November 2026</span>
      </div>
      <div className="performance-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Sales & purchases</h3>
              <p>A healthy view of your weekly business</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="legend">
                <span>
                  <i />
                  Sales
                </span>
                <span>
                  <i className="purchase" />
                  Purchases
                </span>
              </div>
              <select
                aria-label="Chart period"
                className="bg-card border border-border rounded-md text-[10px] p-1.5 text-muted-foreground"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                <option>This week</option>
                <option>Last week</option>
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
                  name="Sales"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  fill="url(#salesFill)"
                />
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="purchases"
                  name="Purchases"
                  stroke="var(--info)"
                  strokeWidth={2}
                  fill="url(#purchaseFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footer">
            <span>Sales are ahead of purchases this week</span>
            <strong>
              <TrendingUp size={11} className="inline mr-1" />
              12.8% growth
            </strong>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Payment collection</h3>
              <p>Every rupee, accounted for</p>
            </div>
            <Button variant="ghost" size="icon" asChild title="View payment records">
              <Link to="/expenses">
                <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="collection-body">
            <div className="collection-donut">
              <div className="donut-label">
                Total collected<strong>{money(t.collected)}</strong>This month
              </div>
            </div>
            <div className="collection-legend">
              <div>
                <i />
                <span>UPI payments</span>
                <strong>₹29,400</strong>
              </div>
              <div>
                <i className="cash" />
                <span>Cash payments</span>
                <strong>₹12,600</strong>
              </div>
              <div>
                <i className="credit" />
                <span>Outstanding Udhar</span>
                <strong>{money(t.udhar)}</strong>
              </div>
            </div>
          </div>
          <div className="chart-footer">
            <span>Collection rate</span>
            <strong>
              83.2% <span className="text-muted-foreground">of total receivables</span>
            </strong>
          </div>
        </section>
      </div>
      <div className="section-caption">
        <h2>Tax & compliance overview</h2>
        <Button variant="link" size="sm" asChild>
          <Link to="/gst">
            View reconciliation <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="tax-band">
        {[
          {
            label: "Invoices uploaded",
            value: String(45 + state.invoices.length - 5),
            icon: FileText,
            tone: "info",
            note: "this month",
          },
          {
            label: "Matched invoices",
            value: String(32 + state.invoices.slice(5).filter((i) => i.match === "Matched").length),
            icon: CircleCheck,
            tone: "",
            note: "with sample GSTR-2B",
          },
          {
            label: "Unmatched invoices",
            value: String(t.pending),
            icon: TriangleAlert,
            tone: "warning",
            note: "need your review",
          },
          {
            label: "Potential ITC",
            value: money(t.itc),
            icon: ShieldCheck,
            tone: "",
            note: "subject to eligibility",
          },
        ].map((item) => (
          <div className="tax-item" key={item.label}>
            <span className={"stat-icon " + item.tone}>
              <item.icon />
            </span>
            <div>
              <p>{item.label}</p>
              <strong>{item.value}</strong>
              <small>{item.note}</small>
            </div>
          </div>
        ))}
      </div>
      <section className="panel activity-panel">
        <div className="panel-head pb-4">
          <div>
            <h3>Recent activity</h3>
            <p>The latest from your business ledger</p>
          </div>
          <Button variant="link" size="sm" asChild>
            <Link to="/expenses">
              View all <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Activity</th>
                <th>Customer / Supplier</th>
                <th>Amount</th>
                <th>Category</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {[...state.transactions, ...recent].slice(0, 5).map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="activity-cell">
                      <span
                        className={
                          "stat-icon " +
                          (row.kind === "Purchase"
                            ? "info"
                            : row.kind === "Credit"
                              ? "warning"
                              : "")
                        }
                      >
                        {row.kind === "Purchase" ? (
                          <Package />
                        ) : row.kind === "Payment" ? (
                          <Wallet />
                        ) : row.kind === "Credit" ? (
                          <Users />
                        ) : (
                          <ShoppingBag />
                        )}
                      </span>
                      <div>
                        <strong>{row.description}</strong>
                        <small>
                          {row.id} · {row.source}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>{parties.find((p) => p.id === row.partyId)?.name ?? row.partyId}</td>
                  <td className="font-semibold">{money(row.amount)}</td>
                  <td>{row.kind}</td>
                  <td className="text-muted-foreground">
                    {new Date(row.date + "T12:00:00").toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </td>
                  <td>
                    <Status value={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="section-caption">
        <h2>Quick actions</h2>
        <span>A little less paperwork. A little more business.</span>
      </div>
      <div className="quick-actions">
        {(
          [
            { to: "/voice", label: "Record voice transaction", icon: Mic },
            { to: "/invoices", label: "Upload an invoice", icon: Upload },
            { to: "/gst", label: "View GST reconciliation", icon: ShieldCheck },
            { to: "/reports", label: "Generate CA report", icon: FileDown },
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
