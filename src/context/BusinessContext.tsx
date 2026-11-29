import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  isSupabaseConfigured,
  supabase,
  type PartyType,
  type PaymentStatus,
  type ReconciliationStatus,
  type TransactionSource,
  type TransactionType,
} from "@/lib/supabase";
import {
  initialState,
  normalizeAuthIdentifier,
  type BusinessState,
  type Invoice,
  type MerchantProfile,
  type Party,
  type Transaction,
  type UserPreferences,
} from "@/features/vyapar/model";

export interface SignupInput {
  ownerName: string;
  businessName: string;
  contactIdentifier: string;
  businessType: string;
  gstin?: string;
  password: string;
}

export interface LoginInput {
  identifier: string;
  password: string;
}

export interface AddPartyPayload {
  name: string;
  phone?: string;
  gstin?: string;
  party_type: PartyType;
  balance?: number;
}

export interface SaveTransactionPayload {
  party_id?: string | null;
  party_name: string;
  phone?: string;
  type: TransactionType;
  amount: number;
  description: string;
  date?: string;
  payment_status: PaymentStatus;
  source: TransactionSource;
}

export interface SaveInvoicePayload {
  supplier_name: string;
  supplier_gstin: string;
  invoice_number: string;
  invoice_date: string;
  taxable_value: number;
  tax_amount: number;
  total: number;
  reconciliation_status?: ReconciliationStatus;
  reconciliation_note?: string | null;
}

export interface BusinessContextValue {
  ready: boolean;
  loading: boolean;
  dbError: string | null;
  session: Session | null;
  merchant: MerchantProfile | null;
  parties: Party[];
  transactions: Transaction[];
  invoices: Invoice[];
  resolvedAlerts: string[];
  preferences: UserPreferences;
  state: BusinessState;
  signUp: (input: SignupInput) => Promise<void>;
  signIn: (input: LoginInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshData: () => Promise<void>;
  saveTransaction: (payload: SaveTransactionPayload) => Promise<Transaction | null>;
  updateTransaction: (
    txId: string,
    updatedFields: Partial<SaveTransactionPayload>,
  ) => Promise<Transaction>;
  deleteTransaction: (txId: string) => Promise<void>;
  addParty: (payload: AddPartyPayload) => Promise<Party>;
  recordCustomerPayment: (
    partyId: string,
    amount: number,
    date: string,
    note: string,
  ) => Promise<Transaction>;
  saveInvoice: (payload: SaveInvoicePayload) => Promise<Invoice>;
  updateInvoiceReconciliation: (
    invoiceId: string,
    status: ReconciliationStatus,
    note: string,
  ) => Promise<Invoice>;
  updateMerchantProfile: (
    updates: Partial<
      Pick<
        MerchantProfile,
        "owner_name" | "business_name" | "contact_identifier" | "business_type" | "gstin"
      >
    > &
      Partial<UserPreferences>,
  ) => Promise<void>;
  clearMerchantData: () => Promise<void>;
  toggleResolveAlert: (alertId: string) => void;
}

const BusinessContext = createContext<BusinessContextValue | null>(null);

interface DatabaseInsertMerchant {
  id: string;
  owner_name: string;
  business_name: string;
  contact_identifier: string;
  business_type: string;
  gstin: string | null;
}

function extractPreferences(user: User): UserPreferences {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    language: typeof meta["language"] === "string" ? meta["language"] : "English",
    notifications: typeof meta["notifications"] === "boolean" ? meta["notifications"] : true,
  };
}

function buildFallbackMerchant(user: User): DatabaseInsertMerchant {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const ownerName =
    typeof meta["owner_name"] === "string" && meta["owner_name"].trim()
      ? meta["owner_name"].trim()
      : user.email?.split("@")[0] || "Merchant";
  const businessName =
    typeof meta["business_name"] === "string" && meta["business_name"].trim()
      ? meta["business_name"].trim()
      : `${ownerName}'s Business`;
  const contactIdentifier =
    typeof meta["contact_identifier"] === "string" && meta["contact_identifier"].trim()
      ? meta["contact_identifier"].trim()
      : user.email || "";
  const businessType =
    typeof meta["business_type"] === "string" && meta["business_type"].trim()
      ? meta["business_type"].trim()
      : "Retail / Kirana";
  const gstin =
    typeof meta["gstin"] === "string" && meta["gstin"].trim()
      ? meta["gstin"].trim().toUpperCase()
      : null;

  return {
    id: user.id,
    owner_name: ownerName,
    business_name: businessName,
    contact_identifier: contactIdentifier,
    business_type: businessType,
    gstin,
  };
}

function formatSupabaseError(err: { message?: string; code?: string } | null): string {
  if (!err?.message) return "Database request failed.";
  if (err.code === "42501" || /permission denied/i.test(err.message)) {
    return `${err.message}. Run the GRANT permissions SQL in Supabase SQL Editor for authenticated users.`;
  }
  return err.message;
}

export function BusinessProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<BusinessState>(initialState);

  const loadMerchantWorkspace = useCallback(async (user: User) => {
    setLoading(true);
    try {
      const [merchantRes, partiesRes, txnsRes, invoicesRes] = await Promise.all([
        supabase.from("merchants").select("*").eq("id", user.id).maybeSingle(),
        supabase
          .from("parties")
          .select("*")
          .eq("merchant_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("transactions")
          .select("*")
          .eq("merchant_id", user.id)
          .order("date", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("invoices")
          .select("*")
          .eq("merchant_id", user.id)
          .order("invoice_date", { ascending: false })
          .order("created_at", { ascending: false }),
      ]);

      const firstErr =
        merchantRes.error ?? partiesRes.error ?? txnsRes.error ?? invoicesRes.error;
      setDbError(firstErr ? formatSupabaseError(firstErr) : null);

      const fallback = buildFallbackMerchant(user);
      let merchant: MerchantProfile | null = merchantRes.data ?? null;

      if (!merchant && !merchantRes.error) {
        const { data: created, error: healErr } = await supabase
          .from("merchants")
          .upsert(fallback, { onConflict: "id" })
          .select()
          .single();
        if (healErr) {
          setDbError(formatSupabaseError(healErr));
        } else {
          merchant = created;
        }
      }

      if (!merchant) {
        merchant = {
          ...fallback,
          created_at: user.created_at ?? new Date().toISOString(),
        };
      }

      setState((prev) => ({
        merchant,
        preferences: extractPreferences(user),
        parties: partiesRes.data ?? [],
        transactions: txnsRes.data ?? [],
        invoices: invoicesRes.data ?? [],
        resolvedAlerts: prev.resolvedAlerts,
      }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setReady(true);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setReady(true);
          return;
        }
        setSession(data.session);
        if (data.session?.user) {
          try {
            await loadMerchantWorkspace(data.session.user);
          } catch {
            /* Keep active session so user can retry or sign out cleanly. */
          }
        }
        if (mounted) setReady(true);
      })
      .catch(() => {
        if (mounted) setReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user) {
        void loadMerchantWorkspace(nextSession.user).catch(() => {
          /* Handled by active auth request. */
        });
      } else {
        setState(initialState);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadMerchantWorkspace]);

  async function signUp(input: SignupInput) {
    if (!isSupabaseConfigured) {
      throw new Error("Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env first.");
    }
    const ownerName = input.ownerName.trim();
    const businessName = input.businessName.trim();
    const contactIdentifier = input.contactIdentifier.trim();
    const gstin = (input.gstin ?? "").trim().toUpperCase();

    if (!ownerName || !businessName) {
      throw new Error("Enter owner name and shop / business name.");
    }
    if (gstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(gstin)) {
      throw new Error("Enter a valid 15-character GSTIN or leave it blank.");
    }
    if (input.password.length < 6) {
      throw new Error("Password must be at least 6 characters.");
    }

    const email = normalizeAuthIdentifier(contactIdentifier);

    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: {
        data: {
          owner_name: ownerName,
          business_name: businessName,
          contact_identifier: contactIdentifier,
          business_type: input.businessType || "Retail / Kirana",
          gstin: gstin || null,
          language: "English",
          notifications: true,
        },
      },
    });

    if (error) {
      const errCode = (error as { code?: string; status?: number }).code;
      const errStatus = (error as { status?: number }).status;
      if (
        errCode === "over_email_send_rate_limit" ||
        errStatus === 429 ||
        /rate\s*limit/i.test(error.message)
      ) {
        throw new Error(
          "Signup email limit reached on Supabase. Please disable 'Confirm email' in Supabase Auth or wait a few minutes before trying again.",
        );
      }
      throw new Error(error.message);
    }

    if (!data.user) throw new Error("Unable to create user account.");

    let activeSession = data.session;
    let activeUser = data.user;

    if (!activeSession) {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: input.password,
      });
      if (!signInError && signInData.session && signInData.user) {
        activeSession = signInData.session;
        activeUser = signInData.user;
      } else {
        throw new Error(
          "Account created, but email confirmation is still enabled in Supabase. Disable 'Confirm email' in Supabase Auth settings and log in again.",
        );
      }
    }

    const fallbackRow: MerchantProfile = {
      id: activeUser.id,
      owner_name: ownerName,
      business_name: businessName,
      contact_identifier: contactIdentifier,
      business_type: input.businessType || "Retail / Kirana",
      gstin: gstin || null,
      created_at: activeUser.created_at ?? new Date().toISOString(),
    };

    const { data: merchantRow, error: merchantError } = await supabase
      .from("merchants")
      .upsert(
        {
          id: fallbackRow.id,
          owner_name: fallbackRow.owner_name,
          business_name: fallbackRow.business_name,
          contact_identifier: fallbackRow.contact_identifier,
          business_type: fallbackRow.business_type,
          gstin: fallbackRow.gstin,
        },
        { onConflict: "id" },
      )
      .select()
      .single();

    if (merchantError) {
      setDbError(formatSupabaseError(merchantError));
    } else {
      setDbError(null);
    }

    setSession(activeSession);
    setState({
      merchant: merchantRow ?? fallbackRow,
      preferences: extractPreferences(activeUser),
      parties: [],
      transactions: [],
      invoices: [],
      resolvedAlerts: [],
    });
  }

  async function signIn(input: LoginInput) {
    if (!isSupabaseConfigured) {
      throw new Error("Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env first.");
    }
    if (!input.password) {
      throw new Error("Enter your password.");
    }
    const email = normalizeAuthIdentifier(input.identifier);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: input.password,
    });
    if (error) throw new Error(error.message);
    if (!data.user || !data.session) {
      throw new Error("Unable to sign in.");
    }
    setSession(data.session);
    await loadMerchantWorkspace(data.user);
  }

  async function signOut() {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setDbError(null);
    setSession(null);
    setState(initialState);
  }

  async function refreshData() {
    if (!session?.user) return;
    await loadMerchantWorkspace(session.user);
  }

  async function addParty(payload: AddPartyPayload): Promise<Party> {
    if (!session?.user) throw new Error("Not authenticated.");
    const name = payload.name.trim();
    const phone = (payload.phone ?? "").trim();
    const gstin = (payload.gstin ?? "").trim().toUpperCase();
    const openingBalance = Number(payload.balance ?? 0);

    if (!name) throw new Error("Enter a party name.");
    if (gstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(gstin)) {
      throw new Error("Enter a valid 15-character GSTIN or leave it blank.");
    }
    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
      throw new Error("Balance cannot be negative.");
    }

    const existing = state.parties.find(
      (p) =>
        p.party_type === payload.party_type &&
        p.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (existing) {
      throw new Error(`This ${payload.party_type} already exists.`);
    }

    const { data, error } = await supabase
      .from("parties")
      .insert({
        merchant_id: session.user.id,
        name,
        phone: phone || null,
        gstin: gstin || null,
        party_type: payload.party_type,
        balance: openingBalance,
      })
      .select()
      .single();

    if (error) throw new Error(formatSupabaseError(error));
    setState((prev) => ({ ...prev, parties: [data, ...prev.parties] }));
    return data;
  }

  function round2(value: number): number {
    return Math.round(value * 100) / 100;
  }

  function toTitleCase(value: string): string {
    return value
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }

  function getBalanceDelta(
    type: TransactionType,
    paymentStatus: PaymentStatus,
    amount: number,
  ): number {
    if (type === "Sale" && paymentStatus === "Credit") return amount;
    if (type === "Payment") return -amount;
    return 0;
  }

  async function findOrCreateParty(
    userId: string,
    opts: {
      partyId?: string | null;
      partyName: string;
      phone?: string | undefined;
      type: TransactionType;
    },
  ): Promise<Party | null> {
    if (opts.partyId) {
      const local = state.parties.find((p) => p.id === opts.partyId);
      if (local) return local;
      const { data, error } = await supabase
        .from("parties")
        .select("*")
        .eq("id", opts.partyId)
        .eq("merchant_id", userId)
        .maybeSingle();
      if (error) throw new Error(formatSupabaseError(error));
      if (data) return data;
    }

    const trimmedName = opts.partyName.trim();
    if (!trimmedName) return null;

    const localMatch = state.parties.find(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );
    if (localMatch) return localMatch;

    const escaped = trimmedName.replace(/[%_\\]/g, "\\$&");
    const { data: remoteMatch, error: lookupError } = await supabase
      .from("parties")
      .select("*")
      .eq("merchant_id", userId)
      .ilike("name", escaped)
      .limit(1)
      .maybeSingle();

    if (lookupError) throw new Error(formatSupabaseError(lookupError));
    if (remoteMatch) return remoteMatch;

    const partyType: PartyType = opts.type === "Purchase" ? "supplier" : "customer";
    const { data: createdParty, error: partyError } = await supabase
      .from("parties")
      .insert({
        merchant_id: userId,
        name: toTitleCase(trimmedName),
        phone: opts.phone?.trim() || null,
        gstin: null,
        party_type: partyType,
        balance: 0,
      })
      .select()
      .single();

    if (partyError) throw new Error(formatSupabaseError(partyError));
    return createdParty;
  }

  async function updatePartyBalanceInDb(
    userId: string,
    party: Party,
    delta: number,
  ): Promise<Party> {
    if (party.party_type !== "customer" || delta === 0) return party;
    const nextBalance = Math.max(0, round2(Number(party.balance || 0) + delta));
    const { data: savedParty, error: balanceError } = await supabase
      .from("parties")
      .update({ balance: nextBalance })
      .eq("id", party.id)
      .eq("merchant_id", userId)
      .select()
      .single();

    if (balanceError) throw new Error(formatSupabaseError(balanceError));
    return savedParty;
  }

  function mergePartiesInState(prevParties: Party[], updatedList: Party[]): Party[] {
    let next = [...prevParties];
    for (const party of updatedList) {
      const idx = next.findIndex((p) => p.id === party.id);
      if (idx >= 0) {
        next[idx] = party;
      } else {
        next = [party, ...next];
      }
    }
    return next;
  }

  async function saveTransaction(payload: SaveTransactionPayload): Promise<Transaction | null> {
    if (!session?.user) throw new Error("Not authenticated.");
    const userId = session.user.id;
    const amount = Number(payload.amount || 0);
    const trimmedName = payload.party_name.trim();

    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error("Enter a valid non-negative amount.");
    }
    if (amount === 0 && !trimmedName && !payload.party_id) {
      throw new Error("Enter an amount greater than zero.");
    }

    const targetParty = await findOrCreateParty(userId, {
      partyId: payload.party_id ?? null,
      partyName: trimmedName,
      phone: payload.phone,
      type: payload.type,
    });

    if (amount === 0 && targetParty) {
      setState((prev) => ({
        ...prev,
        parties: mergePartiesInState(prev.parties, [targetParty]),
      }));
      return null;
    }

    const description = payload.description.trim() || `${payload.type} entry`;
    const date = payload.date || new Date().toISOString().slice(0, 10);
    const effectiveStatus: PaymentStatus =
      payload.type === "Payment" ? "Paid" : payload.payment_status;

    const delta = getBalanceDelta(payload.type, effectiveStatus, amount);
    const updatedParty =
      targetParty && delta !== 0
        ? await updatePartyBalanceInDb(userId, targetParty, delta)
        : targetParty;

    const { data: createdTxn, error: txnError } = await supabase
      .from("transactions")
      .insert({
        merchant_id: userId,
        party_id: updatedParty?.id ?? null,
        party_name: updatedParty?.name ?? (trimmedName ? toTitleCase(trimmedName) : "Walk-in / Self"),
        type: payload.type,
        amount,
        description,
        date,
        payment_status: effectiveStatus,
        source: payload.source,
      })
      .select()
      .single();

    if (txnError) throw new Error(formatSupabaseError(txnError));

    setState((prev) => ({
      ...prev,
      parties: updatedParty ? mergePartiesInState(prev.parties, [updatedParty]) : prev.parties,
      transactions: [createdTxn, ...prev.transactions],
    }));

    return createdTxn;
  }

  async function updateTransaction(
    txId: string,
    updatedFields: Partial<SaveTransactionPayload>,
  ): Promise<Transaction> {
    if (!session?.user) throw new Error("Not authenticated.");
    const userId = session.user.id;

    const { data: oldTx, error: fetchErr } = await supabase
      .from("transactions")
      .select("*")
      .eq("id", txId)
      .eq("merchant_id", userId)
      .single();

    if (fetchErr || !oldTx) {
      throw new Error(formatSupabaseError(fetchErr) || "Transaction not found.");
    }

    const nextType = updatedFields.type ?? oldTx.type;
    const nextStatus: PaymentStatus =
      nextType === "Payment"
        ? "Paid"
        : updatedFields.payment_status ?? oldTx.payment_status;
    const nextAmount =
      updatedFields.amount !== undefined ? Number(updatedFields.amount) : Number(oldTx.amount);
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
      throw new Error("Enter an amount greater than zero.");
    }

    const nextDescription =
      (updatedFields.description ?? oldTx.description ?? "").trim() || `${nextType} entry`;
    const nextDate = updatedFields.date ?? oldTx.date;
    const nextSource = updatedFields.source ?? oldTx.source;

    const partyChanged =
      updatedFields.party_id !== undefined || updatedFields.party_name !== undefined;

    let newParty: Party | null = null;
    if (partyChanged) {
      newParty = await findOrCreateParty(userId, {
        partyId: updatedFields.party_id ?? null,
        partyName: updatedFields.party_name ?? "",
        phone: updatedFields.phone,
        type: nextType,
      });
    } else if (oldTx.party_id) {
      const { data: existingParty, error: partyFetchErr } = await supabase
        .from("parties")
        .select("*")
        .eq("id", oldTx.party_id)
        .eq("merchant_id", userId)
        .maybeSingle();
      if (partyFetchErr) throw new Error(formatSupabaseError(partyFetchErr));
      newParty = existingParty;
    }

    const oldDelta = getBalanceDelta(oldTx.type, oldTx.payment_status, Number(oldTx.amount));
    const newDelta = getBalanceDelta(nextType, nextStatus, nextAmount);
    const updatedPartiesList: Party[] = [];

    if (oldTx.party_id && newParty && oldTx.party_id === newParty.id) {
      const netDelta = round2(newDelta - oldDelta);
      if (netDelta !== 0) {
        updatedPartiesList.push(await updatePartyBalanceInDb(userId, newParty, netDelta));
      } else {
        updatedPartiesList.push(newParty);
      }
    } else {
      if (oldTx.party_id && oldDelta !== 0) {
        const { data: oldParty, error: oldPartyErr } = await supabase
          .from("parties")
          .select("*")
          .eq("id", oldTx.party_id)
          .eq("merchant_id", userId)
          .maybeSingle();
        if (oldPartyErr) throw new Error(formatSupabaseError(oldPartyErr));
        if (oldParty) {
          updatedPartiesList.push(await updatePartyBalanceInDb(userId, oldParty, -oldDelta));
        }
      }
      if (newParty) {
        if (newDelta !== 0) {
          updatedPartiesList.push(await updatePartyBalanceInDb(userId, newParty, newDelta));
        } else {
          updatedPartiesList.push(newParty);
        }
      }
    }

    const fallbackPartyName =
      updatedFields.party_name !== undefined
        ? updatedFields.party_name.trim()
          ? toTitleCase(updatedFields.party_name)
          : "Walk-in / Self"
        : oldTx.party_name;

    const { data: savedTxn, error: updateErr } = await supabase
      .from("transactions")
      .update({
        party_id: newParty?.id ?? null,
        party_name: newParty?.name ?? fallbackPartyName,
        type: nextType,
        amount: nextAmount,
        description: nextDescription,
        date: nextDate,
        payment_status: nextStatus,
        source: nextSource,
      })
      .eq("id", txId)
      .eq("merchant_id", userId)
      .select()
      .single();

    if (updateErr) throw new Error(formatSupabaseError(updateErr));

    setState((prev) => ({
      ...prev,
      parties: mergePartiesInState(prev.parties, updatedPartiesList),
      transactions: prev.transactions.map((t) => (t.id === txId ? savedTxn : t)),
    }));

    return savedTxn;
  }

  async function deleteTransaction(txId: string): Promise<void> {
    if (!session?.user) throw new Error("Not authenticated.");
    const userId = session.user.id;

    const { data: oldTx, error: fetchErr } = await supabase
      .from("transactions")
      .select("*")
      .eq("id", txId)
      .eq("merchant_id", userId)
      .single();

    if (fetchErr || !oldTx) {
      throw new Error(formatSupabaseError(fetchErr) || "Transaction not found.");
    }

    let updatedParty: Party | null = null;
    const oldDelta = getBalanceDelta(oldTx.type, oldTx.payment_status, Number(oldTx.amount));

    if (oldTx.party_id && oldDelta !== 0) {
      const { data: party, error: partyErr } = await supabase
        .from("parties")
        .select("*")
        .eq("id", oldTx.party_id)
        .eq("merchant_id", userId)
        .maybeSingle();

      if (partyErr) throw new Error(formatSupabaseError(partyErr));
      if (party) {
        updatedParty = await updatePartyBalanceInDb(userId, party, -oldDelta);
      }
    }

    const { error: delErr } = await supabase
      .from("transactions")
      .delete()
      .eq("id", txId)
      .eq("merchant_id", userId);

    if (delErr) throw new Error(formatSupabaseError(delErr));

    setState((prev) => ({
      ...prev,
      parties: updatedParty ? mergePartiesInState(prev.parties, [updatedParty]) : prev.parties,
      transactions: prev.transactions.filter((t) => t.id !== txId),
    }));
  }

  async function recordCustomerPayment(
    partyId: string,
    amount: number,
    date: string,
    note: string,
  ): Promise<Transaction> {
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      throw new Error("Enter a payment amount greater than zero.");
    }
    const customer = state.parties.find((p) => p.id === partyId);
    if (!customer) throw new Error("Customer not found.");
    const txn = await saveTransaction({
      party_id: customer.id,
      party_name: customer.name,
      type: "Payment",
      amount,
      description: note.trim() || "Customer Udhar payment",
      date: date || new Date().toISOString().slice(0, 10),
      payment_status: "Paid",
      source: "Manual",
    });
    if (!txn) throw new Error("Could not record payment.");
    return txn;
  }

  async function saveInvoice(payload: SaveInvoicePayload): Promise<Invoice> {
    if (!session?.user) throw new Error("Not authenticated.");
    const supplierName = payload.supplier_name.trim();
    const supplierGstin = payload.supplier_gstin.trim().toUpperCase();
    const invoiceNumber = payload.invoice_number.trim();
    const taxableValue = Number(payload.taxable_value);
    const taxAmount = Number(payload.tax_amount);
    const total =
      Number.isFinite(Number(payload.total)) && Number(payload.total) > 0
        ? Math.round(Number(payload.total) * 100) / 100
        : Math.round((taxableValue + taxAmount) * 100) / 100;

    if (!supplierName || !invoiceNumber || !payload.invoice_date) {
      throw new Error("Enter supplier name, invoice number, and invoice date.");
    }
    if (supplierGstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(supplierGstin)) {
      throw new Error("Enter a valid 15-character supplier GSTIN or leave it blank.");
    }
    if (
      !Number.isFinite(taxableValue) ||
      taxableValue <= 0 ||
      !Number.isFinite(taxAmount) ||
      taxAmount < 0
    ) {
      throw new Error("Check the taxable value and GST tax amount.");
    }
    if (
      state.invoices.some(
        (i) =>
          i.invoice_number.toLowerCase() === invoiceNumber.toLowerCase() &&
          (i.supplier_gstin ?? "").toUpperCase() === supplierGstin,
      )
    ) {
      throw new Error("This supplier invoice is already saved.");
    }

    let supplier = state.parties.find(
      (p) =>
        p.party_type === "supplier" &&
        p.name.trim().toLowerCase() === supplierName.toLowerCase(),
    );

    if (!supplier) {
      const { data: createdSupplier, error: supplierError } = await supabase
        .from("parties")
        .insert({
          merchant_id: session.user.id,
          name: supplierName,
          phone: null,
          gstin: supplierGstin || null,
          party_type: "supplier",
          balance: 0,
        })
        .select()
        .single();
      if (supplierError) throw new Error(formatSupabaseError(supplierError));
      supplier = createdSupplier;
    }

    const { data: createdInvoice, error: invError } = await supabase
      .from("invoices")
      .insert({
        merchant_id: session.user.id,
        supplier_id: supplier.id,
        supplier_name: supplierName,
        supplier_gstin: supplierGstin || null,
        invoice_number: invoiceNumber,
        invoice_date: payload.invoice_date,
        taxable_value: taxableValue,
        tax_amount: taxAmount,
        total,
        file_url: null,
        reconciliation_status: payload.reconciliation_status ?? "Pending",
        reconciliation_note: payload.reconciliation_note ?? null,
      })
      .select()
      .single();

    if (invError) throw new Error(formatSupabaseError(invError));

    const { data: createdTxn, error: txnError } = await supabase
      .from("transactions")
      .insert({
        merchant_id: session.user.id,
        party_id: supplier.id,
        party_name: supplierName,
        type: "Purchase",
        amount: total,
        description: "Purchase invoice · " + invoiceNumber,
        date: payload.invoice_date,
        payment_status: "Paid",
        source: "Invoice OCR",
      })
      .select()
      .single();

    if (txnError) throw new Error(formatSupabaseError(txnError));

    setState((prev) => {
      const supplierExists = prev.parties.some((p) => p.id === supplier.id);
      return {
        ...prev,
        parties: supplierExists ? prev.parties : [supplier, ...prev.parties],
        invoices: [createdInvoice, ...prev.invoices],
        transactions: [createdTxn, ...prev.transactions],
      };
    });

    return createdInvoice;
  }

  async function updateInvoiceReconciliation(
    invoiceId: string,
    status: ReconciliationStatus,
    note: string,
  ): Promise<Invoice> {
    if (!session?.user) throw new Error("Not authenticated.");
    const { data, error } = await supabase
      .from("invoices")
      .update({
        reconciliation_status: status,
        reconciliation_note: note.trim() || null,
      })
      .eq("id", invoiceId)
      .eq("merchant_id", session.user.id)
      .select()
      .single();

    if (error) throw new Error(formatSupabaseError(error));

    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) => (i.id === invoiceId ? data : i)),
    }));
    return data;
  }

  async function updateMerchantProfile(
    updates: Partial<
      Pick<
        MerchantProfile,
        "owner_name" | "business_name" | "contact_identifier" | "business_type" | "gstin"
      >
    > &
      Partial<UserPreferences>,
  ) {
    if (!session?.user) throw new Error("Not authenticated.");

    const base = state.merchant ?? {
      ...buildFallbackMerchant(session.user),
      created_at: session.user.created_at ?? new Date().toISOString(),
    };

    const fullMerchantRow: DatabaseInsertMerchant = {
      id: session.user.id,
      owner_name: updates.owner_name ?? base.owner_name,
      business_name: updates.business_name ?? base.business_name,
      contact_identifier: updates.contact_identifier ?? base.contact_identifier,
      business_type: updates.business_type ?? base.business_type,
      gstin: updates.gstin !== undefined ? updates.gstin : base.gstin,
    };

    const nextPrefs: UserPreferences = {
      language: updates.language ?? state.preferences.language,
      notifications: updates.notifications ?? state.preferences.notifications,
    };

    // Apply preference updates optimistically so language/notification toggles react immediately.
    setState((prev) => ({
      ...prev,
      preferences: nextPrefs,
    }));

    const { error: metaErr } = await supabase.auth.updateUser({
      data: {
        owner_name: fullMerchantRow.owner_name,
        business_name: fullMerchantRow.business_name,
        contact_identifier: fullMerchantRow.contact_identifier,
        business_type: fullMerchantRow.business_type,
        gstin: fullMerchantRow.gstin,
        language: nextPrefs.language,
        notifications: nextPrefs.notifications,
      },
    });
    if (metaErr) throw new Error(metaErr.message);

    const hasMerchantFields =
      updates.owner_name !== undefined ||
      updates.business_name !== undefined ||
      updates.contact_identifier !== undefined ||
      updates.business_type !== undefined ||
      updates.gstin !== undefined;

    let updatedMerchant: MerchantProfile = {
      ...fullMerchantRow,
      created_at: base.created_at,
    };

    if (hasMerchantFields) {
      const { data, error } = await supabase
        .from("merchants")
        .upsert(fullMerchantRow, { onConflict: "id" })
        .select()
        .single();
      if (error) {
        setDbError(formatSupabaseError(error));
        throw new Error(formatSupabaseError(error));
      }
      setDbError(null);
      updatedMerchant = data;
    }

    setState((prev) => ({
      ...prev,
      merchant: updatedMerchant,
      preferences: nextPrefs,
    }));
  }

  async function clearMerchantData() {
    if (!session?.user) throw new Error("Not authenticated.");
    const uid = session.user.id;
    const [invDel, txnDel, partyDel] = await Promise.all([
      supabase.from("invoices").delete().eq("merchant_id", uid),
      supabase.from("transactions").delete().eq("merchant_id", uid),
      supabase.from("parties").delete().eq("merchant_id", uid),
    ]);
    if (invDel.error) throw new Error(formatSupabaseError(invDel.error));
    if (txnDel.error) throw new Error(formatSupabaseError(txnDel.error));
    if (partyDel.error) throw new Error(formatSupabaseError(partyDel.error));

    setState((prev) => ({
      ...prev,
      parties: [],
      transactions: [],
      invoices: [],
      resolvedAlerts: [],
    }));
  }

  function toggleResolveAlert(alertId: string) {
    setState((prev) => {
      const exists = prev.resolvedAlerts.includes(alertId);
      return {
        ...prev,
        resolvedAlerts: exists
          ? prev.resolvedAlerts.filter((id) => id !== alertId)
          : [...prev.resolvedAlerts, alertId],
      };
    });
  }

  return (
    <BusinessContext.Provider
      value={{
        ready,
        loading,
        dbError,
        session,
        merchant: state.merchant,
        parties: state.parties,
        transactions: state.transactions,
        invoices: state.invoices,
        resolvedAlerts: state.resolvedAlerts,
        preferences: state.preferences,
        state,
        signUp,
        signIn,
        signOut,
        refreshData,
        saveTransaction,
        updateTransaction,
        deleteTransaction,
        addParty,
        recordCustomerPayment,
        saveInvoice,
        updateInvoiceReconciliation,
        updateMerchantProfile,
        clearMerchantData,
        toggleResolveAlert,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness() {
  const value = useContext(BusinessContext);
  if (!value) throw new Error("BusinessContext provider is missing");
  return value;
}
