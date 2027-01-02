"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, ArrowLeft } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: `${window.location.origin}/reset-password` }
        );
        if (resetErr) {
          setError(resetErr.message);
          setLoading(false);
          return;
        }
      }
    }

    setLoading(false);
    setSent(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] px-4 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#083D2C] text-xs font-black text-[#E5C158]">
            GK
          </div>
          <span className="text-base font-bold text-stone-950">
            Goodluck&apos;s Kitty
          </span>
        </Link>

        <div className="rounded-2xl border border-stone-200 bg-white p-7 shadow-sm">
          {sent ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-[#083D2C]" />
              <h1 className="mt-3 text-lg font-bold text-stone-950">
                Reset link sent
              </h1>
              <p className="mt-1.5 text-xs text-stone-500">
                Check <strong>{email}</strong> for password reset instructions.
              </p>
              <Link
                href="/login"
                className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-[#083D2C] px-4 py-2.5 text-xs font-semibold text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-bold text-stone-950">
                Reset password
              </h1>
              <p className="mt-1 text-xs text-stone-500">
                Enter your email address and we&apos;ll send you a reset link.
              </p>

              {error && (
                <div className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#083D2C] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-[#083D2C] py-2.5 text-sm font-semibold text-white hover:bg-[#063022] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? "Sending..." : "Send reset link"}
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-stone-500">
                <Link
                  href="/login"
                  className="font-semibold text-[#083D2C] hover:underline"
                >
                  ← Back to sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
