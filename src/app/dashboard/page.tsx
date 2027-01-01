"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileText,
  Gift,
  Home,
  Landmark,
  Loader2,
  LogOut,
  Plus,
  Receipt,
  Settings,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useAjo } from "@/context/AjoContext";
import {
  formatDateShort,
  formatDateTime,
  formatNairaFromKobo,
  NIGERIAN_BANKS,
} from "@/lib/format";
import {
  formatSlotLabel,
  getBankAccountsForCategory,
  isFoodstuffPackage,
  KITTY_PACKAGES,
  type KittyPackage,
} from "@/lib/packages";
import type {
  KycVerification,
  MemberSubscription,
  WithdrawalRequest,
} from "@/types/database";
import { KittyPaymentModal } from "@/components/KittyPaymentModal";
import { LinkCardModal } from "@/components/LinkCardModal";
import { PaymentCalendarCard } from "@/components/PaymentCalendarCard";
import { ReceiptModal, type ReceiptData } from "@/components/ReceiptModal";

type MemberTab = "overview" | "withdrawals" | "cards" | "packages" | "payments" | "kyc";

export default function MemberDashboardPage() {
  const {
    state,
    currentUser,
    isHydrated,
    isLiveSupabase,
    packageParticipantCounts,
    logout,
    switchDemoRole,
    enrollInPackage,
    recordKittyPayment,
    submitKyc,
    updateWithdrawalBank,
    requestWithdrawal,
    linkCard,
    removeCard,
    setDefaultCard,
    toggleCardAutosave,
  } = useAjo();

  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MemberTab>("overview");
  const [toast, setToast] = useState("");
  const [copiedAcct, setCopiedAcct] = useState(false);
  const [linkCardOpen, setLinkCardOpen] = useState(false);
  const [payingTarget, setPayingTarget] = useState<{
    sub: MemberSubscription;
    pkg: KittyPackage;
  } | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);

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

  // Payout Wallet & Withdrawal state
  const [withdrawAmountNaira, setWithdrawAmountNaira] = useState("");
  const [withdrawNotes, setWithdrawNotes] = useState("");
  const [bankCodeInput, setBankCodeInput] = useState(
    currentUser?.bank_code || "058"
  );
  const [bankNubanInput, setBankNubanInput] = useState(
    currentUser?.nuban_account_number || ""
  );
  const [bankAcctNameInput, setBankAcctNameInput] = useState(
    currentUser?.account_name || ""
  );
  const [editingBank, setEditingBank] = useState(false);
  const [viewingPayoutProof, setViewingPayoutProof] =
    useState<WithdrawalRequest | null>(null);

  // Sync profile & bank form inputs once Supabase currentUser hydrates
  useEffect(() => {
    if (!currentUser) return;
    setKycFullName(currentUser.full_name || "");
    setKycPhone(currentUser.phone || "");
    if (currentUser.bank_code) {
      setKycBankCode(currentUser.bank_code);
      setBankCodeInput(currentUser.bank_code);
    }
    if (currentUser.nuban_account_number) {
      setKycNuban(currentUser.nuban_account_number);
      setBankNubanInput(currentUser.nuban_account_number);
    }
    if (currentUser.account_name) {
      setKycAccountName(currentUser.account_name);
      setBankAcctNameInput(currentUser.account_name);
    }
  }, [currentUser]);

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

  const myCards = useMemo(
    () =>
      currentUser
        ? (state.linkedCards || []).filter((c) => c.user_id === currentUser.id)
        : [],
    [currentUser, state.linkedCards]
  );

  const myPayoutCredits = useMemo(
    () =>
      currentUser
        ? (state.payoutCredits || [])
            .filter((c) => c.user_id === currentUser.id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
        : [],
    [currentUser, state.payoutCredits]
  );

  const myWithdrawals = useMemo(
    () =>
      currentUser
        ? (state.withdrawalRequests || [])
            .filter((w) => w.user_id === currentUser.id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
        : [],
    [currentUser, state.withdrawalRequests]
  );

  const payoutWalletKobo = currentUser?.payout_wallet_kobo || 0;
  const pendingWithdrawalKobo = useMemo(
    () =>
      myWithdrawals
        .filter((w) => w.status === "pending")
        .reduce((sum, w) => sum + w.amount_kobo, 0),
    [myWithdrawals]
  );
  const totalWithdrawnKobo = useMemo(
    () =>
      myWithdrawals
        .filter((w) => w.status === "paid")
        .reduce((sum, w) => sum + w.amount_kobo, 0),
    [myWithdrawals]
  );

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

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8]">
        <Loader2 className="h-7 w-7 animate-spin text-[#083D2C]" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAF8] p-6 text-center">
        <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#083D2C] text-sm font-black text-[#E5C158]">
            GK
          </div>
          <h1 className="mt-4 text-xl font-bold text-stone-950">
            Sign in to Goodluck&apos;s Kitty
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Track your savings balance, active foodstuff plans, and payment receipts.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/login"
              className="rounded-lg bg-[#083D2C] py-2.5 text-sm font-semibold text-white hover:bg-[#063022]"
            >
              Sign in
            </Link>
            {isLiveSupabase ? (
              <Link
                href="/register"
                className="rounded-lg border border-stone-200 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                Create an Account
              </Link>
            ) : (
              <button
                onClick={() => switchDemoRole("member")}
                className="rounded-lg border border-stone-200 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Preview Member Account
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const referralsCount = currentUser.referrals_count || 0;
  const firstSub = mySubscriptions[0];
  const firstPkg = firstSub
    ? KITTY_PACKAGES.find((p) => p.id === firstSub.package_id)
    : null;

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
    const res = updateWithdrawalBank({
      full_name: kycFullName || currentUser.full_name,
      phone: kycPhone || currentUser.phone,
      bank_name: bank?.name || "Nigerian Bank",
      bank_code: kycBankCode,
      nuban_account_number: kycNuban || currentUser.nuban_account_number || "",
      account_name:
        kycAccountName ||
        kycFullName ||
        currentUser.account_name ||
        currentUser.full_name,
    });
    if (!res.ok) {
      showToast(res.error || "Please enter a valid 10-digit NUBAN account number.");
      return;
    }
    showToast("Profile & bank details saved successfully!");
  };

  const navItems: { id: MemberTab; label: string; icon: typeof Home; badge?: string }[] = [
    { id: "overview", label: "Overview", icon: Home },
    {
      id: "withdrawals",
      label: "Payout & Withdraw",
      icon: ArrowDownToLine,
      badge: payoutWalletKobo > 0 ? "Ready" : undefined,
    },
    { id: "packages", label: "Savings Plans", icon: Plus },
    { id: "payments", label: "Transactions", icon: Receipt },
    { id: "kyc", label: "Profile & Bank", icon: Settings },
  ];

  const handleSaveWithdrawalBank = (e: React.FormEvent) => {
    e.preventDefault();
    const bank = NIGERIAN_BANKS.find((b) => b.code === bankCodeInput);
    const res = updateWithdrawalBank({
      bank_name: bank?.name || "Nigerian Bank",
      bank_code: bankCodeInput,
      nuban_account_number: bankNubanInput,
      account_name: bankAcctNameInput || currentUser.full_name,
    });
    if (!res.ok) {
      showToast(res.error || "Could not save bank details.");
      return;
    }
    setEditingBank(false);
    showToast("Withdrawal bank account saved!");
  };

  const handleRequestWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    const amountKobo = Math.round(Number(withdrawAmountNaira) * 100);
    const res = requestWithdrawal({
      amountKobo,
      notes: withdrawNotes,
    });
    if (!res.ok) {
      showToast(res.error || "Could not submit withdrawal request.");
      return;
    }
    setWithdrawAmountNaira("");
    setWithdrawNotes("");
    showToast("Withdrawal request sent! Admin will transfer to your bank account.");
  };

  return (
    <div className="flex min-h-screen bg-[#FAFAF8] text-stone-900">
      {/* DESKTOP SIDEBAR (PiggyVest / Paystack clean style) */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-stone-200 bg-white p-5 lg:flex">
        <div>
          <Link href="/" className="flex items-center gap-2.5 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#083D2C] text-xs font-black text-[#E5C158]">
              GK
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-bold text-stone-950">
                Goodluck&apos;s Kitty
              </span>
              <span className="block text-[11px] text-stone-500">
                Member Account
              </span>
            </div>
          </Link>

          <nav className="mt-8 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition cursor-pointer ${
                  activeTab === item.id
                    ? "bg-[#083D2C]/8 text-[#083D2C]"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                }`}
              >
                <item.icon className="h-4 w-4" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span className="rounded-full bg-[#E5C158] px-1.5 py-0.5 text-[9px] font-extrabold text-stone-950">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-2 border-t border-stone-100 pt-4">
          <div className="px-2">
            <p className="truncate text-xs font-bold text-stone-900">
              {currentUser.full_name}
            </p>
            <p className="truncate text-[11px] text-stone-500">
              {currentUser.email}
            </p>
          </div>
          <button
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Log out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#083D2C] text-xs font-black text-[#E5C158]">
              GK
            </div>
            <span className="text-sm font-bold text-stone-950">
              Goodluck&apos;s Kitty
            </span>
          </Link>
          <button
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="text-xs font-semibold text-stone-600"
          >
            Log out
          </button>
        </header>

        {/* Mobile Nav Bar */}
        <div className="flex border-b border-stone-200 bg-white px-2 lg:hidden overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold ${
                activeTab === item.id
                  ? "border-[#083D2C] text-[#083D2C]"
                  : "border-transparent text-stone-500"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-3 text-xs font-semibold text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {toast}
          </div>
        )}

        <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
          {/* ==================== OVERVIEW ==================== */}
          {activeTab === "overview" && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-stone-500">
                    Welcome back,
                  </p>
                  <h1 className="text-2xl font-extrabold tracking-tight text-stone-950">
                    {currentUser.full_name}
                  </h1>
                </div>
                {firstSub && firstPkg && (
                  <button
                    onClick={() =>
                      setPayingTarget({ sub: firstSub, pkg: firstPkg })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#083D2C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#063022] transition cursor-pointer"
                  >
                    <Plus className="h-4 w-4" /> Make a deposit
                  </button>
                )}
              </div>

              {/* JANUARY 1ST SAVINGS KICK-OFF NOTICE */}
              <div className="flex items-start gap-3 rounded-xl border border-[#B48A2C]/35 bg-amber-50/75 px-4 py-3 text-xs text-stone-800">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#083D2C]" />
                <div>
                  <p className="font-bold text-[#083D2C]">
                    Official Savings Kick-Off: January 1st, 2027
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-600">
                    Your account and savings slot are secured! Official savings contributions start on{" "}
                    <strong className="text-stone-900">January 1st, 2027</strong>. Tap{" "}
                    <strong>Phone Calendar</strong> or <strong>Google Calendar</strong> below to set your reminder for Day 1.
                  </p>
                </div>
              </div>

              {/* HERO WALLET CARD (Single focused fintech card, not 4 cluttered boxes) */}
              <div className="rounded-2xl bg-[#083D2C] p-6 text-white sm:p-8">
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-medium text-emerald-200/80">
                      Total Savings Balance
                    </p>
                    <p className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
                      {formatNairaFromKobo(totalSavedKobo)}
                    </p>
                    <p className="mt-2 text-xs text-emerald-100/80 tabular-nums">
                      Target: {formatNairaFromKobo(totalTargetKobo)} · Remaining:{" "}
                      {formatNairaFromKobo(remainingTargetKobo)} ({overallProgressPct}% saved)
                    </p>
                  </div>

                  {/* Official Goodluck's Kitty Bank Transfer Strip (auto-matched to user's active plan) */}
                  {(() => {
                    const primaryAcct = getBankAccountsForCategory(
                      firstPkg?.category
                    )[0];
                    return (
                      <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-sm">
                        <p className="text-[11px] font-medium text-emerald-200/80">
                          {primaryAcct.label} ({primaryAcct.bankName})
                        </p>
                        <div className="mt-1 flex items-center gap-2.5">
                          <span className="font-mono text-base font-bold tracking-wider text-white">
                            {primaryAcct.accountNumber}
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard?.writeText(
                                primaryAcct.accountNumber
                              );
                              setCopiedAcct(true);
                              setTimeout(() => setCopiedAcct(false), 1800);
                            }}
                            className="rounded-md bg-white/15 p-1.5 text-white hover:bg-white/25 cursor-pointer"
                            title="Copy account number"
                          >
                            {copiedAcct ? (
                              <Check className="h-3.5 w-3.5 text-[#E5C158]" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <p className="mt-0.5 text-[10px] text-emerald-100/80">
                          {primaryAcct.accountName}
                        </p>
                      </div>
                    );
                  })()}
                </div>

                {/* Subtle Overall Progress Bar */}
                <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#E5C158] transition-all"
                    style={{ width: `${overallProgressPct}%` }}
                  />
                </div>
              </div>

              {/* PAYOUT WALLET CALLOUT STRIP (when Admin has credited funds to withdraw) */}
              {payoutWalletKobo > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#B48A2C]/40 bg-amber-50/80 px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#083D2C] text-[#E5C158]">
                      <Landmark className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-stone-900">
                        Payout Ready to Withdraw:{" "}
                        <span className="text-[#083D2C] tabular-nums">
                          {formatNairaFromKobo(payoutWalletKobo)}
                        </span>
                      </p>
                      <p className="text-[11px] text-stone-600">
                        Admin has sent your payout to your Payout &amp; Withdrawal Dashboard.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab("withdrawals")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#083D2C] px-4 py-2 text-xs font-bold text-white hover:bg-[#063022] cursor-pointer"
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5 text-[#E5C158]" />
                    Withdraw Now
                  </button>
                </div>
              )}

              {/* TWO-COLUMN CONTENT: ACTIVE PLANS + RECENT ACTIVITY */}
              <div className="grid gap-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-stone-900">
                      Your Active Plans ({mySubscriptions.length})
                    </h2>
                    <button
                      onClick={() => setActiveTab("packages")}
                      className="text-xs font-semibold text-[#083D2C] hover:underline cursor-pointer"
                    >
                      + Add plan
                    </button>
                  </div>

                  {mySubscriptions.length === 0 ? (
                    <div className="rounded-xl border border-stone-200 bg-white p-8 text-center">
                      <Wallet className="mx-auto h-7 w-7 text-stone-300" />
                      <p className="mt-2 text-sm font-semibold text-stone-700">
                        No active foodstuff plan yet
                      </p>
                      <button
                        onClick={() => setActiveTab("packages")}
                        className="mt-3 rounded-lg bg-[#083D2C] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        Browse packages
                      </button>
                    </div>
                  ) : (
                    mySubscriptions.map((sub) => {
                      const pkg = KITTY_PACKAGES.find(
                        (p) => p.id === sub.package_id
                      );
                      if (!pkg) return null;
                      const pct = Math.min(
                        100,
                        Math.round(
                          (sub.total_paid_kobo / pkg.totalTargetKobo) * 100
                        )
                      );
                      return (
                        <div
                          key={sub.id}
                          className="rounded-xl border border-stone-200 bg-white p-5"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <span className="text-[11px] font-semibold text-stone-500">
                                {pkg.cycleLabel} · Started{" "}
                                {formatDateShort(sub.start_date)}
                              </span>
                              <h3 className="mt-0.5 text-base font-bold text-stone-950">
                                {pkg.name}
                              </h3>
                              <p className="text-xs text-stone-500 tabular-nums">
                                {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")} /{" "}
                                {pkg.unitLabel}
                              </p>
                            </div>
                            <button
                              onClick={() => setPayingTarget({ sub, pkg })}
                              className="rounded-lg bg-[#083D2C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#063022] cursor-pointer"
                            >
                              Pay
                            </button>
                          </div>

                          <div className="mt-4 flex items-baseline justify-between text-xs tabular-nums">
                            <span className="font-bold text-stone-900">
                              {formatNairaFromKobo(sub.total_paid_kobo)}
                            </span>
                            <span className="text-stone-500">
                              {sub.units_paid} / {pkg.durationUnits} {pkg.unitLabel}s ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                            <div
                              className="h-full rounded-full bg-[#083D2C]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <p className="mt-3 text-[12px] text-stone-500">
                            {pkg.items.join(" · ")}
                          </p>

                          {/* LIVE CASH THRIFT GROUP SLOT TICKET */}
                          {pkg.participantsRequired && (() => {
                            const joined = Math.max(
                              1,
                              packageParticipantCounts[pkg.id] || 1
                            );
                            const totalReq = pkg.participantsRequired;
                            const rem = Math.max(0, totalReq - joined);
                            const fillPct = Math.min(
                              100,
                              Math.round((joined / totalReq) * 100)
                            );
                            return (
                              <div className="mt-4 rounded-xl border border-[#083D2C]/20 bg-[#FAFAF8] p-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <span className="font-bold text-[#083D2C]">
                                    {rem === 0
                                      ? `Group Complete (${totalReq}/${totalReq})`
                                      : `${rem} ${rem === 1 ? "person" : "people"} remaining to complete (${joined}/${totalReq} joined)`}
                                  </span>
                                  <span className="rounded-md bg-[#083D2C] px-2 py-0.5 text-[10px] font-bold text-[#E5C158]">
                                    {formatSlotLabel(pkg, sub.slot_number)}
                                  </span>
                                </div>
                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                                  <div
                                    className="h-full rounded-full bg-[#B48A2C] transition-all"
                                    style={{ width: `${fillPct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* RIGHT COLUMN: PAYMENT CALENDAR + REFERRAL RICE + RECENT ACTIVITY */}
                <div className="space-y-6 lg:col-span-5">
                  {mySubscriptions.length > 0 && (
                    <PaymentCalendarCard
                      subscriptions={mySubscriptions}
                      payments={myPayments}
                      memberName={currentUser.full_name}
                      onPayClick={(sub, pkg) => setPayingTarget({ sub, pkg })}
                      onNotify={(msg) => showToast(msg)}
                    />
                  )}

                  {/* Referral Bonus Strip (Exclusively for Foodstuff Savers) */}
                  {mySubscriptions.some((s) =>
                    isFoodstuffPackage(
                      KITTY_PACKAGES.find((p) => p.id === s.package_id)?.category
                    )
                  ) && (() => {
                    const myRefCode = currentUser.referral_code || "GLK-SAVER";
                    const origin =
                      typeof window !== "undefined"
                        ? window.location.origin
                        : "https://goodlucks-kitty.vercel.app";
                    const refLink = `${origin}/register?ref=${encodeURIComponent(myRefCode)}`;
                    const waShareUrl = `https://wa.me/?text=${encodeURIComponent(
                      `Save small-small for 2027 Foodstuffs with Goodluck's Kitty! Use my referral link to sign up for a Foodstuff plan: ${refLink}`
                    )}`;
                    return (
                      <div className="rounded-xl border border-stone-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
                            <Gift className="h-4 w-4 text-[#B48A2C]" /> Foodstuff Referral Rice Bonus
                          </span>
                          <span className="text-xs font-bold text-[#083D2C]">
                            {referralsCount} / 10
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-stone-600">
                          {referralsCount >= 10
                            ? "Unlocked: Extra 10kg Bag of Rice"
                            : referralsCount >= 5
                            ? "Unlocked: Extra 5kg Bag of Rice (refer 5 more for 10kg)"
                            : `Refer ${5 - referralsCount} more consistent Foodstuff savers for an Extra 5kg Bag of Rice`}
                        </p>
                        <p className="mt-1 text-[11px] text-stone-400">
                          For Foodstuff plans only (not Cash Thrift). Counts once your friend joins a Foodstuff plan, stays consistent, and is approved by Admin.
                        </p>
                        <div className="mt-3 flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 text-xs">
                          <span className="font-mono font-bold text-stone-800">
                            {myRefCode}
                          </span>
                          <button
                            onClick={() => {
                              navigator.clipboard?.writeText(myRefCode);
                              showToast("Referral code copied");
                            }}
                            className="font-semibold text-[#083D2C] hover:underline cursor-pointer"
                          >
                            Copy code
                          </button>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(refLink);
                              showToast("Referral signup link copied!");
                            }}
                            className="rounded-lg border border-stone-300 bg-white py-1.5 text-[11px] font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                          >
                            Copy Invite Link
                          </button>
                          <a
                            href={waShareUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg bg-[#083D2C] py-1.5 text-center text-[11px] font-semibold text-white hover:bg-[#063022]"
                          >
                            Share on WhatsApp
                          </a>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Recent Activity */}
                  <div className="rounded-xl border border-stone-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-stone-900">
                        Recent Deposits
                      </h2>
                      <button
                        onClick={() => setActiveTab("payments")}
                        className="text-xs font-semibold text-[#083D2C] hover:underline cursor-pointer"
                      >
                        View all
                      </button>
                    </div>

                    <div className="mt-3 divide-y divide-stone-100">
                      {myPayments.slice(0, 4).map((p) => {
                        const pkg = KITTY_PACKAGES.find(
                          (x) => x.id === p.package_id
                        );
                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between py-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-stone-900">
                                {pkg?.name || "Savings"} ({p.units_covered}{" "}
                                {pkg?.unitLabel}s)
                              </p>
                              <p className="text-[11px] text-stone-400">
                                {formatDateShort(p.paid_at)} ·{" "}
                                {p.status === "success"
                                  ? "Confirmed"
                                  : p.status === "failed"
                                  ? "Cancelled"
                                  : "Pending"}
                              </p>
                              {p.status === "failed" && p.notes && (
                                <p className="mt-0.5 text-[11px] font-medium text-red-600">
                                  {p.notes}
                                </p>
                              )}
                            </div>
                            <span
                              className={`font-bold tabular-nums ${
                                p.status === "failed"
                                  ? "text-red-500 line-through"
                                  : "text-[#083D2C]"
                              }`}
                            >
                              +{formatNairaFromKobo(p.amount_kobo)}
                            </span>
                          </div>
                        );
                      })}
                      {myPayments.length === 0 && (
                        <p className="py-6 text-center text-xs text-stone-400">
                          No deposits yet.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== PAYOUT & WITHDRAWALS DASHBOARD ==================== */}
          {activeTab === "withdrawals" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-stone-950">
                  Payout &amp; Withdrawal Dashboard
                </h1>
                <p className="text-xs text-stone-500">
                  Separate payout wallet where Admin sends your matured savings or Cash Thrift pot so you can withdraw directly to your bank account.
                </p>
              </div>

              {/* SEPARATE PAYOUT WALLET CARD */}
              <div className="rounded-2xl bg-stone-950 p-6 text-white sm:p-8">
                <div className="grid gap-6 sm:grid-cols-3 sm:items-end">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E5C158]">
                      Available to Withdraw
                    </p>
                    <p className="mt-2 text-4xl font-extrabold tracking-tight tabular-nums">
                      {formatNairaFromKobo(payoutWalletKobo)}
                    </p>
                    <p className="mt-1 text-[11px] text-stone-400">
                      Credited by Goodluck&apos;s Kitty Admin
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 px-4 py-3">
                    <p className="text-[11px] text-stone-400">
                      Pending Bank Transfer
                    </p>
                    <p className="mt-1 text-lg font-bold text-amber-300 tabular-nums">
                      {formatNairaFromKobo(pendingWithdrawalKobo)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 px-4 py-3">
                    <p className="text-[11px] text-stone-400">
                      Total Withdrawn to Bank
                    </p>
                    <p className="mt-1 text-lg font-bold text-emerald-400 tabular-nums">
                      {formatNairaFromKobo(totalWithdrawnKobo)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* REQUEST WITHDRAWAL FORM */}
                <form
                  onSubmit={handleRequestWithdrawal}
                  className="rounded-xl border border-stone-200 bg-white p-6 space-y-4 lg:col-span-7"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-stone-950">
                        Request Withdrawal to Bank
                      </h2>
                      <p className="text-xs text-stone-500">
                        Enter how much you want to withdraw from your Payout Wallet.
                      </p>
                    </div>
                    {payoutWalletKobo > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setWithdrawAmountNaira(String(payoutWalletKobo / 100))
                        }
                        className="rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#083D2C] hover:bg-emerald-100 cursor-pointer"
                      >
                        Withdraw All
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Amount to Withdraw (₦)
                    </label>
                    <input
                      type="number"
                      min={100}
                      step="any"
                      required
                      value={withdrawAmountNaira}
                      onChange={(e) => setWithdrawAmountNaira(e.target.value)}
                      placeholder="e.g. 50000"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm font-bold tabular-nums focus:border-[#083D2C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={withdrawNotes}
                      onChange={(e) => setWithdrawNotes(e.target.value)}
                      placeholder="e.g. Cash Thrift Slot #3 payout"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs focus:border-[#083D2C] focus:outline-none"
                    />
                  </div>

                  {currentUser.nuban_account_number && currentUser.bank_name ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#083D2C]">
                        Destination Bank Account
                      </p>
                      <p className="mt-1 font-bold text-stone-900">
                        {currentUser.bank_name} ·{" "}
                        <span className="font-mono">
                          {currentUser.nuban_account_number}
                        </span>
                      </p>
                      <p className="text-[11px] text-stone-600">
                        {currentUser.account_name || currentUser.full_name}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
                      Save your 10-digit Nigerian bank account on the right before requesting a withdrawal.
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={
                      payoutWalletKobo <= 0 ||
                      !currentUser.nuban_account_number ||
                      !currentUser.bank_name
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-3 text-xs font-bold text-white hover:bg-[#063022] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    <ArrowDownToLine className="h-4 w-4 text-[#E5C158]" />
                    Submit Withdrawal Request
                  </button>
                </form>

                {/* SAVED WITHDRAWAL BANK ACCOUNT CARD */}
                <div className="rounded-xl border border-stone-200 bg-white p-6 lg:col-span-5">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-1.5 text-sm font-bold text-stone-950">
                      <Building2 className="h-4 w-4 text-[#083D2C]" />
                      My Withdrawal Bank Account
                    </h2>
                    {currentUser.nuban_account_number && !editingBank && (
                      <button
                        type="button"
                        onClick={() => {
                          setBankCodeInput(currentUser.bank_code || "058");
                          setBankNubanInput(currentUser.nuban_account_number || "");
                          setBankAcctNameInput(
                            currentUser.account_name || currentUser.full_name
                          );
                          setEditingBank(true);
                        }}
                        className="text-xs font-semibold text-[#083D2C] hover:underline cursor-pointer"
                      >
                        Change
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-stone-500">
                    Where Goodluck&apos;s Kitty Admin will transfer your payouts.
                  </p>

                  {currentUser.nuban_account_number && !editingBank ? (
                    <div className="mt-4 rounded-xl border border-stone-200 bg-[#FAFAF8] p-4 space-y-2">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-stone-400">
                          Bank Name
                        </span>
                        <p className="text-sm font-bold text-stone-950">
                          {currentUser.bank_name}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-stone-400">
                          10-Digit Account Number
                        </span>
                        <p className="font-mono text-lg font-extrabold tracking-wider text-[#083D2C]">
                          {currentUser.nuban_account_number}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-stone-400">
                          Account Name
                        </span>
                        <p className="text-xs font-bold text-stone-800">
                          {currentUser.account_name || currentUser.full_name}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSaveWithdrawalBank}
                      className="mt-4 space-y-3"
                    >
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Select Bank
                        </label>
                        <select
                          value={bankCodeInput}
                          onChange={(e) => setBankCodeInput(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#083D2C] focus:outline-none"
                        >
                          {NIGERIAN_BANKS.map((b) => (
                            <option key={b.code} value={b.code}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          10-Digit Account Number (NUBAN)
                        </label>
                        <input
                          type="text"
                          maxLength={10}
                          required
                          value={bankNubanInput}
                          onChange={(e) =>
                            setBankNubanInput(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="0123456789"
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs font-bold focus:border-[#083D2C] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-stone-700">
                          Account Name
                        </label>
                        <input
                          type="text"
                          required
                          value={bankAcctNameInput}
                          onChange={(e) => setBankAcctNameInput(e.target.value)}
                          placeholder="Full name on your bank account"
                          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs focus:border-[#083D2C] focus:outline-none"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="flex-1 rounded-lg bg-[#083D2C] py-2.5 text-xs font-bold text-white hover:bg-[#063022] cursor-pointer"
                        >
                          Save Bank Account
                        </button>
                        {editingBank && (
                          <button
                            type="button"
                            onClick={() => setEditingBank(false)}
                            className="rounded-lg border border-stone-300 px-3 py-2.5 text-xs font-semibold text-stone-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* PAYOUT CREDITS & WITHDRAWAL HISTORY */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
                  <div className="border-b border-stone-200 px-5 py-3.5">
                    <h2 className="text-sm font-bold text-stone-950">
                      Payouts Credited by Admin ({myPayoutCredits.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {myPayoutCredits.length === 0 ? (
                      <p className="p-6 text-center text-xs text-stone-400">
                        No payouts credited to your wallet yet.
                      </p>
                    ) : (
                      myPayoutCredits.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between px-5 py-3.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-stone-900">
                              {c.reason}
                            </p>
                            <p className="text-[11px] text-stone-400">
                              {formatDateTime(c.created_at)} · {c.reference}
                            </p>
                          </div>
                          <span className="font-bold text-[#083D2C] tabular-nums">
                            +{formatNairaFromKobo(c.amount_kobo)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
                  <div className="border-b border-stone-200 px-5 py-3.5">
                    <h2 className="text-sm font-bold text-stone-950">
                      My Withdrawal Requests ({myWithdrawals.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {myWithdrawals.length === 0 ? (
                      <p className="p-6 text-center text-xs text-stone-400">
                        No withdrawal requests yet.
                      </p>
                    ) : (
                      myWithdrawals.map((w) => (
                        <div
                          key={w.id}
                          className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-stone-900">
                              {w.bank_name} · {w.nuban_account_number}
                            </p>
                            <p className="text-[11px] text-stone-400">
                              {formatDateTime(w.created_at)} · {w.reference}
                            </p>
                          </div>
                          <div className="text-right space-y-1">
                            <p className="font-bold text-stone-950 tabular-nums">
                              {formatNairaFromKobo(w.amount_kobo)}
                            </p>
                            <div className="flex items-center justify-end gap-2">
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  w.status === "paid"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : w.status === "rejected"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {w.status === "paid"
                                  ? "Paid"
                                  : w.status === "rejected"
                                  ? "Refunded"
                                  : "Pending"}
                              </span>
                              {w.payout_proof_url && (
                                <button
                                  type="button"
                                  onClick={() => setViewingPayoutProof(w)}
                                  className="inline-flex items-center gap-1 rounded-md bg-[#083D2C]/10 px-2 py-0.5 text-[10px] font-bold text-[#083D2C] hover:bg-[#083D2C]/20 cursor-pointer"
                                >
                                  <Eye className="h-3 w-3" /> Proof
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== CARDS & AUTOSAVE ==================== */}
          {activeTab === "cards" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-xl font-extrabold text-stone-950">
                    Linked Debit Cards &amp; AutoSave
                  </h1>
                  <p className="text-xs text-stone-500">
                    Link your Nigerian debit card (Verve, Mastercard, or Visa) for 1-click deposits and automatic daily/weekly savings.
                  </p>
                </div>
                <button
                  onClick={() => setLinkCardOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#083D2C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#063022] cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Link new card
                </button>
              </div>

              {myCards.length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
                  <CreditCard className="mx-auto h-8 w-8 text-stone-300" />
                  <p className="mt-3 text-sm font-bold text-stone-800">
                    No debit card linked yet
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Link a Verve, Mastercard, or Visa card via Paystack to enable 1-click deposits and AutoSave.
                  </p>
                  <button
                    onClick={() => setLinkCardOpen(true)}
                    className="mt-4 rounded-lg bg-[#083D2C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#063022] cursor-pointer"
                  >
                    Link Debit Card
                  </button>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {myCards.map((card) => (
                    <div
                      key={card.id}
                      className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6"
                    >
                      {/* Clean Realistic Card Header */}
                      <div className="rounded-xl bg-stone-900 p-5 text-white">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-stone-300">
                            {card.bank_name}
                          </span>
                          <span className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E5C158]">
                            {card.brand}
                          </span>
                        </div>
                        <p className="mt-6 font-mono text-lg font-bold tracking-[0.2em]">
                          •••• •••• •••• {card.last4}
                        </p>
                        <div className="mt-5 flex items-end justify-between text-[11px] text-stone-400">
                          <div>
                            <span className="block text-[9px] uppercase">Cardholder</span>
                            <span className="font-semibold text-white">
                              {card.cardholder_name}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[9px] uppercase">Expires</span>
                            <span className="font-mono font-semibold text-white">
                              {card.exp_month}/{card.exp_year}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-1">
                        <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={card.autosave_enabled}
                            onChange={() => {
                              toggleCardAutosave(card.id);
                              showToast(
                                `AutoSave ${card.autosave_enabled ? "paused" : "enabled"} for •••• ${card.last4}`
                              );
                            }}
                            className="h-4 w-4 accent-[#083D2C]"
                          />
                          AutoSave {card.autosave_enabled ? "On" : "Off"}
                        </label>

                        <div className="flex items-center gap-3 text-xs">
                          {card.is_default ? (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#083D2C]">
                              Default card
                            </span>
                          ) : (
                            <button
                              onClick={() => {
                                setDefaultCard(card.id);
                                showToast(`Set •••• ${card.last4} as default card`);
                              }}
                              className="font-semibold text-stone-600 hover:text-[#083D2C] cursor-pointer"
                            >
                              Set default
                            </button>
                          )}
                          <button
                            onClick={() => {
                              removeCard(card.id);
                              showToast(`Removed card •••• ${card.last4}`);
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== ADD PACKAGE ==================== */}
          {activeTab === "packages" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-extrabold text-stone-950">
                  Foodstuff Savings Plans
                </h1>
                <p className="text-xs text-stone-500">
                  Enroll in any Daily (2027 Annual) or Weekly (52 Weeks) package.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {KITTY_PACKAGES.map((pkg) => {
                  const enrolled = mySubscriptions.some(
                    (s) => s.package_id === pkg.id && s.status === "active"
                  );
                  return (
                    <div
                      key={pkg.id}
                      className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5"
                    >
                      <div>
                        <span className="text-[11px] font-semibold text-stone-500">
                          {pkg.cycleLabel}
                        </span>
                        <h3 className="mt-1 text-base font-bold text-stone-950">
                          {pkg.name}
                        </h3>
                        <p className="mt-2 text-2xl font-extrabold text-stone-950 tabular-nums">
                          {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}
                          <span className="text-xs font-medium text-stone-500">
                            /{pkg.unitLabel}
                          </span>
                        </p>
                        <p className="text-xs text-stone-500 tabular-nums">
                          Total: {formatNairaFromKobo(pkg.totalTargetKobo)}
                        </p>
                        <ul className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-xs text-stone-600">
                          {pkg.items.map((item) => (
                            <li key={item} className="flex items-start gap-1.5">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#083D2C]" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        disabled={enrolled}
                        onClick={() => {
                          const res = enrollInPackage(pkg.id);
                          if (!res.ok) showToast(res.error || "Could not enroll.");
                          else {
                            showToast(`Enrolled in ${pkg.name}`);
                            setActiveTab("overview");
                          }
                        }}
                        className={`mt-5 w-full rounded-lg py-2.5 text-xs font-semibold transition ${
                          enrolled
                            ? "bg-stone-100 text-stone-400 cursor-not-allowed"
                            : "bg-[#083D2C] text-white hover:bg-[#063022] cursor-pointer"
                        }`}
                      >
                        {enrolled ? "Active plan" : `Start ${pkg.name}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== TRANSACTIONS ==================== */}
          {activeTab === "payments" && (
            <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
              <div className="border-b border-stone-200 px-5 py-4">
                <h1 className="text-base font-bold text-stone-950">
                  Transaction History
                </h1>
                <p className="text-xs text-stone-500">
                  All deposits and downloadable digital receipts.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Date</th>
                      <th className="px-5 py-3 font-semibold">Package</th>
                      <th className="px-5 py-3 font-semibold">Reference</th>
                      <th className="px-5 py-3 font-semibold">Amount</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {myPayments.map((p) => {
                      const pkg = KITTY_PACKAGES.find(
                        (x) => x.id === p.package_id
                      );
                      return (
                        <tr key={p.id} className="hover:bg-stone-50/60">
                          <td className="px-5 py-3.5 text-stone-500 whitespace-nowrap">
                            {formatDateTime(p.paid_at)}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-stone-900">
                            <p>
                              {pkg?.name} ({p.units_covered} {pkg?.unitLabel}s)
                            </p>
                            {p.status === "failed" && p.notes && (
                              <p className="mt-0.5 text-[11px] font-medium text-red-600">
                                {p.notes}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-stone-500">
                            {p.transaction_ref}
                          </td>
                          <td className="px-5 py-3.5 font-bold text-stone-950 tabular-nums">
                            {formatNairaFromKobo(p.amount_kobo)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                p.status === "success"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : p.status === "failed"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {p.status === "success"
                                ? "Confirmed"
                                : p.status === "failed"
                                ? "Cancelled"
                                : "Pending"}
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
                                    circleName: `Goodluck's Kitty — ${pkg?.name}`,
                                    roundNumber: p.units_covered,
                                    amountKobo: p.amount_kobo,
                                    penaltyKobo: 0,
                                    channel: p.payment_method,
                                    paidAt: p.paid_at,
                                    type: "contribution",
                                  })
                                }
                                className="inline-flex items-center gap-1 font-semibold text-[#083D2C] hover:underline cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5" /> Receipt
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== PROFILE & BANK DETAILS ==================== */}
          {activeTab === "kyc" && (
            <div className="max-w-xl rounded-xl border border-stone-200 bg-white p-6">
              <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                <div>
                  <h1 className="text-base font-bold text-stone-950">
                    Profile &amp; Bank Details
                  </h1>
                  <p className="text-xs text-stone-500">
                    Your contact info and 10-digit Nigerian bank account for payouts.
                  </p>
                </div>
                {currentUser.nuban_account_number && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase text-[#083D2C]">
                    Bank Saved
                  </span>
                )}
              </div>

              <form onSubmit={handleSubmitKyc} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={kycFullName || currentUser.full_name}
                      onChange={(e) => setKycFullName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={kycPhone || currentUser.phone}
                      onChange={(e) => setKycPhone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Bank Name
                    </label>
                    <select
                      value={kycBankCode}
                      onChange={(e) => setKycBankCode(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                    >
                      {NIGERIAN_BANKS.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      10-Digit NUBAN
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="text"
                        maxLength={10}
                        required
                        value={kycNuban}
                        onChange={(e) =>
                          setKycNuban(
                            e.target.value.replace(/\D/g, "").slice(0, 10)
                          )
                        }
                        placeholder="0123456789"
                        className="w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm"
                      />
                      <button
                        type="button"
                        onClick={handleResolveNuban}
                        disabled={resolvingNuban}
                        className="rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        {resolvingNuban ? "..." : "Verify"}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700">
                    Bank Account Name
                  </label>
                  <input
                    type="text"
                    required
                    value={kycAccountName || currentUser.account_name}
                    onChange={(e) => setKycAccountName(e.target.value)}
                    placeholder="Full name on your bank account"
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#083D2C] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#063022] cursor-pointer"
                >
                  Save changes <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {payingTarget && (
        <KittyPaymentModal
          isOpen={Boolean(payingTarget)}
          onClose={() => setPayingTarget(null)}
          subscription={payingTarget.sub}
          pkg={payingTarget.pkg}
          user={currentUser}
          linkedCards={myCards}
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
              receiptImageUrl: res.receiptImageUrl,
            });
            showToast(
              res.status === "success"
                ? `Added ${formatNairaFromKobo(res.amountKobo)} to your balance`
                : `Transfer submitted (${res.reference}) for Admin approval`
            );
          }}
          onShowReceipt={(r) => setActiveReceipt(r)}
        />
      )}

      <LinkCardModal
        isOpen={linkCardOpen}
        onClose={() => setLinkCardOpen(false)}
        defaultName={currentUser.full_name}
        onCardLinked={(card) => {
          linkCard(card);
          showToast(
            `${card.brand} •••• ${card.last4} linked securely via Paystack!`
          );
        }}
      />

      <ReceiptModal
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />

      {/* MEMBER PAYOUT PROOF VIEW & DOWNLOAD MODAL */}
      {viewingPayoutProof && viewingPayoutProof.payout_proof_url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#083D2C] px-5 py-3.5 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#E5C158]">
                  Goodluck&apos;s Kitty Payout Proof
                </p>
                <p className="text-sm font-bold">
                  {formatNairaFromKobo(viewingPayoutProof.amount_kobo)} ·{" "}
                  {viewingPayoutProof.bank_name}
                </p>
              </div>
              <button
                onClick={() => setViewingPayoutProof(null)}
                className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="bg-stone-100 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={viewingPayoutProof.payout_proof_url}
                alt="Payout transfer proof"
                className="mx-auto max-h-[58vh] rounded-xl object-contain shadow-sm"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-5 py-3.5 text-xs">
              <div className="text-stone-500">
                <p className="font-semibold text-stone-900">
                  {viewingPayoutProof.account_name} (
                  {viewingPayoutProof.nuban_account_number})
                </p>
                <p className="font-mono text-[11px]">
                  {viewingPayoutProof.reference}
                  {viewingPayoutProof.admin_note
                    ? ` · ${viewingPayoutProof.admin_note}`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewingPayoutProof(null)}
                  className="rounded-lg border border-stone-300 px-3.5 py-2 font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Close
                </button>
                <a
                  href={viewingPayoutProof.payout_proof_url}
                  download={`goodlucks-kitty-payout-${viewingPayoutProof.reference}.jpg`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#083D2C] px-4 py-2 font-bold text-white hover:bg-[#063022]"
                >
                  <Download className="h-3.5 w-3.5 text-[#E5C158]" />
                  Download Proof
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
