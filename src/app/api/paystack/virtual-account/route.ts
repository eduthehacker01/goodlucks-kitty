import { NextResponse } from "next/server";
import {
  createDedicatedVirtualAccount,
  isPaystackLiveConfigured,
} from "@/lib/paystack";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const { userId, email, fullName, phone } = await request.json();

    if (!email || !fullName) {
      return NextResponse.json(
        { error: "Email and full name are required." },
        { status: 400 }
      );
    }

    const nameParts = String(fullName).trim().split(/\s+/);
    const firstName = nameParts[0] || "Member";
    const lastName = nameParts.slice(1).join(" ") || "AjoVault";

    if (isPaystackLiveConfigured()) {
      const dva = await createDedicatedVirtualAccount({
        email,
        firstName,
        lastName,
        phone: phone || "+2348000000000",
      });

      const supabase = createAdminSupabaseClient();
      if (supabase && userId) {
        await supabase
          .from("users")
          .update({
            paystack_customer_code: dva.customer_code,
            virtual_account_number: dva.account_number,
            virtual_account_bank: dva.bank_name,
          })
          .eq("id", userId);
      }

      return NextResponse.json({ mode: "live", ...dva });
    }

    // Sandbox deterministic Wema Bank virtual account
    const suffix = String(Math.floor(1000000 + Math.random() * 9000000));
    return NextResponse.json({
      mode: "sandbox",
      customer_code: `CUS_DEMO_${suffix}`,
      account_number: `782${suffix}`,
      bank_name: "Wema Bank (Paystack Titan)",
      account_name: `AJOVAULT/${fullName.toUpperCase()}`,
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to provision virtual account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
