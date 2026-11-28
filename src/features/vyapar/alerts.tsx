import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { TriangleAlert, Check, Bell, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useDemo } from "./store";
import { balance, money } from "./model";
import { Heading, Status } from "./ui";
export function Alerts() {
  const { state, update } = useDemo();
  const [filter, setFilter] = useState("All alerts");
  const alerts = [
    {
      id: "missing",
      title: "Missing supplier invoice",
      description: "Patil Suppliers invoice PAT-2026-156 was not found in sample GSTR-2B records.",
      priority: "High",
      to: "/gst",
    },
    {
      id: "gstin",
      title: "Supplier GSTIN needs review",
      description:
        "Review supplier identifiers against the original invoice. GSTIN checks in this demo are not government verification.",
      priority: "Medium",
      to: "/invoices",
    },
    {
      id: "amount",
      title: "Invoice amount mismatch",
      description:
        "Shree Enterprises: books show ₹15,000; sample GSTR-2B shows ₹14,000. Ask your supplier to clarify.",
      priority: "High",
      to: "/gst",
    },
    {
      id: "udhar",
      title: "Pending customer Udhar",
      description: `Ramesh Sharma has ${money(balance(state, "ramesh"))} outstanding. Review the ledger before recording a payment.`,
      priority: "Medium",
      to: "/customers",
    },
    {
      id: "compliance",
      title: "Monthly GST review reminder",
      description:
        "Prepare November purchase records for your accountant. Confirm the applicable filing dates with a professional.",
      priority: "Medium",
      to: "/reports",
    },
    {
      id: "unmatched",
      title: "Unmatched purchase record",
      description:
        "Potential ITC discrepancies need review. Compare your purchase invoices with the illustrative return records.",
      priority: "Medium",
      to: "/gst",
    },
  ] as const;
  return (
    <>
      <Heading
        title="A heads-up, before it adds up."
        subtitle="Keep your business records and compliance tasks on track."
      >
        <span className="demo-badge">
          {alerts.filter((a) => !state.resolved.includes(a.id)).length} open alerts
        </span>
      </Heading>
      <div className="toolbar">
        {["All alerts", "Open", "Resolved"].map((f) => (
          <Button
            key={f}
            variant={filter === f ? "secondary" : "outline"}
            onClick={() => setFilter(f)}
          >
            {f}
          </Button>
        ))}
      </div>
      <div className="alert-grid">
        {alerts
          .filter(
            (a) =>
              filter === "All alerts" ||
              (filter === "Resolved"
                ? state.resolved.includes(a.id)
                : !state.resolved.includes(a.id)),
          )
          .map((a) => {
            const done = state.resolved.includes(a.id);
            return (
              <section className="panel alert-card" key={a.id}>
                <div className="alert-title">
                  <span
                    className={
                      "stat-icon " + (done ? "" : a.priority === "High" ? "warning" : "info")
                    }
                  >
                    {done ? <Check /> : a.priority === "High" ? <TriangleAlert /> : <Bell />}
                  </span>
                  {a.title}
                </div>
                <p>{a.description}</p>
                <div className="alert-bottom">
                  <Status value={done ? "Resolved" : a.priority} />
                  <div className="flex gap-1">
                    <Button variant="link" size="sm" asChild>
                      <Link to={a.to}>
                        View record <ArrowRight />
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={done}
                      onClick={() => {
                        update((s) => ({ ...s, resolved: [...s.resolved, a.id] }));
                        toast.success("Alert marked as resolved.");
                      }}
                    >
                      <Check />
                      {done ? "Resolved" : "Resolve"}
                    </Button>
                  </div>
                </div>
              </section>
            );
          })}
      </div>
    </>
  );
}
