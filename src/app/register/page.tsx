"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Calendar, CheckCircle2, ExternalLink, Eye, EyeOff, MessageCircle } from "lucide-react";
import { useAjo } from "@/context/AjoContext";
import {
  GOODLUCK_CONTACT,
  isFoodstuffPackage,
  KITTY_PACKAGES,
  type PackageCategory,
} from "@/lib/packages";
import { formatNairaFromKobo } from "@/lib/format";

const SCHEME_OPTIONS: { id: PackageCategory; label: string }[] = [
  { id: "cash_daily", label: "Goody's Cash Thrift — Daily (10 People · Reg ₦500)" },
  { id: "cash_weekly", label: "Goody's Cash Thrift — Weekly (20 People · Reg ₦1,000)" },
  { id: "cash_monthly", label: "Goody's Cash Thrift — Monthly (12 People · Jan–Dec · Reg ₦2,000)" },
  { id: "daily_annual", label: "Foodstuff — Daily Annual (350 Days)" },
  { id: "weekly_52", label: "Foodstuff — Weekly (52 Weeks)" },
  { id: "six_month", label: "Foodstuff — 6-Month Plan (Jan 1 – June 30)" },
  { id: "provision", label: "End-of-Year Provision (12 Months)" },
];

export default function RegisterPage() {
  const { signUp } = useAjo();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("Umuahia, Abia State");
  const [selectedCategory, setSelectedCategory] =
    useState<PackageCategory>("cash_daily");
  const [selectedPackageId, setSelectedPackageId] = useState("pkg-cash-daily-30k");
  const [referralCode, setReferralCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [clickedWhatsAppGroup, setClickedWhatsAppGroup] = useState(false);
  const [confirmedWhatsAppGroup, setConfirmedWhatsAppGroup] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const pkgId = params.get("package");
      const found = KITTY_PACKAGES.find((p) => p.id === pkgId);
      if (found) {
        setSelectedCategory(found.category);
        setSelectedPackageId(found.id);
      }
      const ref = params.get("ref");
      if (ref) {
        setReferralCode(ref.trim().toUpperCase());
        if (!found) {
          setSelectedCategory("daily_annual");
          setSelectedPackageId("pkg-daily-standard");
        }
      }
    }
  }, []);

  const packagesInCategory = KITTY_PACKAGES.filter(
    (p) => p.category === selectedCategory
  );
  const activePkg =
    packagesInCategory.find((p) => p.id === selectedPackageId) ||
    packagesInCategory[0];

  const handleCategoryChange = (cat: PackageCategory) => {
    setSelectedCategory(cat);
    const first = KITTY_PACKAGES.find((p) => p.category === cat);
    if (first) setSelectedPackageId(first.id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (!clickedWhatsAppGroup || !confirmedWhatsAppGroup) {
      setError(
        "Please click the WhatsApp Group link below to join our official community before creating your account."
      );
      return;
    }
    setLoading(true);
    const res = await signUp({
      fullName,
      email,
      phone,
      location,
      password,
      initialPackageId: activePkg?.id || selectedPackageId,
      referredByCode:
        isFoodstuffPackage(selectedCategory) && referralCode.trim()
          ? referralCode.trim()
          : undefined,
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
            Pick Cash Thrift (Daily, Weekly, or Monthly) or Foodstuff / Provision savings.
          </p>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#B48A2C]/35 bg-amber-50/80 px-3.5 py-2.5 text-xs text-stone-800">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#083D2C]" />
            <p>
              <strong className="text-[#083D2C]">Savings Kick-Off Notice:</strong>{" "}
              Registration is open now. Official savings contributions begin on{" "}
              <strong>January 1st, 2027</strong> — register now to secure your package &amp; slot!
            </p>
          </div>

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

            {/* STEP 1: CHOOSE SAVINGS TYPE */}
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                1. Savings Type
              </label>
              <select
                value={selectedCategory}
                onChange={(e) =>
                  handleCategoryChange(e.target.value as PackageCategory)
                }
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 focus:border-[#083D2C] focus:outline-none"
              >
                {SCHEME_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* STEP 2: CHOOSE SPECIFIC PACKAGE */}
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                2. Choose Package
              </label>
              <select
                value={activePkg?.id || selectedPackageId}
                onChange={(e) => setSelectedPackageId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-900 focus:border-[#083D2C] focus:outline-none"
              >
                {packagesInCategory.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.participantsRequired
                      ? pkg.name
                      : `${pkg.name} — ${formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}/${pkg.unitLabel} (Total ${formatNairaFromKobo(pkg.totalTargetKobo).replace(".00", "")})`}
                  </option>
                ))}
              </select>
              {activePkg && (
                <div className="mt-2 rounded-lg bg-[#FAFAF8] border border-stone-200 px-3 py-2 text-[11px] text-stone-600">
                  <p className="font-semibold text-[#083D2C]">
                    {activePkg.cycleLabel}
                  </p>
                  <p className="mt-0.5">
                    {activePkg.participantsRequired
                      ? `Group of ${activePkg.participantsRequired} people · Payout Pot: `
                      : "Individual End-of-Cycle Target: "}
                    <strong className="text-stone-950">
                      {formatNairaFromKobo(activePkg.totalTargetKobo).replace(".00", "")}
                    </strong>
                  </p>
                </div>
              )}
            </div>

            {isFoodstuffPackage(selectedCategory) && (
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Referral Code{" "}
                  <span className="font-normal text-stone-400">
                    (Optional · Foodstuff Plans Only)
                  </span>
                </label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="e.g. GLK-CHI42 (if a Foodstuff saver invited you)"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#083D2C] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-stone-400">
                  Foodstuff Rice Bonus: counts once you stay consistent on your Foodstuff plan.
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Password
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

            {/* STEP 3: MANDATORY WHATSAPP GROUP JOIN */}
            <div className="rounded-xl border border-[#083D2C]/25 bg-emerald-50/50 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#083D2C]">
                  3. Join Goodluck&apos;s Kitty WhatsApp Group{" "}
                  <span className="text-red-600">*</span>
                </span>
                {clickedWhatsAppGroup && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" /> Opened
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-600">
                Mandatory for all savers: click below to join our official WhatsApp group for updates, group slot alerts, and delivery notices.
              </p>
              <a
                href={GOODLUCK_CONTACT.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setClickedWhatsAppGroup(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-3.5 py-2.5 text-xs font-bold text-stone-950 hover:bg-[#1ebe5b] transition"
              >
                <MessageCircle className="h-4 w-4" />
                Click to Join Official WhatsApp Group
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <label className="flex items-start gap-2 pt-1 text-[11px] font-medium text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedWhatsAppGroup}
                  onChange={(e) => setConfirmedWhatsAppGroup(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-stone-300 text-[#083D2C] focus:ring-[#083D2C]"
                />
                <span>
                  I have clicked the link and joined the official Goodluck&apos;s Kitty WhatsApp Group.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !clickedWhatsAppGroup || !confirmedWhatsAppGroup}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-2.5 text-sm font-semibold text-white hover:bg-[#063022] disabled:cursor-not-allowed disabled:opacity-45 transition cursor-pointer"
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
