import { createClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client for trusted server routes (Paystack webhooks,
 * automated payout disbursements, and admin oversight actions).
 * NEVER import this in client components.
 */
export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || url.includes("your-project-id")) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
