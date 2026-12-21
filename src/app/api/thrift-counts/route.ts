import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

/**
 * Returns aggregate active participant counts per package_id
 * (e.g. { "pkg-cash-daily-30k": 2 }) so members can see
 * "2 of 10 joined — 8 people remaining" without exposing other users' data.
 */
export async function GET() {
  try {
    const supabase = createAdminSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ counts: {} });
    }

    const { data, error } = await supabase
      .from("member_subscriptions")
      .select("package_id")
      .eq("status", "active");

    if (error || !data) {
      return NextResponse.json({ counts: {} });
    }

    const counts: Record<string, number> = {};
    for (const row of data) {
      const pid = String(row.package_id || "");
      if (pid) counts[pid] = (counts[pid] || 0) + 1;
    }

    return NextResponse.json({ counts });
  } catch {
    return NextResponse.json({ counts: {} });
  }
}
