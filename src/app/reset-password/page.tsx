"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      if (!supabase) {
        setError("Authentication service unavailable.");
        setLoading(false);
        return;
      }
      const { error: updateErr } = await supabase.auth.updateUser({
        password,
      });
      if (updateErr) {
        setError(
          updateErr.message ||
            "Your reset link may have expired. Please request a new one."
        );
        setLoading(false);
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/dashboard"), 2000);
    } catch {
      setError("Could not update password. Please request a new reset link.");
    } finally {
      setLoading(false);
    }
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
          {done ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-[#083D2C]" />
              <h1 className="mt-3 text-lg font-bold text-stone-950">
                Password updated!
              </h1>
              <p className="mt-1.5 text-xs text-stone-500">
                Your new password is saved. Redirecting you to your dashboard...
              </p>
              <Link
                href="/login"
                className="mt-5 inline-block rounded-lg bg-[#083D2C] px-4 py-2.5 text-xs font-semibold text-white"
              >
                Go to Sign in
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-bold text-stone-950">
                Set a new password
              </h1>
              <p className="mt-1 text-xs text-stone-500">
                Enter your new password below to regain access to your Goodluck&apos;s Kitty account.
              </p>

              {error && (
                <div className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">
                    New Password
                  </label>
                  <div className="relative mt-1">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 pr-10 text-sm focus:border-[#083D2C] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-400 hover:text-stone-700 cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">
                    Confirm New Password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#083D2C] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-2.5 text-sm font-semibold text-white hover:bg-[#063022] disabled:opacity-60 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 text-[#E5C158]" />
                  {loading ? "Saving..." : "Save New Password"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
