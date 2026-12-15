import { NextResponse } from "next/server";
import {
  isPaystackLiveConfigured,
  verifyPaystackTransaction,
} from "@/lib/paystack";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateTransactionRef } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const { reference, circleId, userId, roundNumber, amountKobo, channel } =
      await request.json();

    if (!reference) {
      return NextResponse.json(
        { error: "Transaction reference is required." },
        { status: 400 }
      );
    }

    let verifiedStatus = "success";
    let paidAt = new Date().toISOString();
    let verifiedChannel = channel || "card";
    let verifiedAmount = amountKobo || 0;

    if (isPaystackLiveConfigured()) {
      const verification = await verifyPaystackTransaction(reference);
      verifiedStatus = verification.data.status;
      paidAt = verification.data.paid_at || paidAt;
      verifiedChannel = verification.data.channel || verifiedChannel;
      verifiedAmount = verification.data.amount || verifiedAmount;

      if (verifiedStatus !== "success") {
        return NextResponse.json(
          { error: `Transaction status is ${verifiedStatus}` },
          { status: 400 }
        );
      }
    }

    const receiptNumber = generateTransactionRef("RCP");

    // Persist to Supabase if configured
    const supabase = createAdminSupabaseClient();
    if (supabase && circleId && userId) {
      await supabase
        .from("contributions")
        .upsert(
          {
            transaction_ref: reference,
            paystack_reference: reference,
            circle_id: circleId,
            user_id: userId,
            round_number: roundNumber || 1,
            amount_kobo: verifiedAmount,
            status: "success",
            paid_at: paidAt,
            paystack_channel: verifiedChannel,
            receipt_number: receiptNumber,
            due_date: new Date().toISOString().split("T")[0],
          },
          { onConflict: "circle_id,user_id,round_number" }
        );

      await supabase.from("audit_logs").insert({
        actor_id: userId,
        action: "CONTRIBUTION_PAID",
        entity_type: "contribution",
        circle_id: circleId,
        amount_kobo: verifiedAmount,
        reference,
        metadata: { channel: verifiedChannel, receipt_number: receiptNumber },
      });
    }

    return NextResponse.json({
      verified: true,
      reference,
      receiptNumber,
      paidAt,
      channel: verifiedChannel,
      amountKobo: verifiedAmount,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to verify transaction.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
