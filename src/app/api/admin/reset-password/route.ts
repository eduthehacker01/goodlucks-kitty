import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    // 1. Verify caller is an authenticated, active Admin
    const serverSupabase = await createServerSupabaseClient();
    if (!serverSupabase) {
      return NextResponse.json(
        { error: "Supabase not configured." },
        { status: 500 }
      );
    }

    const { data: authData } = await serverSupabase.auth.getUser();
    if (!authData.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: adminProfile } = await serverSupabase
      .from("users")
      .select("role, status")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (adminProfile?.role !== "admin" || adminProfile?.status !== "active") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    const { userId, newPassword } = await request.json();
    if (!userId || typeof newPassword !== "string" || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Member ID and a new password (min 6 characters) are required." },
        { status: 400 }
      );
    }

    const adminSupabase = createAdminSupabaseClient();
    if (!adminSupabase) {
      return NextResponse.json(
        { error: "Admin service key not configured." },
        { status: 500 }
      );
    }

    // Prevent resetting another admin's password via this endpoint
    const { data: targetUser } = await adminSupabase
      .from("users")
      .select("role, full_name")
      .eq("id", userId)
      .maybeSingle();

    if (targetUser?.role === "admin") {
      return NextResponse.json(
        { error: "Use Security & Password tab to change an Admin password." },
        { status: 403 }
      );
    }

    const { error } = await adminSupabase.auth.admin.updateUserById(userId, {
      password: newPassword,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not reset password." },
      { status: 500 }
    );
  }
}
