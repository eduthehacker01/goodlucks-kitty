"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ShoppingBag,
  Mail,
  Lock,
  ArrowRight,
  UserCheck,
  ShieldAlert,
} from "lucide-react";
import { useAjo } from "@/context/AjoContext";

export default function LoginPage() {
  const { login, switchDemoRole } = useAjo();
  const router = useRouter();
  const [email, setEmail] = useState("chinedu@goodluckskitty.ng");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);

    if (!res.ok) {
      setError(res.error || "Login failed.");
      return;
    }

    if (email.trim().toLowerCase().includes("admin")) {
      router.push("/admin");
    } else {
      router.push("/dashboard");
    }
  };

  const quickLogin = (role: "member" | "admin") => {
    switchDemoRole(role);
    router.push(role === "admin" ? "/admin" : "/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#0a4d2a] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d4af37] text-[#0a4d2a]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <div>
            <span className="block text-2xl font-extrabold text-white">
              Goodluck&apos;s Kitty
            </span>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#f5d67a]">
              Save Now, Shop Later
            </span>
          </div>
        </Link>

        <div className="rounded-2xl border-2 border-[#d4af37]/50 bg-white p-8 shadow-2xl">
          <h1 className="text-2xl font-extrabold text-[#0a4d2a]">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Log in to track your foodstuff savings balance and payment history.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Email or Phone Number
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="chinedu@goodluckskitty.ng"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-[#0a4d2a] focus:outline-none focus:ring-2 focus:ring-[#0a4d2a]/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-bold text-[#0a4d2a] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-[#0a4d2a] focus:outline-none focus:ring-2 focus:ring-[#0a4d2a]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a4d2a] py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-900 disabled:opacity-60 transition cursor-pointer"
            >
              {loading ? "Signing in..." : "Login to Dashboard"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-400">
              Quick Demo Access
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => quickLogin("member")}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-[#0a4d2a] hover:bg-emerald-100 transition cursor-pointer"
              >
                <UserCheck className="h-4 w-4" /> Member Demo
              </button>
              <button
                type="button"
                onClick={() => quickLogin("admin")}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <ShieldAlert className="h-4 w-4 text-[#f5d67a]" /> Admin Portal
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to Goodluck&apos;s Kitty?{" "}
            <Link
              href="/register"
              className="font-bold text-[#0a4d2a] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
