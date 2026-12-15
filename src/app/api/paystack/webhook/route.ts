import { NextResponse } from "next/server";
import { verifyPaystackWebhookSignature } from "@/lib/paystack";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateTransactionRef } from "@/lib/format";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  if (!verifyPaystackWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid Paystack webhook signature." },
      { status: 401 }
    );
  }

  let event: { event: string; data: Record<string, unknown> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      received: true,
      note: "Supabase service key not configured; webhook acknowledged.",
    });
  }

  const data = event.data;

  if (event.event === "charge.success") {
    const reference = String(data.reference || "");
    const amountKobo = Number(data.amount || 0);
    const channel = String(data.channel || "card");
    const paidAt = String(data.paid_at || new Date().toISOString());
    const metadata = (data.metadata || {}) as Record<string, unknown>;
    const receiptNumber = generateTransactionRef("RCP");

    if (metadata.circle_id && metadata.user_id) {
      await supabase.from("contributions").upsert(
        {
          transaction_ref: reference,
          paystack_reference: reference,
          circle_id: String(metadata.circle_id),
          user_id: String(metadata.user_id),
          round_number: Number(metadata.round_number || 1),
          amount_kobo: amountKobo,
          status: "success",
          paid_at: paidAt,
          paystack_channel: channel,
          receipt_number: receiptNumber,
          due_date: new Date().toISOString().split("T")[0],
        },
        { onConflict: "circle_id,user_id,round_number" }
      );

      await supabase.from("audit_logs").insert({
        actor_id: String(metadata.user_id),
        action: "WEBHOOK_CONTRIBUTION_PAID",
        entity_type: "contribution",
        circle_id: String(metadata.circle_id),
        amount_kobo: amountKobo,
        reference,
        metadata: { channel, receipt_number: receiptNumber },
      });
    }
  } else if (event.event === "transfer.success") {
    const reference = String(data.reference || "");
    const transferCode = String(data.transfer_code || "");

    await supabase
      .from("payouts")
      .update({
        status: "disbursed",
        disbursed_at: new Date().toISOString(),
        paystack_transfer_code: transferCode,
      })
      .eq("paystack_transfer_reference", reference);

    await supabase.from("audit_logs").insert({
      action: "WEBHOOK_PAYOUT_DISBURSED",
      entity_type: "payout",
      amount_kobo: Number(data.amount || 0),
      reference,
      metadata: { transfer_code: transferCode },
    });
  } else if (event.event === "transfer.failed") {
    const reference = String(data.reference || "");
    await supabase
      .from("payouts")
      .update({ status: "failed" })
      .eq("paystack_transfer_reference", reference);
  }

  return NextResponse.json({ received: true });
}
