import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useDemo } from "./store";
import { totals, money } from "./model";
import { Heading, Notice } from "./ui";
const prompts = [
  "How much Udhar is pending?",
  "Show my purchases this month.",
  "Which invoices are unmatched?",
  "How much potential ITC do I have?",
  "Generate my monthly business report.",
];
export function Assistant() {
  const { state } = useDemo();
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Namaste, Ramesh! 👋\nYour business numbers are ready. What would you like to look at today?",
    },
  ]);
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);
  function send(query: string) {
    if (!query.trim() || thinking) return;
    setText("");
    setMessages((m) => [...m, { role: "user", text: query }]);
    setThinking(true);
    window.setTimeout(() => {
      const t = totals(state);
      const lower = query.toLowerCase();
      const response =
        lower.includes("udhar") || lower.includes("credit")
          ? `Your outstanding Udhar is ${money(t.udhar)}.\nRamesh, Amit and Suresh are among the featured customers with pending balances. Open Customers & Udhar to review or record a payment.`
          : lower.includes("unmatch") || lower.includes("invoice")
            ? `${t.pending} invoices need attention in the illustrative month.\nShree Enterprises has a ₹1,000 amount difference. Patil Suppliers is missing from sample GSTR-2B. Review these in GST reconciliation.`
            : lower.includes("itc") || lower.includes("tax")
              ? `Your potential ITC is ${money(t.itc)}.\nThis is illustrative, not guaranteed eligible credit. Ask your accountant to review GST rules and supplier records.`
              : lower.includes("purchase")
                ? `Your purchases this month total ${money(t.purchases)}.\nThere are ${state.invoices.length} featured purchase invoices. Confirmed scanner invoices are included in the ledger.`
                : lower.includes("report")
                  ? `Your monthly business summary is ready.\nSales: ${money(t.sales)}\nPurchases: ${money(t.purchases)}\nExpenses: ${money(t.expenses)}\nOutstanding Udhar: ${money(t.udhar)}\nOpen Reports & CA Export to preview and download your demo summary.`
                  : lower.includes("sale")
                    ? `Your total sales are ${money(t.sales)} in the illustrative month. New confirmed sales and customer credit update this total.`
                    : "I can help with your sample sales, purchases, outstanding Udhar, invoices, potential ITC, and reports. Choose a suggestion below for a connected business summary.";
      setMessages((m) => [...m, { role: "assistant", text: response }]);
      setThinking(false);
    }, 650);
  }
  return (
    <>
      <Heading
        title="Your business assistant, always ready."
        subtitle="Financial clarity, one simple conversation at a time."
      >
        <span className="demo-badge">Simulated AI assistant</span>
      </Heading>
      <div className="chat-panel">
        <Notice>
          Responses are predefined using your current demo records. No live AI model or government
          service is connected.
        </Notice>
        <section className="panel mt-5">
          <div className="panel-head pb-5 border-b border-border">
            <div className="flex items-center gap-3">
              <span className="stat-icon">
                <Sparkles />
              </span>
              <div>
                <h3>VyaparMitra Assistant</h3>
                <p>Your business. Your voice.</p>
              </div>
            </div>
            <span className="demo-badge">Demo</span>
          </div>
          <div className="chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={"chat-message " + (m.role === "user" ? "user" : "")}>
                <div className="text-[9px] font-semibold text-primary mb-1">
                  {m.role === "user" ? "YOU" : "VYAPARMITRA"}
                </div>
                {m.text}
                {m.role === "assistant" && i > 0 && (
                  <div className="flex gap-2 flex-wrap mt-3">
                    <Button variant="link" size="sm" asChild>
                      <Link to="/customers">
                        Customer ledger <ArrowRight />
                      </Link>
                    </Button>
                    <Button variant="link" size="sm" asChild>
                      <Link to="/gst">
                        GST review <ArrowRight />
                      </Link>
                    </Button>
                    <Button variant="link" size="sm" asChild>
                      <Link to="/reports">
                        Reports <ArrowRight />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            ))}
            {thinking && <div className="subtext">Preparing your sample summary…</div>}
            <div ref={end} />
          </div>
          <form
            className="chat-compose"
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <input
              className="filter-input"
              aria-label="Ask business assistant"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ask about your business..."
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={!text.trim() || thinking}
            >
              <Send />
            </Button>
          </form>
        </section>
        <div className="prompt-grid">
          {prompts.map((p) => (
            <Button
              key={p}
              variant="outline"
              className="sample-command"
              disabled={thinking}
              onClick={() => send(p)}
            >
              <Sparkles className="text-primary" />
              {p}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}
