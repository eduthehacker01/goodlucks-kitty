import { NextResponse } from "next/server";
import {
  createTransferRecipient,
  initiatePaystackTransfer,
  isPaystackLiveConfigured,
} from "@/lib/paystack";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateTransactionRef } from "@/lib/format";

export async function POST(request: Request) {
  try {
    const {
      payoutId,
      circleId,
      circleName,
      roundNumber,
      recipientName,
      accountNumber,
      bankCode,
      netPayoutKobo,
      platformFeeKobo,
      adminId,
    } = await request.json();

    if (!recipientName || !accountNumber || !bankCode || !netPayoutKobo) {
      return NextResponse.json(
        { error: "Recipient bank details and payout amount are required." },
        { status: 400 }
      );
    }

    const transferReference = generateTransactionRef("PAYOUT");
    let transferCode = `TRF_DEMO_${transferReference}`;

    if (isPaystackLiveConfigured()) {
      const recipient = await createTransferRecipient({
        name: recipientName,
        accountNumber,
        bankCode,
      });

      const transfer = await initiatePaystackTransfer({
        amountKobo: netPayoutKobo,
        recipientCode: recipient.data.recipient_code,
        reference: transferReference,
        reason: `${circleName || "AjoVault"} Round #${roundNumber} Pot Payout`,
      });

      transferCode = transfer.data.transfer_code;
    }

    const disbursedAt = new Date().toISOString();

    const supabase = createAdminSupabaseClient();
    if (supabase && payoutId) {
      await supabase
        .from("payouts")
        .update({
          status: "disbursed",
          disbursed_at: disbursedAt,
          paystack_transfer_code: transferCode,
          paystack_transfer_reference: transferReference,
          approved_by: adminId || null,
        })
        .eq("id", payoutId);

      await supabase.from("audit_logs").insert({
        actor_id: adminId || null,
        action: "PAYOUT_DISBURSED",
        entity_type: "payout",
        entity_id: payoutId,
        circle_id: circleId || null,
        amount_kobo: netPayoutKobo,
        fee_kobo: platformFeeKobo || 0,
        reference: transferReference,
        metadata: {
          recipient_name: recipientName,
          transfer_code: transferCode,
          round_number: roundNumber,
        },
      });
    }

    return NextResponse.json({
      success: true,
      mode: isPaystackLiveConfigured() ? "live" : "sandbox",
      transferCode,
      transferReference,
      disbursedAt,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to disburse payout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
