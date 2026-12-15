import { NextResponse } from "next/server";
import { isPaystackLiveConfigured } from "@/lib/paystack";
import { generateTransactionRef } from "@/lib/format";

/**
 * Charges a previously linked Nigerian debit card using Paystack's
 * Charge Authorization API (/transaction/charge_authorization).
 */
export async function POST(request: Request) {
  try {
    const { email, amountKobo, authorizationCode, metadata } =
      await request.json();

    if (!email || !amountKobo || !authorizationCode) {
      return NextResponse.json(
        { error: "Email, amount, and card authorization code are required." },
        { status: 400 }
      );
    }

    const reference = generateTransactionRef("AUT");
    const receiptNumber = generateTransactionRef("RCP");

    if (isPaystackLiveConfigured()) {
      const secret = process.env.PAYSTACK_SECRET_KEY!;
      const res = await fetch(
        "https://api.paystack.co/transaction/charge_authorization",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${secret}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            amount: amountKobo,
            currency: "NGN",
            authorization_code: authorizationCode,
            reference,
            metadata: metadata || {},
          }),
        }
      );

      const json = await res.json();
      if (!res.ok || !json.status || json.data?.status !== "success") {
        throw new Error(
          json.data?.gateway_response ||
            json.message ||
            "Card charge declined."
        );
      }

      return NextResponse.json({
        verified: true,
        mode: "live",
        reference: json.data.reference,
        receiptNumber,
        paidAt: json.data.transaction_date || new Date().toISOString(),
        channel: "linked_card",
      });
    }

    // Sandbox mode fallback
    return NextResponse.json({
      verified: true,
      mode: "sandbox",
      reference,
      receiptNumber,
      paidAt: new Date().toISOString(),
      channel: "linked_card",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to charge linked card.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
