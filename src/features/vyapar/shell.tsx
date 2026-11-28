import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  Sparkles,
  Mic,
  ScanLine,
  Users,
  Receipt,
  ShieldCheck,
  Bell,
  FileChartColumn,
  Settings,
  Search,
  CalendarDays,
  ChevronDown,
  PanelLeftClose,
  Store,
  Menu,
  X,
  FlaskConical,
  Shield,
  CircleHelp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "sonner";
import { useDemo } from "./store";
export const navigation = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/assistant", label: "AI Business Assistant", icon: Sparkles },
  { to: "/voice", label: "Voice Transactions", icon: Mic },
  { to: "/invoices", label: "Invoice Scanner", icon: ScanLine },
  { to: "/customers", label: "Customers & Udhar", icon: Users },
  { to: "/expenses", label: "Expenses & Purchases", icon: Receipt },
  { to: "/gst", label: "GST & ITC Reconciliation", icon: ShieldCheck },
  { to: "/alerts", label: "Alerts & Compliance", icon: Bell },
  { to: "/reports", label: "Reports & CA Export", icon: FileChartColumn },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state } = useDemo();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState("");
  const page = navigation.find((n) => n.to === pathname)?.label ?? "Overview";
  const matches = navigation.filter((n) => n.label.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className={(collapsed ? "collapsed " : "") + (mobile ? "mobile-open" : "")}>
      <aside className="app-sidebar">
        <Button
          variant="ghost"
          size="icon"
          className="sidebar-close"
          aria-label="Close menu"
          onClick={() => setMobile(false)}
        >
          <X />
        </Button>
        <div className="brand">
          <span className="brand-symbol">
            <Store size={21} />
          </span>
          <div className="brand-copy">
            <div className="brand-paytm">paytm</div>
            <div className="brand-name">
              VyaparMitra<span className="text-primary">.</span>
            </div>
          </div>
        </div>
        <nav className="nav-group">
          <div className="nav-label">WORKSPACE</div>
          {navigation.slice(0, 6).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setMobile(false)}
              className={"nav-link " + (pathname === n.to ? "active" : "")}
              title={n.label}
              aria-label={n.label}
            >
              <n.icon />
              <span>{n.label}</span>
              {n.to === "/assistant" && <span className="nav-new">AI</span>}
            </Link>
          ))}
        </nav>
        <nav className="nav-group">
          <div className="nav-label">TAX & COMPLIANCE</div>
          {navigation.slice(6, 9).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setMobile(false)}
              className={"nav-link " + (pathname === n.to ? "active" : "")}
              title={n.label}
              aria-label={n.label}
            >
              <n.icon />
              <span>{n.label}</span>
            </Link>
          ))}
        </nav>
        <nav className="nav-group border-t border-border mt-2">
          <Link
            to="/settings"
            className={"nav-link " + (pathname === "/settings" ? "active" : "")}
            onClick={() => setMobile(false)}
          >
            <Settings />
            <span>Settings</span>
          </Link>
          <Button
            variant="ghost"
            className="nav-link w-full justify-start"
            onClick={() => setCollapsed(!collapsed)}
            title="Collapse sidebar"
          >
            <PanelLeftClose />
            <span>Collapse sidebar</span>
          </Button>
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-note">
            <strong>
              <FlaskConical size={13} /> Hackathon demo
            </strong>
            Sample data. Real possibilities.
            <br />
            Built for the businesses of Bharat.
          </div>
          <Link to="/settings" className="merchant-mini no-underline text-foreground">
            <span className="avatar">RS</span>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold truncate">{state.profile.shop}</div>
              <div className="text-[9px] text-muted-foreground mt-1">Merchant ID: DEMO-1024</div>
            </div>
            <ChevronDown size={12} />
          </Link>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <Button
            variant="ghost"
            size="icon"
            className="mobile-toggle"
            aria-label="Open menu"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </Button>
          <span className="topbar-title">{page}</span>
          <div className="global-search">
            <Search />
            <input
              aria-label="Search pages, customers and invoices"
              placeholder="Search anything..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <div className="search-results">
                {matches.map((n) => (
                  <Link key={n.to} to={n.to} onClick={() => setQuery("")}>
                    {n.label}
                  </Link>
                ))}
                {query.toLowerCase().includes("ramesh") && (
                  <Link to="/customers" onClick={() => setQuery("")}>
                    Ramesh Sharma · Customer
                  </Link>
                )}
                {query.toLowerCase().includes("agarwal") && (
                  <Link to="/invoices" onClick={() => setQuery("")}>
                    Agarwal Traders · Invoices
                  </Link>
                )}
                {matches.length === 0 && !/ramesh|agarwal/i.test(query) && (
                  <p className="p-3 text-xs text-muted-foreground">No matching records</p>
                )}
              </div>
            )}
          </div>
          <div className="date-label">
            <CalendarDays size={14} />
            28 Nov, 2026
          </div>
          <span className="top-divider" />
          <Button variant="ghost" size="icon" asChild aria-label="View notifications">
            <Link to="/alerts">
              <span className="relative">
                <Bell size={18} />
                {state.profile.notifications && state.resolved.length < 6 && (
                  <span className="absolute -top-1 -right-1 size-1.5 rounded-full bg-warning" />
                )}
              </span>
            </Link>
          </Button>
          <span className="top-divider" />
          <Button variant="ghost" asChild className="px-0">
            <Link to="/settings">
              <span className="avatar">RS</span>
              <span className="profile-label text-[11px]">Ramesh S.</span>
              <ChevronDown size={12} />
            </Link>
          </Button>
        </header>
        <main className="content">
          {children}
          <footer className="page-footer">
            <span>
              <Shield size={11} /> Demo environment · Illustrative business data
            </span>
            <span>Your Business. Your Voice. Your Financial Clarity.</span>
            <span>
              <CircleHelp size={11} /> Paytm VyaparMitra © 2026
            </span>
          </footer>
        </main>
      </div>
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}
