import { type ReactNode } from "react";
import { ArrowUpRight, Info, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  );
}

export function Stat({
  label,
  value,
  icon: Icon,
  trend = "0%",
  note = "",
  tone = "",
  warning = false,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: string;
  note?: string;
  tone?: string;
  warning?: boolean;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={"stat-icon " + tone}>
          <Icon />
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        <span className={warning ? "warn" : "up"}>
          {warning ? "•" : <ArrowUpRight className="inline size-3" />} {trend}
        </span>
        <span>{note}</span>
      </div>
    </div>
  );
}

export function Status({ value }: { value: string }) {
  const tone =
    value === "Pending" ||
    value === "Credit" ||
    value === "Mismatch" ||
    value === "Needs review" ||
    value === "Medium"
      ? "warning"
      : value === "Missing" || value === "Missing in GSTR-2B" || value === "High"
        ? "danger"
        : value === "Purchase"
          ? "info"
          : "";
  return <span className={"status " + tone}>{value}</span>;
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="notice">
      <Info />
      <span>{children}</span>
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="dialog-overlay" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="dialog-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-header">
          <h2>{title}</h2>
          <Button variant="ghost" size="icon" aria-label="Close details" onClick={onClose}>
            <X />
          </Button>
        </div>
        {children}
      </section>
    </div>
  );
}
