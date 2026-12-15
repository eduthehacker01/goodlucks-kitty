import { NextResponse } from "next/server";
import {
  isPaystackLiveConfigured,
  resolveNubanAccount,
} from "@/lib/paystack";

export async function POST(request: Request) {
  try {
    const { accountNumber, bankCode, fallbackName } = await request.json();

    if (!accountNumber || !/^\d{10}$/.test(accountNumber) || !bankCode) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit NUBAN account number and bank." },
        { status: 400 }
      );
    }

    if (isPaystackLiveConfigured()) {
      const result = await resolveNubanAccount(accountNumber, bankCode);
      return NextResponse.json({
        mode: "live",
        account_number: result.data.account_number,
        account_name: result.data.account_name,
      });
    }

    // Sandbox verification response
    return NextResponse.json({
      mode: "sandbox",
      account_number: accountNumber,
      account_name: (fallbackName || "VERIFIED NIGERIAN ACCOUNT").toUpperCase(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not resolve NUBAN account.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
