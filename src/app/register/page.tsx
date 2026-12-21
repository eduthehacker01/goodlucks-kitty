"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useAjo } from "@/context/AjoContext";
import { KITTY_PACKAGES } from "@/lib/packages";
import { formatNairaFromKobo } from "@/lib/format";

export default function RegisterPage() {
  const { signUp } = useAjo();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("Umuahia, Abia State");
  const [selectedPackageId, setSelectedPackageId] = useState("pkg-daily-standard");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const pkg = params.get("package");
      if (pkg && KITTY_PACKAGES.some((p) => p.id === pkg)) {
        setSelectedPackageId(pkg);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    const res = await signUp({
      fullName,
      email,
      phone,
      location,
      password,
      initialPackageId: selectedPackageId,
    });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || "Registration failed.");
      return;
    }
    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8] px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#083D2C] text-xs font-black text-[#E5C158]">
            GK
          </div>
          <span className="text-base font-bold text-stone-950">
            Goodluck&apos;s Kitty
          </span>
        </Link>

        <div className="rounded-2xl border border-stone-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-bold text-stone-950">
            Create your account
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Choose a Foodstuff, Provision, or Cash Thrift plan and track every deposit.
          </p>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Chioma Okafor"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#083D2C] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Email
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
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0803 000 0000"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#083D2C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Location
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#083D2C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Starter Savings Plan (Foodstuff, Provision, or Cash Thrift)
              </label>
              <select
                value={selectedPackageId}
                onChange={(e) => setSelectedPackageId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm font-medium focus:border-[#083D2C] focus:outline-none"
              >
                <optgroup label="Daily Annual Foodstuff (350 Days)">
                  {KITTY_PACKAGES.filter((p) => p.category === "daily_annual").map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} — {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}/{pkg.unitLabel} (Total {formatNairaFromKobo(pkg.totalTargetKobo).replace(".00", "")})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Weekly Foodstuff (52 Weeks)">
                  {KITTY_PACKAGES.filter((p) => p.category === "weekly_52").map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} — {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}/{pkg.unitLabel} (Total {formatNairaFromKobo(pkg.totalTargetKobo).replace(".00", "")})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="6-Month Foodstuffs (Jan 1 – June 30)">
                  {KITTY_PACKAGES.filter((p) => p.category === "six_month").map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} — {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}/{pkg.unitLabel} ({formatNairaFromKobo(pkg.totalTargetKobo).replace(".00", "")} Value)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="End-of-Year Provision (12 Months)">
                  {KITTY_PACKAGES.filter((p) => p.category === "provision").map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} — {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}/{pkg.unitLabel} (Total {formatNairaFromKobo(pkg.totalTargetKobo).replace(".00", "")})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Goody's Cash Thrift (Daily 10 · Weekly 20 · Monthly 12)">
                  {KITTY_PACKAGES.filter((p) => p.category === "goodys_cash").map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.name} — {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}/{pkg.unitLabel}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#083D2C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-2.5 text-sm font-semibold text-white hover:bg-[#063022] transition cursor-pointer"
            >
              {loading ? "Creating account..." : "Create account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-stone-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#083D2C] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
