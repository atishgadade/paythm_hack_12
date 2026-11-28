import { describe, it, expect } from "vitest";
import {
  initialState,
  totals,
  balance,
  addTransaction,
  addInvoice,
  parseCommand,
  reconcile,
  seedInvoices,
  type Invoice,
  type Transaction,
} from "./model";
const credit: Transaction = {
  id: "test",
  merchantId: "DEMO-1024",
  partyId: "ramesh",
  kind: "Credit",
  amount: 280,
  description: "Oil",
  date: "2026-11-28",
  source: "Voice",
  status: "Pending",
};
describe("Connected merchant demo", () => {
  it("starts with the six requested dashboard values", () => {
    expect(totals(initialState)).toMatchObject({
      sales: 124500,
      purchases: 68000,
      udhar: 8500,
      collected: 42000,
      itc: 6400,
      pending: 8,
    });
  });
  it("confirmed 280 rupee credit updates Ramesh and dashboard", () => {
    const next = addTransaction(initialState, credit);
    expect(balance(next, "ramesh")).toBe(860);
    expect(totals(next).udhar).toBe(8780);
    expect(totals(next).sales).toBe(124780);
  });
  it("500 rupee payment updates collections and balance", () => {
    const next = addTransaction(initialState, { ...credit, kind: "Payment", amount: 500 });
    expect(balance(next, "ramesh")).toBe(80);
    expect(totals(next).collected).toBe(42500);
  });
  it("rejects payments larger than a customer balance", () => {
    expect(() =>
      addTransaction(initialState, { ...credit, kind: "Payment", amount: 581 }),
    ).toThrow();
  });
  it("saved invoice updates purchase records and potential ITC together", () => {
    const invoice: Invoice = {
      id: "new",
      partyId: "agarwal",
      supplier: "Agarwal Traders",
      gstin: "27AABCT3521Q1Z8",
      number: "NEW-1025",
      date: "2026-11-25",
      taxable: 10000,
      cgst: 900,
      sgst: 900,
      igst: 0,
      total: 11800,
      gstAmount: null,
      match: "Needs review",
    };
    const next = addInvoice(initialState, invoice);
    expect(totals(next).purchases).toBe(79800);
    expect(totals(next).itc).toBe(8200);
    expect(next.transactions[0]?.amount).toBe(11800);
    expect(next.invoices.at(-1)?.number).toBe("NEW-1025");
  });
  it("parses the requested Hinglish credit command", () => {
    expect(parseCommand("Ramesh ko 280 rupaye udhar.")).toMatchObject({
      partyId: "ramesh",
      kind: "Credit",
      amount: 280,
    });
  });
  it("matches the sample Agarwal invoice", () => {
    const invoice = seedInvoices[0];
    if (!invoice) throw new Error("Missing fixture");
    expect(reconcile(invoice).match).toBe("Matched");
  });
  it("flags the 15000 versus 14000 sample mismatch", () => {
    const invoice = seedInvoices[1];
    if (!invoice) throw new Error("Missing fixture");
    expect(reconcile(invoice).match).toBe("Mismatch");
    expect(invoice.total - (invoice.gstAmount ?? 0)).toBe(1000);
  });
  it("flags Patil as missing from mock GSTR-2B", () => {
    const invoice = seedInvoices[2];
    if (!invoice) throw new Error("Missing fixture");
    expect(reconcile(invoice).match).toBe("Missing in GSTR-2B");
  });
});
