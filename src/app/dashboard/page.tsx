"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  FileText,
  Gift,
  LayoutDashboard,
  Loader2,
  LogOut,
  PlusCircle,
  Receipt,
  ShieldAlert,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  Wallet,
} from "lucide-react";
import { useAjo } from "@/context/AjoContext";
import {
  formatDateShort,
  formatDateTime,
  formatNairaFromKobo,
  NIGERIAN_BANKS,
} from "@/lib/format";
import { KITTY_PACKAGES, type KittyPackage } from "@/lib/packages";
import type { KycVerification, MemberSubscription } from "@/types/database";
import { KittyPaymentModal } from "@/components/KittyPaymentModal";
import { ReceiptModal, type ReceiptData } from "@/components/ReceiptModal";

type MemberTab = "overview" | "packages" | "payments" | "kyc";

export default function MemberDashboardPage() {
  const {
    state,
    currentUser,
    isHydrated,
    logout,
    switchDemoRole,
    enrollInPackage,
    recordKittyPayment,
    submitKyc,
    updateVirtualAccount,
  } = useAjo();

  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MemberTab>("overview");
  const [toast, setToast] = useState("");
  const [payingTarget, setPayingTarget] = useState<{
    sub: MemberSubscription;
    pkg: KittyPackage;
  } | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);
  const [provisioningVa, setProvisioningVa] = useState(false);

  // KYC form
  const [kycFullName, setKycFullName] = useState(currentUser?.full_name || "");
  const [kycPhone, setKycPhone] = useState(currentUser?.phone || "");
  const [kycBankCode, setKycBankCode] = useState(currentUser?.bank_code || "058");
  const [kycNuban, setKycNuban] = useState(currentUser?.nuban_account_number || "");
  const [kycAccountName, setKycAccountName] = useState(
    currentUser?.account_name || ""
  );
  const [kycIdType, setKycIdType] = useState<KycVerification["id_type"]>("NIN");
  const [kycIdNumber, setKycIdNumber] = useState("");
  const [resolvingNuban, setResolvingNuban] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const mySubscriptions = useMemo(
    () =>
      currentUser
        ? state.subscriptions.filter((s) => s.user_id === currentUser.id)
        : [],
    [currentUser, state.subscriptions]
  );

  const myPayments = useMemo(
    () =>
      currentUser
        ? state.kittyPayments
            .filter((p) => p.user_id === currentUser.id)
            .sort((a, b) => b.paid_at.localeCompare(a.paid_at))
        : [],
    [currentUser, state.kittyPayments]
  );

  // Money Tracker KPIs
  const totalSavedKobo = useMemo(
    () => mySubscriptions.reduce((sum, s) => sum + s.total_paid_kobo, 0),
    [mySubscriptions]
  );

  const totalTargetKobo = useMemo(
    () =>
      mySubscriptions.reduce((sum, s) => {
        const pkg = KITTY_PACKAGES.find((p) => p.id === s.package_id);
        return sum + (pkg ? pkg.totalTargetKobo : 0);
      }, 0),
    [mySubscriptions]
  );

  const remainingTargetKobo = Math.max(0, totalTargetKobo - totalSavedKobo);
  const overallProgressPct =
    totalTargetKobo > 0
      ? Math.min(100, Math.round((totalSavedKobo / totalTargetKobo) * 100))
      : 0;

  const pendingPaymentsKobo = useMemo(
    () =>
      myPayments
        .filter((p) => p.status === "pending")
        .reduce((sum, p) => sum + p.amount_kobo, 0),
    [myPayments]
  );

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f5e9]">
        <Loader2 className="h-8 w-8 animate-spin text-[#0a4d2a]" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0a4d2a] p-6 text-center text-white">
        <ShoppingBag className="h-12 w-12 text-[#f5d67a]" />
        <h1 className="mt-4 text-2xl font-extrabold">
          Log in to Track Your Goodluck&apos;s Kitty Savings
        </h1>
        <p className="mt-2 max-w-md text-sm text-emerald-100">
          Sign in to see your exact Naira balance, foodstuff package progress,
          and payment receipts.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-[#d4af37] px-5 py-2.5 text-sm font-extrabold text-[#0a4d2a]"
          >
            Login to Account
          </Link>
          <button
            onClick={() => switchDemoRole("member")}
            className="rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            Enter Demo Member (Chinedu)
          </button>
        </div>
      </div>
    );
  }

  const referralsCount = currentUser.referrals_count || 0;

  const handleGenerateVa = async () => {
    setProvisioningVa(true);
    try {
      const res = await fetch("/api/paystack/virtual-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser.id,
          email: currentUser.email,
          fullName: currentUser.full_name,
          phone: currentUser.phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      updateVirtualAccount(currentUser.id, data.account_number, data.bank_name);
      showToast(`Virtual account generated: ${data.account_number}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to generate account.");
    } finally {
      setProvisioningVa(false);
    }
  };

  const handleResolveNuban = async () => {
    if (!/^\d{10}$/.test(kycNuban)) {
      showToast("Enter a valid 10-digit NUBAN account number.");
      return;
    }
    setResolvingNuban(true);
    try {
      const res = await fetch("/api/paystack/resolve-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountNumber: kycNuban,
          bankCode: kycBankCode,
          fallbackName: kycFullName || currentUser.full_name,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setKycAccountName(data.account_name);
      showToast(`Verified: ${data.account_name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not verify NUBAN.");
    } finally {
      setResolvingNuban(false);
    }
  };

  const handleSubmitKyc = (e: React.FormEvent) => {
    e.preventDefault();
    const bank = NIGERIAN_BANKS.find((b) => b.code === kycBankCode);
    submitKyc({
      full_name: kycFullName || currentUser.full_name,
      phone: kycPhone || currentUser.phone,
      bank_name: bank?.name || "Nigerian Bank",
      bank_code: kycBankCode,
      nuban_account_number: kycNuban,
      account_name: kycAccountName || currentUser.full_name.toUpperCase(),
      id_type: kycIdType,
      id_number: kycIdNumber || "NIN-VERIFIED",
    });
    showToast("KYC & Bank Profile submitted for Admin review!");
  };

  return (
    <div className="min-h-screen bg-[#f7f5e9] text-slate-900">
      {/* Top Portal Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-900/15 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0a4d2a] text-[#f5d67a]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold text-[#0a4d2a]">
                Goodluck&apos;s Kitty
              </span>
            </Link>
            <span className="hidden rounded-full bg-[#e8f0d8] px-2.5 py-0.5 text-xs font-bold text-[#0a4d2a] sm:inline-block">
              Member Money Tracker
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                switchDemoRole("admin");
                router.push("/admin");
              }}
              className="hidden items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 sm:inline-flex cursor-pointer"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-[#f5d67a]" />
              Admin Portal
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold text-slate-900">
                {currentUser.full_name}
              </p>
              <p className="text-[11px] text-slate-500">
                {currentUser.location || "Umuahia, Abia State"}
              </p>
            </div>
            <button
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>

        {/* Member Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {[
            { id: "overview" as MemberTab, label: "My Money Dashboard", icon: LayoutDashboard },
            { id: "packages" as MemberTab, label: "Add Foodstuff Package", icon: PlusCircle },
            { id: "payments" as MemberTab, label: `Payment History (${myPayments.length})`, icon: Receipt },
            { id: "kyc" as MemberTab, label: "Profile & Bank KYC", icon: UserCheck },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition cursor-pointer ${
                activeTab === t.id
                  ? "border-[#0a4d2a] text-[#0a4d2a]"
                  : "border-transparent text-slate-500 hover:text-slate-900"
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#0a4d2a] px-4 py-3 text-sm font-bold text-white shadow-xl border border-[#d4af37]">
          <CheckCircle2 className="h-4 w-4 text-[#f5d67a]" />
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ==================== TAB 1: PERSONAL MONEY TRACKER ==================== */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* 4 Money KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border-2 border-[#d4af37]/60 bg-[#0a4d2a] p-5 text-white shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#f5d67a]">
                    Total Money Saved
                  </span>
                  <Wallet className="h-5 w-5 text-[#f5d67a]" />
                </div>
                <p className="mt-3 text-3xl font-black text-white">
                  {formatNairaFromKobo(totalSavedKobo)}
                </p>
                <p className="mt-1 text-xs text-emerald-200">
                  Across {mySubscriptions.length} active foodstuff plan(s)
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Total Package Target
                  </span>
                  <TrendingUp className="h-5 w-5 text-[#0a4d2a]" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-slate-900">
                  {formatNairaFromKobo(totalTargetKobo)}
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-700">
                  {overallProgressPct}% of total goal reached
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Remaining Balance
                  </span>
                  <CreditCard className="h-5 w-5 text-amber-600" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-slate-900">
                  {formatNairaFromKobo(remainingTargetKobo)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {pendingPaymentsKobo > 0
                    ? `${formatNairaFromKobo(pendingPaymentsKobo)} pending admin approval`
                    : "All submitted transfers confirmed"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Referral Rice Bonus
                  </span>
                  <Gift className="h-5 w-5 text-[#d4af37]" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-[#0a4d2a]">
                  {referralsCount} Referrals
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-700">
                  {referralsCount >= 10
                    ? "Unlocked: Extra 10kg Bag of Rice!"
                    : referralsCount >= 5
                    ? "Unlocked: Extra 5kg Bag of Rice!"
                    : `${5 - referralsCount} more for Extra 5kg Rice`}
                </p>
              </div>
            </div>

            {/* Virtual Account + Referral Code Banner */}
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl bg-slate-900 p-5 text-white lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f5d67a]">
                      <Building2 className="h-4 w-4" /> Dedicated Bank Transfer Account
                    </span>
                    {currentUser.virtual_account_number ? (
                      <>
                        <p className="mt-1.5 font-mono text-2xl font-extrabold">
                          {currentUser.virtual_account_number}
                        </p>
                        <p className="text-xs text-slate-300">
                          {currentUser.virtual_account_bank} •{" "}
                          <strong>GOODLUCKS KITTY / {currentUser.full_name.toUpperCase()}</strong>
                        </p>
                      </>
                    ) : (
                      <p className="mt-2 text-xs text-slate-300">
                        Generate your personal Wema Bank account number for instant savings deposits.
                      </p>
                    )}
                  </div>
                  {!currentUser.virtual_account_number && (
                    <button
                      onClick={handleGenerateVa}
                      disabled={provisioningVa}
                      className="rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-extrabold text-[#0a4d2a] cursor-pointer"
                    >
                      {provisioningVa ? "Generating..." : "Generate Account"}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#d4af37]/50 bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Your Referral Code
                </p>
                <div className="mt-2 flex items-center justify-between rounded-xl bg-[#f7f5e9] px-3.5 py-2.5">
                  <span className="font-mono text-base font-extrabold text-[#0a4d2a]">
                    {currentUser.referral_code || "GLK-SAVER"}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        currentUser.referral_code || "GLK-SAVER"
                      );
                      showToast("Referral code copied!");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0a4d2a] hover:underline cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Refer 5 = Extra 5kg Rice • Refer 10 = Extra 10kg Rice
                </p>
              </div>
            </div>

            {/* Active Foodstuff Subscriptions */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#0a4d2a]">
                  My Active Foodstuff Savings Plans ({mySubscriptions.length})
                </h2>
                <button
                  onClick={() => setActiveTab("packages")}
                  className="text-xs font-bold text-[#0a4d2a] hover:underline cursor-pointer"
                >
                  + Add Another Package
                </button>
              </div>

              {mySubscriptions.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <p className="text-sm font-bold text-slate-700">
                    You haven&apos;t joined a foodstuff package yet.
                  </p>
                  <button
                    onClick={() => setActiveTab("packages")}
                    className="mt-3 rounded-xl bg-[#0a4d2a] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Choose a Daily or Weekly Package
                  </button>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {mySubscriptions.map((sub) => {
                    const pkg = KITTY_PACKAGES.find(
                      (p) => p.id === sub.package_id
                    );
                    if (!pkg) return null;
                    const pct = Math.min(
                      100,
                      Math.round((sub.total_paid_kobo / pkg.totalTargetKobo) * 100)
                    );
                    const remaining = Math.max(
                      0,
                      pkg.totalTargetKobo - sub.total_paid_kobo
                    );

                    return (
                      <div
                        key={sub.id}
                        className="rounded-2xl border-2 border-[#d4af37]/60 bg-white p-6 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="rounded-full bg-[#e8f0d8] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0a4d2a]">
                              {pkg.frequency === "daily" ? "Daily • 2027 Annual" : "Weekly • 52 Weeks"}
                            </span>
                            <h3 className="mt-1.5 text-xl font-extrabold text-[#0a4d2a]">
                              {pkg.name}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {formatNairaFromKobo(pkg.rateKobo)} / {pkg.unitLabel} • Started {formatDateShort(sub.start_date)}
                            </p>
                          </div>
                          <button
                            onClick={() => setPayingTarget({ sub, pkg })}
                            className="rounded-xl bg-[#0a4d2a] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
                          >
                            Pay Now
                          </button>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f7f5e9] p-3.5 text-xs">
                          <div>
                            <span className="text-slate-500">Amount Paid</span>
                            <p className="mt-0.5 text-base font-extrabold text-[#0a4d2a]">
                              {formatNairaFromKobo(sub.total_paid_kobo)}
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500">Balance Left</span>
                            <p className="mt-0.5 text-base font-extrabold text-slate-900">
                              {formatNairaFromKobo(remaining)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3.5">
                          <div className="flex justify-between text-xs font-bold text-slate-600">
                            <span>
                              {sub.units_paid} / {pkg.durationUnits} {pkg.unitLabel}s paid
                            </span>
                            <span className="text-[#0a4d2a]">{pct}%</span>
                          </div>
                          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-[#0a4d2a] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="mt-4 border-t border-slate-100 pt-3">
                          <p className="text-[11px] font-bold uppercase text-slate-400">
                            Foodstuff Items Included
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            {pkg.items.join(" • ")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: ADD FOODSTUFF PACKAGE ==================== */}
        {activeTab === "packages" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-extrabold text-[#0a4d2a]">
                Enroll in a Goodluck&apos;s Kitty Foodstuff Package
              </h2>
              <p className="text-xs text-slate-600">
                You can run multiple Daily and Weekly packages simultaneously and track every Naira here.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {KITTY_PACKAGES.map((pkg) => {
                const enrolled = mySubscriptions.some(
                  (s) => s.package_id === pkg.id && s.status === "active"
                );
                return (
                  <div
                    key={pkg.id}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[#d4af37]/60 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[#e8f0d8] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#0a4d2a]">
                          {pkg.cycleLabel}
                        </span>
                        {pkg.badge && (
                          <span className="rounded-full bg-[#f5d67a] px-2 py-0.5 text-[10px] font-extrabold text-[#0a4d2a]">
                            {pkg.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-lg font-extrabold text-[#0a4d2a]">
                        {pkg.name}
                      </h3>
                      <p className="mt-1 text-xl font-black text-slate-900">
                        {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}
                        <span className="text-xs font-semibold text-slate-500">
                          {" "}
                          / {pkg.unitLabel}
                        </span>
                      </p>
                      <p className="text-xs font-bold text-amber-700">
                        Total: {formatNairaFromKobo(pkg.totalTargetKobo)}
                      </p>

                      <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                        {pkg.items.map((item) => (
                          <li key={item} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      disabled={enrolled}
                      onClick={() => {
                        const res = enrollInPackage(pkg.id);
                        if (!res.ok) {
                          showToast(res.error || "Could not enroll.");
                        } else {
                          showToast(`Enrolled in ${pkg.name}!`);
                          setActiveTab("overview");
                        }
                      }}
                      className={`mt-5 w-full rounded-xl py-2.5 text-xs font-bold transition ${
                        enrolled
                          ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                          : "bg-[#0a4d2a] text-white hover:bg-emerald-900 cursor-pointer"
                      }`}
                    >
                      {enrolled ? "Already Enrolled ✓" : `Start ${pkg.name} Plan`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: PAYMENT HISTORY & DIGITAL RECEIPTS ==================== */}
        {activeTab === "payments" && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 p-5">
              <h2 className="text-base font-extrabold text-[#0a4d2a]">
                My Payment History &amp; Digital Receipts
              </h2>
              <p className="text-xs text-slate-500">
                Every Naira you have paid into Goodluck&apos;s Kitty with downloadable receipts.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Package</th>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-5 py-3">Amount (₦)</th>
                    <th className="px-5 py-3">Method</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myPayments.map((p) => {
                    const pkg = KITTY_PACKAGES.find((x) => x.id === p.package_id);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {formatDateTime(p.paid_at)}
                        </td>
                        <td className="px-5 py-3.5 font-bold text-slate-900">
                          {pkg?.name || "Package"}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            ({p.units_covered} {pkg?.unitLabel}
                            {p.units_covered > 1 ? "s" : ""})
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                          {p.transaction_ref}
                        </td>
                        <td className="px-5 py-3.5 font-extrabold text-[#0a4d2a]">
                          {formatNairaFromKobo(p.amount_kobo)}
                        </td>
                        <td className="px-5 py-3.5 text-xs uppercase text-slate-600">
                          {p.payment_method.replace("_", " ")}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                              p.status === "success"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {p.status === "success" ? "Confirmed" : "Pending Admin"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {p.status === "success" && (
                            <button
                              onClick={() =>
                                setActiveReceipt({
                                  receiptNumber: p.receipt_number,
                                  transactionRef: p.transaction_ref,
                                  memberName: currentUser.full_name,
                                  memberEmail: currentUser.email,
                                  circleName: `Goodluck's Kitty — ${pkg?.name || "Savings"}`,
                                  roundNumber: p.units_covered,
                                  amountKobo: p.amount_kobo,
                                  penaltyKobo: 0,
                                  channel: p.payment_method,
                                  paidAt: p.paid_at,
                                  type: "contribution",
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#0a4d2a] hover:bg-emerald-50 cursor-pointer"
                            >
                              <FileText className="h-3.5 w-3.5" /> Receipt
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {myPayments.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-8 text-center text-xs text-slate-500"
                      >
                        No payments recorded yet. Click &quot;Pay Now&quot; on your dashboard to make your first deposit!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: PROFILE & BANK KYC ==================== */}
        {activeTab === "kyc" && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#0a4d2a]">
                  Profile &amp; Bank Verification (KYC)
                </h2>
                <p className="text-xs text-slate-500">
                  Keep your Nigerian bank (10-digit NUBAN) and ID verified for smooth withdrawals or refunds.
                </p>
              </div>
              <span className="rounded-full bg-[#e8f0d8] px-3 py-1 text-xs font-bold uppercase text-[#0a4d2a]">
                {currentUser.kyc_status}
              </span>
            </div>

            <form onSubmit={handleSubmitKyc} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={kycFullName}
                    onChange={(e) => setKycFullName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={kycPhone}
                    onChange={(e) => setKycPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Nigerian Bank
                  </label>
                  <select
                    value={kycBankCode}
                    onChange={(e) => setKycBankCode(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  >
                    {NIGERIAN_BANKS.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    10-Digit NUBAN Account Number
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      maxLength={10}
                      required
                      value={kycNuban}
                      onChange={(e) =>
                        setKycNuban(e.target.value.replace(/\D/g, "").slice(0, 10))
                      }
                      placeholder="0123456789"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleResolveNuban}
                      disabled={resolvingNuban}
                      className="rounded-xl bg-[#0a4d2a] px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      {resolvingNuban ? "..." : "Verify"}
                    </button>
                  </div>
                </div>
              </div>

              {kycAccountName && (
                <div className="rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-[#0a4d2a]">
                  Account Name: {kycAccountName}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    ID Type
                  </label>
                  <select
                    value={kycIdType}
                    onChange={(e) =>
                      setKycIdType(e.target.value as KycVerification["id_type"])
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  >
                    <option value="NIN">NIN</option>
                    <option value="BVN">BVN</option>
                    <option value="Voters Card">Voter&apos;s Card</option>
                    <option value="International Passport">International Passport</option>
                    <option value="Drivers License">Driver&apos;s License</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    ID Number
                  </label>
                  <input
                    type="text"
                    required
                    value={kycIdNumber}
                    onChange={(e) => setKycIdNumber(e.target.value)}
                    placeholder="Enter ID number"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0a4d2a] py-3 text-sm font-bold text-white hover:bg-emerald-900 cursor-pointer"
              >
                Save &amp; Submit KYC
              </button>
            </form>
          </div>
        )}
      </main>

      {payingTarget && (
        <KittyPaymentModal
          isOpen={Boolean(payingTarget)}
          onClose={() => setPayingTarget(null)}
          subscription={payingTarget.sub}
          pkg={payingTarget.pkg}
          user={currentUser}
          onPaymentComplete={(res) => {
            recordKittyPayment({
              subscriptionId: payingTarget.sub.id,
              packageId: payingTarget.pkg.id,
              unitsCovered: res.unitsCovered,
              amountKobo: res.amountKobo,
              paymentMethod: res.paymentMethod,
              reference: res.reference,
              receiptNumber: res.receiptNumber,
              status: res.status,
              notes: res.notes,
            });
            showToast(
              res.status === "success"
                ? `Credited ${formatNairaFromKobo(res.amountKobo)} to your ${payingTarget.pkg.name} balance!`
                : `Transfer submitted (${res.reference}). Admin will confirm shortly!`
            );
          }}
          onShowReceipt={(r) => setActiveReceipt(r)}
        />
      )}

      <ReceiptModal
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
    </div>
  );
}
