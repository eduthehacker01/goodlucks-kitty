import { NextResponse } from "next/server";
import {
  initializePaystackTransaction,
  isPaystackLiveConfigured,
} from "@/lib/paystack";
import { generateTransactionRef } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      email,
      amountKobo,
      circleId,
      circleName,
      roundNumber,
      userId,
      channel,
    } = body;

    if (!email || !amountKobo || amountKobo < 10000) {
      return NextResponse.json(
        { error: "Valid email and amount (minimum ₦100.00) are required." },
        { status: 400 }
      );
    }

    const reference = generateTransactionRef("AJV");
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const channelMap: Record<
      string,
      ("card" | "bank" | "ussd" | "bank_transfer")[]
    > = {
      paystack_card: ["card"],
      paystack_transfer: ["bank_transfer", "bank"],
      paystack_ussd: ["ussd"],
    };

    if (isPaystackLiveConfigured()) {
      const result = await initializePaystackTransaction({
        email,
        amountKobo,
        reference,
        callbackUrl: `${appUrl}/dashboard?paystack_ref=${reference}`,
        channels: channelMap[channel] || [
          "card",
          "bank_transfer",
          "ussd",
          "bank",
        ],
        metadata: {
          circle_id: circleId,
          circle_name: circleName,
          round_number: roundNumber,
          user_id: userId,
        },
      });

      return NextResponse.json({
        mode: "live",
        reference: result.data.reference,
        authorization_url: result.data.authorization_url,
        access_code: result.data.access_code,
      });
    }

    // Sandbox / Demo mode fallback when PAYSTACK_SECRET_KEY is not configured
    return NextResponse.json({
      mode: "sandbox",
      reference,
      authorization_url: null,
      access_code: `DEMO_${reference}`,
      message:
        "Paystack Sandbox Mode active. Set PAYSTACK_SECRET_KEY in .env.local for live Naira checkout.",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initialize payment.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
