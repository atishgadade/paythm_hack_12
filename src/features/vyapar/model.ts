export type Kind = "Sale" | "Purchase" | "Expense" | "Credit" | "Payment";
export type Match = "Matched" | "Mismatch" | "Missing in GSTR-2B" | "Needs review";
export interface Party {
  id: string;
  name: string;
  phone: string;
  openingBalance: number;
  role: "Customer" | "Supplier";
}
export interface Transaction {
  id: string;
  merchantId: string;
  partyId: string;
  kind: Kind;
  amount: number;
  description: string;
  date: string;
  source: "Voice" | "Invoice" | "Manual";
  status: string;
}
export interface Invoice {
  id: string;
  partyId: string;
  supplier: string;
  gstin: string;
  number: string;
  date: string;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  gstAmount: number | null;
  match: Match;
}
export interface Profile {
  shop: string;
  owner: string;
  gstin: string;
  phone: string;
  language: string;
  notifications: boolean;
}
export interface DemoState {
  transactions: Transaction[];
  invoices: Invoice[];
  resolved: string[];
  profile: Profile;
}
export const money = (value: number) =>
  "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const parties: Party[] = [
  {
    id: "ramesh",
    name: "Ramesh Sharma",
    phone: "+91 98765 43210",
    openingBalance: 580,
    role: "Customer",
  },
  {
    id: "amit",
    name: "Amit Patil",
    phone: "+91 98765 43211",
    openingBalance: 350,
    role: "Customer",
  },
  {
    id: "suresh",
    name: "Suresh Kumar",
    phone: "+91 98765 43212",
    openingBalance: 1200,
    role: "Customer",
  },
  {
    id: "rahul",
    name: "Rahul Verma",
    phone: "+91 98765 43213",
    openingBalance: 450,
    role: "Customer",
  },
  {
    id: "priya",
    name: "Priya Shah",
    phone: "+91 98765 43214",
    openingBalance: 2100,
    role: "Customer",
  },
  {
    id: "anil",
    name: "Anil Gupta",
    phone: "+91 98765 43215",
    openingBalance: 1820,
    role: "Customer",
  },
  {
    id: "sneha",
    name: "Sneha Joshi",
    phone: "+91 98765 43216",
    openingBalance: 2000,
    role: "Customer",
  },
  {
    id: "agarwal",
    name: "Agarwal Traders",
    phone: "+91 98765 43220",
    openingBalance: 0,
    role: "Supplier",
  },
  {
    id: "shree",
    name: "Shree Enterprises",
    phone: "+91 98765 43221",
    openingBalance: 0,
    role: "Supplier",
  },
  {
    id: "patil",
    name: "Patil Suppliers",
    phone: "+91 98765 43222",
    openingBalance: 0,
    role: "Supplier",
  },
];
export const seedInvoices: Invoice[] = [
  {
    id: "inv-1",
    partyId: "agarwal",
    supplier: "Agarwal Traders",
    gstin: "27AABCT3521Q1Z8",
    number: "AGT-2026-1024",
    date: "2026-11-25",
    taxable: 10000,
    cgst: 900,
    sgst: 900,
    igst: 0,
    total: 11800,
    gstAmount: 11800,
    match: "Matched",
  },
  {
    id: "inv-2",
    partyId: "shree",
    supplier: "Shree Enterprises",
    gstin: "27AAECS8192B1Z5",
    number: "SHE-2026-089",
    date: "2026-11-24",
    taxable: 12711.86,
    cgst: 1144.07,
    sgst: 1144.07,
    igst: 0,
    total: 15000,
    gstAmount: 14000,
    match: "Mismatch",
  },
  {
    id: "inv-3",
    partyId: "patil",
    supplier: "Patil Suppliers",
    gstin: "27AABCP4526D1Z9",
    number: "PAT-2026-156",
    date: "2026-11-23",
    taxable: 7589.29,
    cgst: 455.36,
    sgst: 455.35,
    igst: 0,
    total: 8500,
    gstAmount: null,
    match: "Missing in GSTR-2B",
  },
  {
    id: "inv-4",
    partyId: "agarwal",
    supplier: "Agarwal Traders",
    gstin: "27AABCT3521Q1Z8",
    number: "AGT-2026-1018",
    date: "2026-11-22",
    taxable: 5000,
    cgst: 450,
    sgst: 450,
    igst: 0,
    total: 5900,
    gstAmount: 5900,
    match: "Matched",
  },
  {
    id: "inv-5",
    partyId: "shree",
    supplier: "Shree Enterprises",
    gstin: "27AAECS8192B1Z5",
    number: "SHE-2026-085",
    date: "2026-11-21",
    taxable: 8000,
    cgst: 720,
    sgst: 720,
    igst: 0,
    total: 9440,
    gstAmount: 9440,
    match: "Matched",
  },
];
export const recent: Transaction[] = [
  {
    id: "TXN-1024",
    merchantId: "DEMO-1024",
    partyId: "ramesh",
    kind: "Sale",
    amount: 1280,
    description: "Daily essentials & groceries",
    date: "2026-11-28",
    source: "Manual",
    status: "Completed",
  },
  {
    id: "TXN-1023",
    merchantId: "DEMO-1024",
    partyId: "agarwal",
    kind: "Purchase",
    amount: 11800,
    description: "Stock purchase · AGT-2026-1024",
    date: "2026-11-25",
    source: "Invoice",
    status: "Completed",
  },
  {
    id: "TXN-1022",
    merchantId: "DEMO-1024",
    partyId: "amit",
    kind: "Payment",
    amount: 500,
    description: "Udhar payment received",
    date: "2026-11-27",
    source: "Voice",
    status: "Collected",
  },
  {
    id: "TXN-1021",
    merchantId: "DEMO-1024",
    partyId: "suresh",
    kind: "Credit",
    amount: 1200,
    description: "Monthly grocery purchase",
    date: "2026-11-27",
    source: "Manual",
    status: "Pending",
  },
  {
    id: "TXN-1020",
    merchantId: "DEMO-1024",
    partyId: "shree",
    kind: "Expense",
    amount: 850,
    description: "Shop maintenance",
    date: "2026-11-26",
    source: "Manual",
    status: "Completed",
  },
];
export const initialState: DemoState = {
  transactions: [],
  invoices: seedInvoices,
  resolved: [],
  profile: {
    shop: "Sharma General Store",
    owner: "Ramesh Sharma",
    gstin: "27AABCS1234F1Z5",
    phone: "+91 98765 43210",
    language: "English",
    notifications: true,
  },
};
export function balance(state: DemoState, partyId: string) {
  return (
    (parties.find((p) => p.id === partyId)?.openingBalance ?? 0) +
    state.transactions
      .filter((t) => t.partyId === partyId)
      .reduce(
        (sum, t) => sum + (t.kind === "Credit" ? t.amount : t.kind === "Payment" ? -t.amount : 0),
        0,
      )
  );
}
export function totals(state: DemoState) {
  const sum = (kind: Kind) =>
    state.transactions.filter((t) => t.kind === kind).reduce((s, t) => s + t.amount, 0);
  return {
    sales: 124500 + sum("Sale") + sum("Credit"),
    purchases: 68000 + sum("Purchase"),
    expenses: 4850 + sum("Expense"),
    udhar: parties
      .filter((p) => p.role === "Customer")
      .reduce((s, p) => s + balance(state, p.id), 0),
    collected: 42000 + sum("Payment"),
    itc:
      6400 +
      state.invoices.slice(seedInvoices.length).reduce((s, i) => s + i.cgst + i.sgst + i.igst, 0),
    pending:
      8 + state.invoices.slice(seedInvoices.length).filter((i) => i.match !== "Matched").length,
  };
}
export function addTransaction(state: DemoState, transaction: Transaction): DemoState {
  if (!Number.isFinite(transaction.amount) || transaction.amount <= 0)
    throw new Error("Enter an amount greater than zero.");
  if (transaction.kind === "Payment" && transaction.amount > balance(state, transaction.partyId))
    throw new Error("Payment cannot exceed the outstanding balance.");
  return { ...state, transactions: [transaction, ...state.transactions] };
}
export function addInvoice(state: DemoState, invoice: Invoice): DemoState {
  if (state.invoices.some((i) => i.number === invoice.number && i.gstin === invoice.gstin))
    throw new Error("This supplier invoice is already saved.");
  if (invoice.taxable <= 0 || [invoice.cgst, invoice.sgst, invoice.igst].some((v) => v < 0))
    throw new Error("Check the taxable value and tax amounts.");
  const next = addTransaction(state, {
    id: "TXN-" + invoice.id,
    merchantId: "DEMO-1024",
    partyId: invoice.partyId,
    kind: "Purchase",
    amount: invoice.total,
    description: "Stock purchase · " + invoice.number,
    date: invoice.date,
    source: "Invoice",
    status: "Completed",
  });
  return { ...next, invoices: [...next.invoices, invoice] };
}
export function reconcile(invoice: Invoice): Invoice {
  return {
    ...invoice,
    match:
      invoice.gstAmount === null
        ? "Missing in GSTR-2B"
        : Math.abs(invoice.total - invoice.gstAmount) < 0.01
          ? "Matched"
          : "Mismatch",
  };
}
export function parseCommand(text: string): {
  partyId: string;
  kind: Kind;
  amount: number;
  description: string;
} {
  const lower = text.toLowerCase();
  const amount = Number((text.match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? "0").replaceAll(",", ""));
  const party = parties.find((p) => lower.includes(p.name.split(" ")[0]?.toLowerCase() ?? "___"));
  const kind: Kind =
    lower.includes("wapas") || lower.includes("received")
      ? "Payment"
      : lower.includes("udhar") || lower.includes("credit")
        ? "Credit"
        : lower.includes("stock") || lower.includes("kharida")
          ? "Purchase"
          : lower.includes("supplier")
            ? "Expense"
            : "Sale";
  return {
    partyId: party?.id ?? (kind === "Purchase" || kind === "Expense" ? "agarwal" : "ramesh"),
    kind,
    amount,
    description: text,
  };
}
