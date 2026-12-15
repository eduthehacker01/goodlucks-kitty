"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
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
      setError(res.error || "Sign in failed.");
      return;
    }

    router.push(
      email.trim().toLowerCase().includes("admin") ? "/admin" : "/dashboard"
    );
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
          <h1 className="text-xl font-bold text-stone-950">Sign in</h1>
          <p className="mt-1 text-xs text-stone-500">
            Track your foodstuff savings balance and payment history.
          </p>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Email or Phone
              </label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#083D2C] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-stone-700">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#083D2C] hover:underline"
                >
                  Forgot?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#083D2C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-2.5 text-sm font-semibold text-white hover:bg-[#063022] transition cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign in"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4 text-xs">
            <button
              type="button"
              onClick={() => {
                switchDemoRole("member");
                router.push("/dashboard");
              }}
              className="font-semibold text-stone-600 hover:text-[#083D2C] cursor-pointer"
            >
              Try Member Account
            </button>
            <button
              type="button"
              onClick={() => {
                switchDemoRole("admin");
                router.push("/admin");
              }}
              className="font-semibold text-stone-600 hover:text-[#083D2C] cursor-pointer"
            >
              Try Admin Console
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-stone-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#083D2C] hover:underline"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
