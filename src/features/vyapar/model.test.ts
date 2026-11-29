import { describe, it, expect } from "vitest";
import {
  initialState,
  totals,
  normalizeAuthIdentifier,
  parseCommand,
  parseGstr2bFromNote,
  reconcileStatus,
  type Invoice,
  type Party,
} from "./model";

describe("VyaparMitra Supabase ledger model", () => {
  it("starts with zero across all dashboard metrics and empty lists", () => {
    expect(initialState.parties).toHaveLength(0);
    expect(initialState.transactions).toHaveLength(0);
    expect(initialState.invoices).toHaveLength(0);
    expect(totals(initialState)).toEqual({
      sales: 0,
      purchases: 0,
      expenses: 0,
      udhar: 0,
      collected: 0,
      itc: 0,
      pending: 0,
    });
  });

  it("normalizes 10-digit phone numbers to @vyaparmitra.local and preserves emails", () => {
    expect(normalizeAuthIdentifier("9876543210")).toBe("9876543210@vyaparmitra.local");
    expect(normalizeAuthIdentifier("+91 98765 43210")).toBe("9876543210@vyaparmitra.local");
    expect(normalizeAuthIdentifier("Owner@Shop.COM")).toBe("owner@shop.com");
    expect(() => normalizeAuthIdentifier("12345")).toThrow();
  });

  it("computes totals from merchant parties, transactions, and invoices", () => {
    const parties: Party[] = [
      {
        id: "p1",
        merchant_id: "m1",
        name: "Kiran Deshmukh",
        phone: "9876543210",
        gstin: null,
        party_type: "customer",
        balance: 480,
        created_at: "2026-11-28T00:00:00Z",
      },
      {
        id: "p2",
        merchant_id: "m1",
        name: "Metro Wholesale",
        phone: null,
        gstin: "27AABCM1234A1Z5",
        party_type: "supplier",
        balance: 0,
        created_at: "2026-11-28T00:00:00Z",
      },
    ];

    const result = totals({
      parties,
      transactions: [
        {
          id: "t1",
          merchant_id: "m1",
          party_id: "p1",
          party_name: "Kiran Deshmukh",
          type: "Sale",
          amount: 480,
          description: "Groceries",
          date: "2026-11-28",
          payment_status: "Credit",
          source: "Voice",
          created_at: "2026-11-28T00:00:00Z",
        },
        {
          id: "t2",
          merchant_id: "m1",
          party_id: null,
          party_name: "Walk-in / Self",
          type: "Sale",
          amount: 1200,
          description: "Counter sale",
          date: "2026-11-28",
          payment_status: "Paid",
          source: "Manual",
          created_at: "2026-11-28T00:00:00Z",
        },
        {
          id: "t3",
          merchant_id: "m1",
          party_id: "p2",
          party_name: "Metro Wholesale",
          type: "Purchase",
          amount: 11800,
          description: "Stock purchase",
          date: "2026-11-28",
          payment_status: "Paid",
          source: "Invoice OCR",
          created_at: "2026-11-28T00:00:00Z",
        },
      ],
      invoices: [
        {
          id: "i1",
          merchant_id: "m1",
          supplier_id: "p2",
          supplier_name: "Metro Wholesale",
          supplier_gstin: "27AABCM1234A1Z5",
          invoice_number: "MW-001",
          invoice_date: "2026-11-28",
          taxable_value: 10000,
          tax_amount: 1800,
          total: 11800,
          file_url: null,
          reconciliation_status: "Pending",
          reconciliation_note: null,
          created_at: "2026-11-28T00:00:00Z",
        },
      ],
    });

    expect(result).toEqual({
      sales: 1680,
      purchases: 11800,
      expenses: 0,
      udhar: 480,
      collected: 1200,
      itc: 0,
      pending: 1,
    });
  });

  it("parses voice commands against dynamic parties and infers unknown party names", () => {
    const parties: Party[] = [
      {
        id: "p1",
        merchant_id: "m1",
        name: "Kiran Deshmukh",
        phone: null,
        gstin: null,
        party_type: "customer",
        balance: 0,
        created_at: "2026-11-28T00:00:00Z",
      },
    ];
    expect(parseCommand("Kiran ko 280 rupaye udhar.", parties)).toMatchObject({
      partyId: "p1",
      partyName: "Kiran Deshmukh",
      type: "Sale",
      paymentStatus: "Credit",
      amount: 280,
    });

    expect(parseCommand("Received 500 payment from Meera", [])).toMatchObject({
      partyId: "",
      partyName: "Meera",
      type: "Payment",
      paymentStatus: "Paid",
      amount: 500,
    });
  });

  it("reconciles matched, mismatched, and missing GSTR-2B invoices", () => {
    const inv: Invoice = {
      id: "i1",
      merchant_id: "m1",
      supplier_id: "p2",
      supplier_name: "Metro Wholesale",
      supplier_gstin: "27AABCM1234A1Z5",
      invoice_number: "MW-001",
      invoice_date: "2026-11-28",
      taxable_value: 10000,
      tax_amount: 1800,
      total: 11800,
      file_url: null,
      reconciliation_status: "Pending",
      reconciliation_note: "GSTR-2B: 11800",
      created_at: "2026-11-28T00:00:00Z",
    };

    expect(parseGstr2bFromNote(inv.reconciliation_note)).toBe(11800);
    expect(reconcileStatus(Number(inv.total), 11800)).toBe("Matched");
    expect(reconcileStatus(Number(inv.total), 11000)).toBe("Mismatch");
    expect(reconcileStatus(Number(inv.total), null)).toBe("Missing");
  });
});
