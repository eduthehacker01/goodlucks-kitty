import crypto from "crypto";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

export function isPaystackLiveConfigured(): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  return Boolean(secret && secret.startsWith("sk_") && !secret.includes("xxxx"));
}

async function paystackFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ status: boolean; message: string; data: T }> {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  }

  const res = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    cache: "no-store",
  });

  const json = await res.json();
  if (!res.ok || !json.status) {
    throw new Error(json.message || `Paystack API error (${res.status})`);
  }
  return json;
}

export function verifyPaystackWebhookSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature) return false;
  const computed = crypto
    .createHmac("sha512", secret)
    .update(rawBody)
    .digest("hex");
  return crypto.timingSafeEqual(
    Buffer.from(computed, "utf8"),
    Buffer.from(signature, "utf8")
  );
}

export interface InitializeTransactionInput {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl?: string;
  channels?: ("card" | "bank" | "ussd" | "bank_transfer")[];
  metadata?: Record<string, unknown>;
}

export async function initializePaystackTransaction(
  input: InitializeTransactionInput
) {
  return paystackFetch<{
    authorization_url: string;
    access_code: string;
    reference: string;
  }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      channels: input.channels || ["card", "bank_transfer", "ussd", "bank"],
      metadata: input.metadata || {},
    }),
  });
}

export async function verifyPaystackTransaction(reference: string) {
  return paystackFetch<{
    status: string;
    reference: string;
    amount: number;
    channel: string;
    paid_at: string;
    currency: string;
    metadata?: Record<string, unknown>;
  }>(`/transaction/verify/${encodeURIComponent(reference)}`, {
    method: "GET",
  });
}

export async function resolveNubanAccount(
  accountNumber: string,
  bankCode: string
) {
  return paystackFetch<{
    account_number: string;
    account_name: string;
    bank_id: number;
  }>(
    `/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
    { method: "GET" }
  );
}

export async function createDedicatedVirtualAccount(params: {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
}) {
  // 1. Create or fetch Paystack customer
  const customer = await paystackFetch<{ customer_code: string }>("/customer", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      first_name: params.firstName,
      last_name: params.lastName,
      phone: params.phone,
    }),
  });

  // 2. Assign Dedicated Virtual Account (Wema Bank / Titan Paystack)
  const dva = await paystackFetch<{
    bank: { name: string };
    account_name: string;
    account_number: string;
  }>("/dedicated_account", {
    method: "POST",
    body: JSON.stringify({
      customer: customer.data.customer_code,
      preferred_bank: "wema-bank",
    }),
  });

  return {
    customer_code: customer.data.customer_code,
    account_number: dva.data.account_number,
    bank_name: dva.data.bank.name,
    account_name: dva.data.account_name,
  };
}

export async function createTransferRecipient(params: {
  name: string;
  accountNumber: string;
  bankCode: string;
}) {
  return paystackFetch<{
    recipient_code: string;
    details: {
      account_number: string;
      account_name: string;
      bank_name: string;
    };
  }>("/transferrecipient", {
    method: "POST",
    body: JSON.stringify({
      type: "nuban",
      name: params.name,
      account_number: params.accountNumber,
      bank_code: params.bankCode,
      currency: "NGN",
    }),
  });
}

export async function initiatePaystackTransfer(params: {
  amountKobo: number;
  recipientCode: string;
  reference: string;
  reason: string;
}) {
  return paystackFetch<{
    transfer_code: string;
    reference: string;
    status: string;
    amount: number;
  }>("/transfer", {
    method: "POST",
    body: JSON.stringify({
      source: "balance",
      amount: params.amountKobo,
      recipient: params.recipientCode,
      reference: params.reference,
      reason: params.reason,
      currency: "NGN",
    }),
  });
}
