import { useState, type FormEvent } from "react";
import { Store, ShieldCheck, ArrowRight, Eye, EyeOff, Mic, ScanLine, Users, LoaderCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useBusiness } from "@/context/BusinessContext";

const businessTypes = [
  "Retail / Kirana",
  "Wholesale / Trader",
  "Service Business",
  "Restaurant / Food",
  "Other",
];

export function AuthPage() {
  const { signIn, signUp } = useBusiness();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [ownerName, setOwnerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [contactIdentifier, setContactIdentifier] = useState("");
  const [businessType, setBusinessType] = useState(businessTypes[0] ?? "Retail / Kirana");
  const [gstin, setGstin] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setAuthError("");
    setSubmitting(true);
    try {
      await signIn({ identifier: loginIdentifier, password: loginPassword });
      toast.success("Welcome back to VyaparMitra.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not log in.";
      setAuthError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignup(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setAuthError("");
    setSubmitting(true);
    try {
      await signUp({
        ownerName,
        businessName,
        contactIdentifier,
        businessType,
        gstin,
        password,
      });
      toast.success("Merchant account created.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create account.";
      setAuthError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell" style={{ backgroundColor: "#F8FAFC" }}>
      <div className="auth-layout">
        <section className="auth-hero">
          <div className="brand px-0 h-auto">
            <span className="brand-symbol" style={{ backgroundColor: "#00A884" }}>
              <Store size={21} />
            </span>
            <div className="brand-copy">
              <div className="brand-paytm" style={{ color: "#00A884" }}>
                paytm
              </div>
              <div className="brand-name">
                VyaparMitra<span style={{ color: "#00A884" }}>.</span>
              </div>
            </div>
          </div>
          <h1 className="auth-title">Your Business. Your Voice. Your Financial Clarity.</h1>
          <p className="auth-subtitle">
            Manage daily sales, customer Udhar, purchase invoices, and GST reconciliation in one
            connected merchant workspace.
          </p>
          <div className="auth-highlights">
            <div className="auth-highlight">
              <span className="stat-icon">
                <Mic />
              </span>
              <div>
                <strong>Voice & Quick Bookkeeping</strong>
                <p>Speak or type sales, credit, and payments with confirmation before saving.</p>
              </div>
            </div>
            <div className="auth-highlight">
              <span className="stat-icon info">
                <ScanLine />
              </span>
              <div>
                <strong>Purchase Bills & GST Tracking</strong>
                <p>Preview uploaded bills side-by-side and compare books against GSTR-2B.</p>
              </div>
            </div>
            <div className="auth-highlight">
              <span className="stat-icon warning">
                <Users />
              </span>
              <div>
                <strong>Customer Udhar & CA Reports</strong>
                <p>Track party balances and export clean CSV summaries anytime.</p>
              </div>
            </div>
          </div>
          <div className="auth-footnote">
            <ShieldCheck size={14} style={{ color: "#00A884" }} className="shrink-0" />
            <span>Multi-tenant merchant accounts powered by Supabase Auth & PostgreSQL.</span>
          </div>
        </section>

        <section className="panel auth-card" style={{ backgroundColor: "#FFFFFF" }}>
          {!isSupabaseConfigured && (
            <div className="notice mb-5 border border-warning/40 bg-warning-soft text-foreground">
              <AlertTriangle size={16} className="text-warning shrink-0" />
              <span>
                Add your <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{" "}
                <code>.env</code> to enable authentication and saving records.
              </span>
            </div>
          )}

          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "active" : ""}
              style={mode === "login" ? { color: "#00A884" } : undefined}
              onClick={() => {
                setAuthError("");
                setMode("login");
              }}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={mode === "signup" ? "active" : ""}
              style={mode === "signup" ? { color: "#00A884" } : undefined}
              onClick={() => {
                setAuthError("");
                setMode("signup");
              }}
            >
              Sign up
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-destructive/30 bg-danger-soft px-3 py-2.5 text-xs text-destructive"
            >
              {authError}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="mt-6">
              <h2 className="text-lg font-semibold">Log in to your shop</h2>
              <p className="subtext mt-1">
                Enter your registered phone number or email to open your ledger.
              </p>

              <div className="auth-fields">
                <label className="field">
                  Phone or Email
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="e.g. 9876543210 or owner@shop.com"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                  />
                </label>

                <label className="field">
                  Password
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="auth-eye"
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </label>
              </div>

              <Button
                type="submit"
                className="w-full mt-5"
                disabled={submitting}
                style={{ backgroundColor: "#00A884", color: "#FFFFFF" }}
              >
                {submitting ? <LoaderCircle className="animate-spin" /> : null}
                Log in <ArrowRight />
              </Button>

              <p className="text-xs text-muted-foreground text-center mt-5">
                New to VyaparMitra?{" "}
                <button
                  type="button"
                  style={{ color: "#00A884" }}
                  className="font-medium underline-offset-4 hover:underline"
                  onClick={() => setMode("signup")}
                >
                  Create a merchant account
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="mt-6">
              <h2 className="text-lg font-semibold">Create your merchant account</h2>
              <p className="subtext mt-1">
                Start with a clean workspace isolated to your business.
              </p>

              <div className="form-grid mt-5 mb-0">
                <label className="field">
                  Owner Name
                  <input
                    type="text"
                    required
                    placeholder="Your full name"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                  />
                </label>
                <label className="field">
                  Shop / Business Name
                  <input
                    type="text"
                    required
                    placeholder="Your shop name"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                </label>
                <label className="field wide">
                  Phone or Email
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="10-digit phone or email"
                    value={contactIdentifier}
                    onChange={(e) => setContactIdentifier(e.target.value)}
                  />
                </label>
                <label className="field">
                  Business Type
                  <select
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                  >
                    {businessTypes.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  GSTIN (Optional)
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="15-character GSTIN"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  />
                </label>
                <label className="field wide">
                  Password
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Min. 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="auth-eye"
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </label>
              </div>

              <Button
                type="submit"
                className="w-full mt-5"
                disabled={submitting}
                style={{ backgroundColor: "#00A884", color: "#FFFFFF" }}
              >
                {submitting ? <LoaderCircle className="animate-spin" /> : null}
                Create account & open workspace <ArrowRight />
              </Button>

              <p className="text-xs text-muted-foreground text-center mt-4">
                Already have an account?{" "}
                <button
                  type="button"
                  style={{ color: "#00A884" }}
                  className="font-medium underline-offset-4 hover:underline"
                  onClick={() => setMode("login")}
                >
                  Log in
                </button>
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
