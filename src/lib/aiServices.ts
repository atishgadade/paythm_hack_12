import type { PaymentStatus, TransactionType } from "@/lib/supabase";

export interface ExtractedTransaction {
  party_name: string;
  amount: number;
  type: TransactionType;
  payment_status: PaymentStatus;
  date: string;
  description: string;
}

export interface ExtractedInvoice {
  supplier_name: string;
  supplier_gstin: string;
  invoice_number: string;
  invoice_date: string;
  taxable_value: number;
  tax_amount: number;
  total: number;
}

const GEMINI_MODEL_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

function getElevenLabsKey(): string {
  const key = (import.meta.env["VITE_ELEVENLABS_API_KEY"] as string | undefined) ?? "";
  if (!key || key.includes("<YOUR_ELEVENLABS_API_KEY>")) {
    throw new Error("Missing VITE_ELEVENLABS_API_KEY in .env.");
  }
  return key;
}

function getGeminiKey(): string {
  const key = (import.meta.env["VITE_GEMINI_API_KEY"] as string | undefined) ?? "";
  if (!key || key.includes("<YOUR_GEMINI_API_KEY>")) {
    throw new Error("Missing VITE_GEMINI_API_KEY in .env.");
  }
  return key;
}

function parseJsonResponse<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

async function callGemini(body: Record<string, unknown>): Promise<string> {
  const apiKey = getGeminiKey();
  const res = await fetch(`${GEMINI_MODEL_URL}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let errMsg = `Gemini request failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson.error?.message) errMsg = errJson.error.message;
    } catch {
      /* Ignore parse failure. */
    }
    throw new Error(errMsg);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }
  return text;
}

async function callElevenLabsScribe(
  audioBlob: Blob,
  apiKey: string,
  modelId: "scribe_v1" | "scribe_v3",
): Promise<Response> {
  const formData = new FormData();
  formData.append("file", audioBlob, "recording.webm");
  formData.append("model_id", modelId);

  return fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
    },
    body: formData,
  });
}

async function parseElevenLabsError(
  res: Response,
): Promise<{ message: string; status: string }> {
  let message = `ElevenLabs speech-to-text failed (${res.status})`;
  let status = "";
  try {
    const errJson = (await res.json()) as {
      detail?: { message?: string; status?: string } | string;
    };
    if (typeof errJson.detail === "string") {
      message = errJson.detail;
    } else if (errJson.detail) {
      if (errJson.detail.message) message = errJson.detail.message;
      if (errJson.detail.status) status = errJson.detail.status;
    }
  } catch {
    /* Ignore non-JSON error body. */
  }
  return { message, status };
}

export async function transcribeAudioWithElevenLabs(audioBlob: Blob): Promise<string> {
  const apiKey = getElevenLabsKey();
  let res = await callElevenLabsScribe(audioBlob, apiKey, "scribe_v1");

  if (!res.ok) {
    let parsed = await parseElevenLabsError(res);
    const combined = `${parsed.status} ${parsed.message}`.toLowerCase();

    if (
      combined.includes("unusual_activity") ||
      combined.includes("free tier access has been disabled")
    ) {
      throw new Error("ELEVENLABS_IP_BLOCKED");
    }

    if (combined.includes("model") && res.status >= 400 && res.status < 500) {
      res = await callElevenLabsScribe(audioBlob, apiKey, "scribe_v3");
      if (!res.ok) {
        parsed = await parseElevenLabsError(res);
        const retryCombined = `${parsed.status} ${parsed.message}`.toLowerCase();
        if (
          retryCombined.includes("unusual_activity") ||
          retryCombined.includes("free tier access has been disabled")
        ) {
          throw new Error("ELEVENLABS_IP_BLOCKED");
        }
        throw new Error(parsed.message);
      }
    } else {
      throw new Error(parsed.message);
    }
  }

  const json = (await res.json()) as { text?: string };
  if (!json.text?.trim()) {
    throw new Error("No speech detected in the recording. Try speaking again or typing below.");
  }
  return json.text.trim();
}

export async function extractTransactionWithGemini(
  transcript: string,
): Promise<ExtractedTransaction> {
  const today = new Date().toISOString().slice(0, 10);
  const prompt = `You are a financial ledger parser for Indian small businesses (Paytm VyaparMitra).
Parse the following merchant voice/text note (which may be in English, Hindi, Marathi, or Hinglish) into strict JSON with these exact keys:
{
  "party_name": string (customer or supplier name, or "" if walk-in / not mentioned),
  "amount": number (numeric INR amount; 0 if adding a new customer without a transaction amount),
  "type": "Sale" | "Purchase" | "Expense" | "Payment",
  "payment_status": "Paid" | "Credit",
  "date": "YYYY-MM-DD" (default to "${today}" if no date is mentioned),
  "description": string (clean concise summary of the transaction)
}

Explicit mapping rules:
- Udhar / Credit sale (e.g. "Sold 1500 to Amit on credit / udhar / baaki", "Ramesh ko 500 ka udhar diya") -> { "type": "Sale", "payment_status": "Credit", "party_name": "Amit", "amount": 1500 }.
- Paid Udhar / Payment received (e.g. "Amit paid 1500", "Amit ne 1500 udhar chukaya", "received 1500 from Amit", "Ramesh ne 1000 wapas diye") -> { "type": "Payment", "payment_status": "Paid", "party_name": "Amit", "amount": 1500 }.
- Add new customer without amount (e.g. "Add new customer Neha", "Naya customer Neha jodo") -> { "type": "Sale", "payment_status": "Paid", "party_name": "Neha", "amount": 0, "description": "New customer added" }.
- Cash/UPI immediate sale (e.g. "Sold 800 to Priya paid via UPI") -> { "type": "Sale", "payment_status": "Paid", "party_name": "Priya", "amount": 800 }.
- Stock purchase ("kharida", "stock", "purchase", "maal") -> "type": "Purchase".
- Shop expense ("kharch", "rent", "bijli", "bill", "expense", "tea", "transport") -> "type": "Expense".
- Return JSON only.

Merchant note: "${transcript}"`;

  const raw = await callGemini({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json" },
  });

  const parsed = parseJsonResponse<Partial<ExtractedTransaction>>(raw);
  const validTypes: TransactionType[] = ["Sale", "Purchase", "Expense", "Payment"];
  const type: TransactionType = validTypes.includes(parsed.type as TransactionType)
    ? (parsed.type as TransactionType)
    : "Sale";
  const payment_status: PaymentStatus =
    type === "Payment"
      ? "Paid"
      : parsed.payment_status === "Credit"
        ? "Credit"
        : "Paid";

  const isoDate =
    typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
      ? parsed.date
      : today;

  const numericAmount = Number(parsed.amount);

  return {
    party_name: typeof parsed.party_name === "string" ? parsed.party_name.trim() : "",
    amount: Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0,
    type,
    payment_status,
    date: isoDate,
    description:
      typeof parsed.description === "string" && parsed.description.trim()
        ? parsed.description.trim()
        : transcript.trim(),
  };
}

export async function extractInvoiceWithGemini(
  fileBase64: string,
  mimeType: string,
): Promise<ExtractedInvoice> {
  const today = new Date().toISOString().slice(0, 10);
  const prompt = `Extract Indian GST purchase invoice fields from this document into strict JSON:
{
  "supplier_name": string (legal or trade name of the seller/supplier),
  "supplier_gstin": string (15-character uppercase GSTIN if visible, otherwise ""),
  "invoice_number": string (invoice/bill number, otherwise ""),
  "invoice_date": "YYYY-MM-DD" (default "${today}" if missing),
  "taxable_value": number (amount before GST tax),
  "tax_amount": number (sum of CGST + SGST + IGST),
  "total": number (grand total invoice amount)
}
Return JSON only.`;

  const raw = await callGemini({
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { data: fileBase64, mimeType } },
          { text: prompt },
        ],
      },
    ],
    generationConfig: { responseMimeType: "application/json" },
  });

  const parsed = parseJsonResponse<Partial<ExtractedInvoice>>(raw);
  const taxable = Number.isFinite(Number(parsed.taxable_value))
    ? Math.max(0, Number(parsed.taxable_value))
    : 0;
  const tax = Number.isFinite(Number(parsed.tax_amount))
    ? Math.max(0, Number(parsed.tax_amount))
    : 0;
  const total =
    Number.isFinite(Number(parsed.total)) && Number(parsed.total) > 0
      ? Number(parsed.total)
      : Math.round((taxable + tax) * 100) / 100;

  return {
    supplier_name:
      typeof parsed.supplier_name === "string" ? parsed.supplier_name.trim() : "",
    supplier_gstin:
      typeof parsed.supplier_gstin === "string"
        ? parsed.supplier_gstin.trim().toUpperCase()
        : "",
    invoice_number:
      typeof parsed.invoice_number === "string" ? parsed.invoice_number.trim() : "",
    invoice_date:
      typeof parsed.invoice_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.invoice_date)
        ? parsed.invoice_date
        : today,
    taxable_value: taxable,
    tax_amount: tax,
    total,
  };
}

export async function askBusinessAssistant(
  question: string,
  liveSnapshot: object,
  language = "English",
): Promise<string> {
  const systemInstruction =
    "You are Paytm VyaparMitra, an AI business companion for Indian merchants. " +
    `Respond in ${language} (using natural, clear merchant-friendly language). ` +
    "Use ONLY the provided JSON snapshot of the merchant's live Supabase records (never invent numbers or names). " +
    "Format all currency values in Indian Rupees (₹) using en-IN formatting. " +
    "Cite real customer/supplier names, pending Udhar balances, and invoice numbers when present in the snapshot. " +
    "Explicitly note that GST and ITC insights are readiness summaries rather than formal tax or legal advice.";

  const userPrompt = `Merchant live ledger snapshot (JSON):
${JSON.stringify(liveSnapshot)}

Merchant question: ${question}`;

  return callGemini({
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
  });
}
