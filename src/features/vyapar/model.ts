import type {
  Database,
  PartyType,
  PaymentStatus,
  ReconciliationStatus,
  TransactionSource,
  TransactionType,
} from "@/lib/supabase";

export type {
  PartyType,
  PaymentStatus,
  ReconciliationStatus,
  TransactionSource,
  TransactionType,
};
export type PaymentMode = "UPI" | "Cash" | "Bank";

export type MerchantProfile = Database["public"]["Tables"]["merchants"]["Row"];
export type Party = Database["public"]["Tables"]["parties"]["Row"];
export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type Invoice = Database["public"]["Tables"]["invoices"]["Row"];

export interface UserPreferences {
  language: string;
  notifications: boolean;
}

export interface BusinessState {
  merchant: MerchantProfile | null;
  preferences: UserPreferences;
  parties: Party[];
  transactions: Transaction[];
  invoices: Invoice[];
  resolvedAlerts: string[];
}

export const initialState: BusinessState = {
  merchant: null,
  preferences: {
    language: "English",
    notifications: true,
  },
  parties: [],
  transactions: [],
  invoices: [],
  resolvedAlerts: [],
};

export const money = (value: number) =>
  "₹" + Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function normalizeAuthIdentifier(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Enter a phone number or email address.");
  }
  if (trimmed.includes("@")) {
    return trimmed.toLowerCase();
  }
  const digits = trimmed.replace(/\D/g, "");
  const normalized =
    digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (normalized.length < 10) {
    throw new Error("Enter a valid 10-digit phone number or email address.");
  }
  return `${normalized}@vyaparmitra.local`;
}

export function totals(state: Pick<BusinessState, "parties" | "transactions" | "invoices">) {
  const sumType = (type: TransactionType) =>
    state.transactions
      .filter((t) => t.type === type)
      .reduce((s, t) => s + Number(t.amount || 0), 0);

  const paidSales = state.transactions
    .filter((t) => t.type === "Sale" && t.payment_status === "Paid")
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const paymentTxns = sumType("Payment");

  return {
    sales: sumType("Sale"),
    purchases: sumType("Purchase"),
    expenses: sumType("Expense"),
    udhar: state.parties
      .filter((p) => p.party_type === "customer")
      .reduce((s, p) => s + Math.max(0, Number(p.balance || 0)), 0),
    collected: paidSales + paymentTxns,
    itc: state.invoices
      .filter((i) => i.reconciliation_status === "Matched")
      .reduce((s, i) => s + Number(i.tax_amount || 0), 0),
    pending: state.invoices.filter((i) => i.reconciliation_status !== "Matched").length,
  };
}

export function reconcileStatus(
  totalAmount: number,
  gstr2bAmount: number | null,
): ReconciliationStatus {
  if (gstr2bAmount === null) return "Missing";
  return Math.abs(totalAmount - gstr2bAmount) < 0.01 ? "Matched" : "Mismatch";
}

export function parseGstr2bFromNote(note: string | null): number | null {
  if (!note) return null;
  const match = note.match(/GSTR-2B:\s*([0-9]+(?:\.[0-9]+)?)/i);
  if (!match?.[1]) return null;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : null;
}

export function parseCommand(
  text: string,
  availableParties: Party[] = [],
): {
  partyId: string;
  partyName: string;
  type: TransactionType;
  paymentStatus: PaymentStatus;
  amount: number;
  date: string;
  note: string;
} {
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();
  const amount = Number((trimmed.match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? "0").replaceAll(",", ""));

  const matchedParty = availableParties.find((p) => {
    const first = p.name.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
    return (
      first.length > 0 &&
      (lower.includes(p.name.toLowerCase()) || lower.includes(first))
    );
  });

  let inferredPartyName = matchedParty?.name ?? "";
  if (!inferredPartyName) {
    const leadMatch = trimmed.match(/^([A-Za-z][A-Za-z\s]{1,24}?)\s+(?:ko|ne|se|paid|gave|owes)\b/i);
    if (leadMatch?.[1]) {
      inferredPartyName = leadMatch[1].trim();
    } else {
      const prepMatch = trimmed.match(/\b(?:from|to)\s+([A-Za-z][A-Za-z\s]{1,24}?)(?=\s+\d|$)/i);
      if (prepMatch?.[1]) {
        inferredPartyName = prepMatch[1].trim();
      }
    }
  }

  const isCredit = lower.includes("udhar") || lower.includes("credit");
  const type: TransactionType =
    lower.includes("wapas") || lower.includes("received") || lower.includes("payment")
      ? "Payment"
      : lower.includes("stock") || lower.includes("kharida") || lower.includes("purchase")
        ? "Purchase"
        : lower.includes("expense") || lower.includes("kharch") || lower.includes("rent")
          ? "Expense"
          : "Sale";

  const paymentStatus: PaymentStatus = isCredit && type !== "Payment" ? "Credit" : "Paid";

  return {
    partyId: matchedParty?.id ?? "",
    partyName: inferredPartyName,
    type,
    paymentStatus,
    amount,
    date: new Date().toISOString().slice(0, 10),
    note: trimmed,
  };
}
