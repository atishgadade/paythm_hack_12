import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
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
  LogOut,
  Shield,
  CircleHelp,
  UserCog,
  AlertTriangle,
  RefreshCw,
  ScanFace,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Toaster } from "sonner";
import { useBusiness } from "@/context/BusinessContext";
import { useT } from "@/hooks/use-translation";
import type { TranslationKey } from "@/lib/i18n";
import { deriveAlerts } from "./alerts";

export const navigation: ReadonlyArray<{
  to: string;
  labelKey: TranslationKey;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { to: "/", labelKey: "nav.overview", label: "Overview", icon: LayoutDashboard },
  { to: "/assistant", labelKey: "nav.assistant", label: "AI Business Assistant", icon: Sparkles },
  { to: "/voice", labelKey: "nav.voice", label: "Voice Transactions", icon: Mic },
  { to: "/invoices", labelKey: "nav.invoices", label: "Invoice Scanner", icon: ScanLine },
  { to: "/customers", labelKey: "nav.customers", label: "Customers & Udhar", icon: Users },
  { to: "/smart-counter", labelKey: "nav.smartCounter", label: "Smart Counter", icon: ScanFace },
  { to: "/expenses", labelKey: "nav.expenses", label: "Expenses & Purchases", icon: Receipt },
  { to: "/gst", labelKey: "nav.gst", label: "GST & ITC Reconciliation", icon: ShieldCheck },
  { to: "/alerts", labelKey: "nav.alerts", label: "Alerts & Compliance", icon: Bell },
  { to: "/reports", labelKey: "nav.reports", label: "Reports & CA Export", icon: FileChartColumn },
  { to: "/settings", labelKey: "nav.settings", label: "Settings", icon: Settings },
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "VM";
  if (parts.length === 1) return (parts[0] ?? "VM").slice(0, 2).toUpperCase();
  return ((parts[0]?.[0] ?? "") + (parts[parts.length - 1]?.[0] ?? "")).toUpperCase();
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { session, merchant, preferences, dbError, state, signOut, refreshData } = useBusiness();
  const tr = useT();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const currentNav = navigation.find((n) => n.to === pathname);
  const page = currentNav ? tr(currentNav.labelKey) : tr("nav.overview");
  const matches = navigation.filter((n) => tr(n.labelKey).toLowerCase().includes(q) || n.label.toLowerCase().includes(q));
  const matchingParties = q
    ? state.parties
        .filter((p) => (p.name + " " + (p.phone ?? "")).toLowerCase().includes(q))
        .slice(0, 4)
    : [];
  const matchingInvoices = q
    ? state.invoices
        .filter((i) => (i.invoice_number + " " + i.supplier_name).toLowerCase().includes(q))
        .slice(0, 4)
    : [];

  const meta = (session?.user?.user_metadata ?? {}) as Record<string, unknown>;
  const shopName =
    merchant?.business_name.trim() ||
    (typeof meta["business_name"] === "string" ? meta["business_name"].trim() : "") ||
    "My Business";
  const ownerName =
    merchant?.owner_name.trim() ||
    (typeof meta["owner_name"] === "string" ? meta["owner_name"].trim() : "") ||
    "Merchant";
  const initials = getInitials(ownerName);
  const openAlerts = deriveAlerts(state).filter(
    (a) => !state.resolvedAlerts.includes(a.id),
  ).length;
  const locale =
    preferences.language === "Hindi"
      ? "hi-IN"
      : preferences.language === "Marathi"
        ? "mr-IN"
        : "en-IN";
  const todayLabel = new Date().toLocaleDateString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  function goToSettings() {
    setMobile(false);
    void navigate({ to: "/settings" });
  }

  return (
    <div className={(collapsed ? "collapsed " : "") + (mobile ? "mobile-open" : "")}>
      <aside className="app-sidebar no-print">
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
          <div className="nav-label">{tr("nav.workspace")}</div>
          {navigation.slice(0, 7).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setMobile(false)}
              className={"nav-link " + (pathname === n.to ? "active" : "")}
              title={tr(n.labelKey)}
              aria-label={tr(n.labelKey)}
            >
              <n.icon />
              <span>{tr(n.labelKey)}</span>
              {n.to === "/assistant" && <span className="nav-new">AI</span>}
            </Link>
          ))}
        </nav>
        <nav className="nav-group">
          <div className="nav-label">{tr("nav.tax")}</div>
          {navigation.slice(7, 10).map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setMobile(false)}
              className={"nav-link " + (pathname === n.to ? "active" : "")}
              title={tr(n.labelKey)}
              aria-label={tr(n.labelKey)}
            >
              <n.icon />
              <span>{tr(n.labelKey)}</span>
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
            <span>{tr("nav.settings")}</span>
          </Link>
          <Button
            variant="ghost"
            className="nav-link w-full justify-start"
            onClick={() => setCollapsed(!collapsed)}
            title={tr("shell.collapse")}
          >
            <PanelLeftClose />
            <span>{tr("shell.collapse")}</span>
          </Button>
        </nav>
        <div className="sidebar-bottom">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="merchant-mini w-full text-left border-0 bg-transparent text-foreground"
              >
                <span className="avatar">{initials}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold truncate">{shopName}</div>
                  <div className="text-[9px] text-muted-foreground mt-1 truncate">
                    {ownerName}
                  </div>
                </div>
                <ChevronDown size={12} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" className="w-52">
              <DropdownMenuLabel className="font-normal">
                <div className="text-xs font-semibold truncate">{ownerName}</div>
                <div className="text-[11px] text-muted-foreground truncate">{shopName}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={goToSettings}>
                <UserCog /> {tr("shell.updateDetails")}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => void signOut()}
              >
                <LogOut /> {tr("shell.logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar no-print">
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
              placeholder={tr("shell.searchPlaceholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {q && (
              <div className="search-results">
                {matches.map((n) => (
                  <Link key={n.to} to={n.to} onClick={() => setQuery("")}>
                    {tr(n.labelKey)}
                  </Link>
                ))}
                {matchingParties.map((p) => (
                  <Link
                    key={p.id}
                    to={p.party_type === "customer" ? "/customers" : "/expenses"}
                    onClick={() => setQuery("")}
                  >
                    {p.name} · {p.party_type}
                  </Link>
                ))}
                {matchingInvoices.map((i) => (
                  <Link key={i.id} to="/invoices" onClick={() => setQuery("")}>
                    {i.invoice_number} · {i.supplier_name}
                  </Link>
                ))}
                {matches.length === 0 &&
                  matchingParties.length === 0 &&
                  matchingInvoices.length === 0 && (
                    <p className="p-3 text-xs text-muted-foreground">{tr("shell.noMatches")}</p>
                  )}
              </div>
            )}
          </div>
          <div className="date-label">
            <CalendarDays size={14} />
            {todayLabel}
          </div>
          <span className="top-divider" />
          <Button variant="ghost" size="icon" asChild aria-label="View notifications">
            <Link to="/alerts">
              <span className="relative">
                <Bell size={18} />
                {preferences.notifications && openAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 size-1.5 rounded-full bg-warning" />
                )}
              </span>
            </Link>
          </Button>
          <span className="top-divider" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="px-2 gap-2" aria-label="Account menu">
                <span className="avatar">{initials}</span>
                <span className="profile-label text-[11px]">{ownerName}</span>
                <ChevronDown size={12} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="font-normal">
                <div className="text-xs font-semibold truncate">{ownerName}</div>
                <div className="text-[11px] text-muted-foreground truncate">{shopName}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={goToSettings}>
                <UserCog /> {tr("shell.updateDetails")}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => void signOut()}
              >
                <LogOut /> {tr("shell.logout")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="content">
          {dbError && (
            <div className="notice no-print mb-5 border border-warning/40 bg-warning-soft text-foreground justify-between flex-wrap">
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
                <div className="text-xs">
                  <strong>Supabase database permission required:</strong> {dbError}
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => void refreshData()}>
                <RefreshCw size={12} /> Retry
              </Button>
            </div>
          )}
          {children}
          <footer className="page-footer no-print">
            <span>
              <Shield size={11} /> {tr("shell.connected")} · {shopName}
            </span>
            <span>{tr("shell.tagline")}</span>
            <span>
              <CircleHelp size={11} /> Paytm VyaparMitra
            </span>
          </footer>
        </main>
      </div>
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}
