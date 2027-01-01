"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock } from "lucide-react";
import { useAjo } from "@/context/AjoContext";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const { login, logout } = useAjo();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await login(email, password);
    if (!res.ok) {
      setLoading(false);
      setError(res.error || "Invalid admin credentials.");
      return;
    }

    // Verify the authenticated account actually has admin role
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user) {
          const { data: profile } = await supabase
            .from("users")
            .select("role")
            .eq("id", authData.user.id)
            .maybeSingle();

          if (profile?.role !== "admin") {
            await logout();
            setLoading(false);
            setError("Access denied. This portal is restricted to administrators.");
            return;
          }
        }
      }
    }

    setLoading(false);
    router.push("/admin");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-950 px-4 py-12 text-white">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#083D2C] text-xs font-black text-[#E5C158] border border-[#E5C158]/30">
            GK
          </div>
          <div>
            <span className="block text-base font-bold text-white">
              Goodluck&apos;s Kitty
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#E5C158]">
              Admin Management Portal
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-800 bg-stone-900 p-7 shadow-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <Lock className="h-3.5 w-3.5" /> Authorized Personnel Only
          </div>
          <h1 className="mt-2 text-xl font-bold text-white">Admin Sign In</h1>
          <p className="mt-1 text-xs text-stone-400">
            Sign in to confirm bank transfers, verify receipts, assign slots, and export reports.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@goodluckskitty.ng"
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-600 focus:border-[#E5C158] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300">
                Password
              </label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-stone-700 bg-stone-950 px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-stone-600 focus:border-[#E5C158] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-400 hover:text-white cursor-pointer"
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

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E5C158] py-2.5 text-sm font-bold text-stone-950 hover:bg-[#d8b447] disabled:opacity-60 transition cursor-pointer"
            >
              {loading ? "Verifying..." : "Enter Admin Portal"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
