import { createClient } from "@supabase/supabase-js";

export type PartyType = "customer" | "supplier";
export type TransactionType = "Sale" | "Purchase" | "Expense" | "Payment";
export type PaymentStatus = "Paid" | "Credit";
export type TransactionSource = "Voice" | "Invoice OCR" | "Manual";
export type ReconciliationStatus = "Matched" | "Mismatch" | "Missing" | "Pending";

export interface Database {
  public: {
    Tables: {
      merchants: {
        Row: {
          id: string;
          owner_name: string;
          business_name: string;
          contact_identifier: string;
          business_type: string;
          gstin: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          owner_name: string;
          business_name: string;
          contact_identifier: string;
          business_type: string;
          gstin?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_name?: string;
          business_name?: string;
          contact_identifier?: string;
          business_type?: string;
          gstin?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      parties: {
        Row: {
          id: string;
          merchant_id: string;
          name: string;
          party_type: PartyType;
          phone: string | null;
          gstin: string | null;
          balance: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          merchant_id: string;
          name: string;
          party_type: PartyType;
          phone?: string | null;
          gstin?: string | null;
          balance?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          merchant_id?: string;
          name?: string;
          party_type?: PartyType;
          phone?: string | null;
          gstin?: string | null;
          balance?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          merchant_id: string;
          party_id: string | null;
          party_name: string | null;
          type: TransactionType;
          amount: number;
          description: string | null;
          date: string;
          payment_status: PaymentStatus;
          source: TransactionSource;
          created_at: string;
        };
        Insert: {
          id?: string;
          merchant_id: string;
          party_id?: string | null;
          party_name?: string | null;
          type: TransactionType;
          amount: number;
          description?: string | null;
          date?: string;
          payment_status: PaymentStatus;
          source?: TransactionSource;
          created_at?: string;
        };
        Update: {
          id?: string;
          merchant_id?: string;
          party_id?: string | null;
          party_name?: string | null;
          type?: TransactionType;
          amount?: number;
          description?: string | null;
          date?: string;
          payment_status?: PaymentStatus;
          source?: TransactionSource;
          created_at?: string;
        };
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          merchant_id: string;
          supplier_id: string | null;
          supplier_name: string;
          supplier_gstin: string | null;
          invoice_number: string;
          invoice_date: string;
          taxable_value: number;
          tax_amount: number;
          total: number;
          file_url: string | null;
          reconciliation_status: ReconciliationStatus;
          reconciliation_note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          merchant_id: string;
          supplier_id?: string | null;
          supplier_name: string;
          supplier_gstin?: string | null;
          invoice_number: string;
          invoice_date: string;
          taxable_value?: number;
          tax_amount?: number;
          total?: number;
          file_url?: string | null;
          reconciliation_status?: ReconciliationStatus;
          reconciliation_note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          merchant_id?: string;
          supplier_id?: string | null;
          supplier_name?: string;
          supplier_gstin?: string | null;
          invoice_number?: string;
          invoice_date?: string;
          taxable_value?: number;
          tax_amount?: number;
          total?: number;
          file_url?: string | null;
          reconciliation_status?: ReconciliationStatus;
          reconciliation_note?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

const rawUrl = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? "";
const rawKey = (import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined) ?? "";

export const isSupabaseConfigured =
  /^https?:\/\/.+/.test(rawUrl) &&
  !rawUrl.includes("<YOUR_SUPABASE_URL>") &&
  rawKey.length > 0 &&
  !rawKey.includes("<YOUR_SUPABASE_ANON_KEY>");

const clientUrl = isSupabaseConfigured ? rawUrl : "https://placeholder.supabase.co";
const clientKey = isSupabaseConfigured ? rawKey : "placeholder-anon-key";

export const supabase = createClient<Database>(clientUrl, clientKey);
