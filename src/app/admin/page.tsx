"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Home,
  ImagePlus,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useAjo } from "@/context/AjoContext";
import { formatDateTime, formatNairaFromKobo } from "@/lib/format";
import { formatSlotLabel, isFoodstuffPackage, KITTY_PACKAGES } from "@/lib/packages";
import { buildAdminWhatsAppReminderUrl } from "@/lib/reminders";
import { createClient } from "@/lib/supabase/client";
import type { WithdrawalRequest } from "@/types/database";

function compressProofImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

type AdminTab = "overview" | "payments" | "thrift" | "withdrawals" | "members" | "ledger" | "security";

export default function AdminPortalPage() {
  const {
    state,
    currentUser,
    isHydrated,
    packageParticipantCounts,
    refreshData,
    logout,
    switchDemoRole,
    confirmKittyPayment,
    rejectKittyPayment,
    adminLogOfflinePayment,
    reviewKyc,
    toggleUserSuspension,
    assignSubscriptionSlot,
    approveReferral,
    adminCreditPayoutWallet,
    adminProcessWithdrawal,
  } = useAjo();

  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [thriftFilter, setThriftFilter] = useState<
    "all" | "cash_daily" | "cash_weekly" | "cash_monthly"
  >("all");
  const [showEmptyThrift, setShowEmptyThrift] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState<{
    paymentId: string;
    memberName: string;
    amountKobo: number;
    packageName: string;
    reference: string;
    status: string;
    imageUrl: string;
  } | null>(null);
  const [cancellingPayment, setCancellingPayment] = useState<{
    paymentId: string;
    memberName: string;
    amountKobo: number;
    packageName: string;
    status: string;
  } | null>(null);
  const [cancelReviewText, setCancelReviewText] = useState("");
  const [resettingMember, setResettingMember] = useState<{
    id: string;
    fullName: string;
    email: string;
  } | null>(null);
  const [memberTempPassword, setMemberTempPassword] = useState("");
  const [resettingMemberBusy, setResettingMemberBusy] = useState(false);

  const [offlineUserId, setOfflineUserId] = useState("");
  const [offlineSubId, setOfflineSubId] = useState("");
  const [offlineUnits, setOfflineUnits] = useState("1");
  const [offlineNotes, setOfflineNotes] = useState("WhatsApp bank transfer");

  // Payout Wallet Credit & Withdrawal copy state
  const [payoutUserId, setPayoutUserId] = useState("");
  const [payoutAmountNaira, setPayoutAmountNaira] = useState("");
  const [payoutReason, setPayoutReason] = useState("Cash Thrift / Savings Payout");
  const [copiedWdrId, setCopiedWdrId] = useState("");
  const [markingPaidReq, setMarkingPaidReq] = useState<WithdrawalRequest | null>(null);
  const [payoutProofNote, setPayoutProofNote] = useState("");
  const [payoutProofPreview, setPayoutProofPreview] = useState<string | null>(null);
  const [payoutProofError, setPayoutProofError] = useState("");

  // Admin Change Password state
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [confirmAdminPassword, setConfirmAdminPassword] = useState("");
  const [showAdminPasswords, setShowAdminPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const metrics = useMemo(() => {
    const confirmed = state.kittyPayments.filter((p) => p.status === "success");
    const pending = state.kittyPayments.filter((p) => p.status === "pending");
    const pendingWithdrawals = (state.withdrawalRequests || []).filter(
      (w) => w.status === "pending"
    );
    const cashThriftPkgs = KITTY_PACKAGES.filter((p) => p.participantsRequired);
    const completedThriftGroups = cashThriftPkgs.filter((pkg) => {
      const count = state.subscriptions.filter(
        (s) => s.package_id === pkg.id && s.status === "active"
      ).length;
      return pkg.participantsRequired ? count >= pkg.participantsRequired : false;
    }).length;
    return {
      totalCollected: confirmed.reduce((s, p) => s + p.amount_kobo, 0),
      confirmedCount: confirmed.length,
      pendingTotal: pending.reduce((s, p) => s + p.amount_kobo, 0),
      pendingCount: pending.length,
      pendingWithdrawalCount: pendingWithdrawals.length,
      pendingWithdrawalTotal: pendingWithdrawals.reduce(
        (s, w) => s + w.amount_kobo,
        0
      ),
      completedThriftGroups,
      totalMembers: state.users.filter((u) => u.role === "member").length,
      activeSubs: state.subscriptions.filter((s) => s.status === "active").length,
    };
  }, [
    state.kittyPayments,
    state.subscriptions,
    state.users,
    state.withdrawalRequests,
  ]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return state.kittyPayments
      .filter((p) => {
        if (paymentStatusFilter !== "all" && p.status !== paymentStatusFilter)
          return false;
        if (!q) return true;
        const m = state.users.find((u) => u.id === p.user_id);
        const pkg = KITTY_PACKAGES.find((x) => x.id === p.package_id);
        return (
          (m?.full_name || "").toLowerCase().includes(q) ||
          (m?.phone || "").toLowerCase().includes(q) ||
          (pkg?.name || "").toLowerCase().includes(q) ||
          p.transaction_ref.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.paid_at.localeCompare(a.paid_at));
  }, [paymentSearch, paymentStatusFilter, state.kittyPayments, state.users]);

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAF8]">
        <Loader2 className="h-7 w-7 animate-spin text-[#083D2C]" />
      </div>
    );
  }

  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-950 p-6 text-center text-white">
        <div className="w-full max-w-sm rounded-2xl border border-stone-800 bg-stone-900 p-8 shadow-2xl">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#083D2C] text-sm font-black text-[#E5C158]">
            GK
          </div>
          <h1 className="mt-4 text-lg font-bold text-white">
            Goodluck&apos;s Kitty Admin Portal
          </h1>
          <p className="mt-1.5 text-xs text-stone-400">
            This is a separate portal restricted to authorized administrators.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              href="/admin/login"
              className="rounded-lg bg-[#E5C158] py-2.5 text-xs font-bold text-stone-950 hover:bg-[#d8b447]"
            >
              Sign in to Admin Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const memberUsers = state.users.filter((u) => u.role === "member");
  const activeOfflineUserId = offlineUserId;
  const selectedUserSubs = activeOfflineUserId
    ? state.subscriptions.filter((s) => s.user_id === activeOfflineUserId)
    : [];
  const activeOfflineSubId =
    selectedUserSubs.some((s) => s.id === offlineSubId)
      ? offlineSubId
      : selectedUserSubs[0]?.id || "";

  const handleRecordOffline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOfflineUserId) {
      showToast("Please select a member first.");
      return;
    }
    const sub =
      selectedUserSubs.find((s) => s.id === activeOfflineSubId) ||
      selectedUserSubs[0];
    if (!sub) {
      showToast("Selected member has no active savings plan yet.");
      return;
    }
    const member = memberUsers.find((u) => u.id === activeOfflineUserId);
    const pkg = KITTY_PACKAGES.find((p) => p.id === sub.package_id);
    if (!pkg) return;
    const units = Math.max(1, Number(offlineUnits) || 1);
    const amountKobo = units * pkg.rateKobo;
    const confirmed = window.confirm(
      `Confirm Offline Payment:\n\nCredit ${formatNairaFromKobo(amountKobo)} (${units} ${pkg.unitLabel}${units > 1 ? "s" : ""} of ${pkg.name}) to ${member?.full_name || "this member"}?\n\nOnly click OK if you have verified the real alert in your bank app or received cash.`
    );
    if (!confirmed) return;
    const res = adminLogOfflinePayment({
      userId: activeOfflineUserId,
      subscriptionId: sub.id,
      unitsCovered: units,
      amountKobo,
      notes: offlineNotes,
    });
    if (res.ok) {
      setOfflineUserId("");
      setOfflineSubId("");
      showToast(`Credited ${formatNairaFromKobo(amountKobo)} to member account`);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Date",
      "Member",
      "Phone",
      "Package",
      "Units",
      "Amount (NGN)",
      "Channel",
      "Status",
      "Reference",
    ];
    const rows = filteredPayments.map((p) => {
      const m = state.users.find((u) => u.id === p.user_id);
      const pkg = KITTY_PACKAGES.find((x) => x.id === p.package_id);
      return [
        p.paid_at,
        `"${(m?.full_name || "").replace(/"/g, '""')}"`,
        `"${m?.phone || ""}"`,
        `"${pkg?.name || ""}"`,
        p.units_covered,
        (p.amount_kobo / 100).toFixed(2),
        p.payment_method,
        p.status,
        p.transaction_ref,
      ];
    });
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `goodlucks-kitty-payments.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredPayments.length} payments to CSV`);
  };

  const handleCreditPayout = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = payoutUserId || memberUsers[0]?.id || "";
    const amountKobo = Math.round(Number(payoutAmountNaira) * 100);
    const res = adminCreditPayoutWallet({
      userId: targetId,
      amountKobo,
      reason: payoutReason,
    });
    if (!res.ok) {
      showToast(res.error || "Could not credit payout wallet.");
      return;
    }
    const member = memberUsers.find((u) => u.id === targetId);
    setPayoutAmountNaira("");
    showToast(
      `Sent ${formatNairaFromKobo(amountKobo)} to ${member?.full_name || "member"}'s Payout Dashboard!`
    );
  };

  const navItems: {
    id: AdminTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }[] = [
    { id: "overview", label: "Overview", icon: Home },
    {
      id: "payments",
      label: "All Payments",
      icon: Banknote,
      badge: metrics.pendingCount > 0 ? metrics.pendingCount : undefined,
    },
    {
      id: "thrift",
      label: "Cash Thrift Groups",
      icon: Layers,
      badge:
        metrics.completedThriftGroups > 0
          ? metrics.completedThriftGroups
          : undefined,
    },
    {
      id: "withdrawals",
      label: "Payouts & Withdrawals",
      icon: ArrowDownToLine,
      badge:
        metrics.pendingWithdrawalCount > 0
          ? metrics.pendingWithdrawalCount
          : undefined,
    },
    { id: "members", label: "Members", icon: Users },
    { id: "ledger", label: "Audit Log", icon: FileSpreadsheet },
    { id: "security", label: "Security & Password", icon: KeyRound },
  ];

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);
    if (newAdminPassword.length < 8) {
      setPasswordMessage({
        type: "error",
        text: "New password must be at least 8 characters long.",
      });
      return;
    }
    if (newAdminPassword !== confirmAdminPassword) {
      setPasswordMessage({
        type: "error",
        text: "Passwords do not match. Please re-type carefully.",
      });
      return;
    }
    setChangingPassword(true);
    try {
      const supabase = createClient();
      if (!supabase) {
        setPasswordMessage({
          type: "error",
          text: "Live authentication service is not configured.",
        });
        return;
      }
      const { error } = await supabase.auth.updateUser({
        password: newAdminPassword,
      });
      if (error) {
        setPasswordMessage({ type: "error", text: error.message });
      } else {
        setNewAdminPassword("");
        setConfirmAdminPassword("");
        setPasswordMessage({
          type: "success",
          text: "Admin password updated successfully! Only your new password will work from now on.",
        });
        showToast("Admin password changed successfully!");
      }
    } catch {
      setPasswordMessage({
        type: "error",
        text: "Could not update password. Please try again.",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FAFAF8] text-stone-900">
      {/* CLEAN ADMIN SIDEBAR (Paystack / Stripe style) */}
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
              <span className="block text-[11px] font-medium text-[#B48A2C]">
                Admin Console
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
                {item.badge !== undefined && (
                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="border-t border-stone-100 pt-4">
          <button
            onClick={async () => {
              await logout();
              router.push("/admin/login");
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Log out
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile Header */}
        <header className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 lg:hidden">
          <span className="text-sm font-bold text-stone-950">
            Goodluck&apos;s Kitty Admin
          </span>
          <button
            onClick={async () => {
              await logout();
              router.push("/admin/login");
            }}
            className="text-xs font-semibold text-stone-600"
          >
            Log out
          </button>
        </header>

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

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
          {activeTab === "overview" && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-stone-950">
                    Collections Overview
                  </h1>
                  <p className="text-xs text-stone-500">
                    Real-time summary of all money paid by Goodluck&apos;s Kitty savers.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await refreshData();
                      showToast("Synced latest payments & members from database");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Refresh
                  </button>
                  <button
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                </div>
              </div>

              {/* Clean Metric Strip */}
              <div className="grid divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="p-5">
                  <p className="text-xs font-medium text-stone-500">
                    Total Money Collected
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-[#083D2C] tabular-nums">
                    {formatNairaFromKobo(metrics.totalCollected)}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-400">
                    {metrics.confirmedCount} confirmed deposits
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-stone-500">
                    Pending Transfers
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-amber-700 tabular-nums">
                    {formatNairaFromKobo(metrics.pendingTotal)}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-400">
                    {metrics.pendingCount} awaiting approval
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-stone-500">
                    Registered Savers
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-stone-950 tabular-nums">
                    {metrics.totalMembers}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-400">
                    Active accounts
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium text-stone-500">
                    Active Plans
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-stone-950 tabular-nums">
                    {metrics.activeSubs}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-400">
                    Daily &amp; Weekly packages
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Record Cash / WhatsApp Transfer */}
                <form
                  onSubmit={handleRecordOffline}
                  className="rounded-xl border border-stone-200 bg-white p-6 space-y-4 lg:col-span-5"
                >
                  <div>
                    <h2 className="text-sm font-bold text-stone-950">
                      Record Cash / WhatsApp Payment
                    </h2>
                    <p className="text-xs text-stone-500">
                      Credit a member&apos;s balance immediately.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Member
                    </label>
                    <select
                      required
                      value={activeOfflineUserId}
                      onChange={(e) => {
                        setOfflineUserId(e.target.value);
                        const s = state.subscriptions.find(
                          (x) => x.user_id === e.target.value
                        );
                        setOfflineSubId(s?.id || "");
                      }}
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
                    >
                      <option value="">— Select a Member —</option>
                      {memberUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name} ({u.phone})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Package
                    </label>
                    <select
                      value={activeOfflineSubId}
                      onChange={(e) => setOfflineSubId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold"
                    >
                      {selectedUserSubs.map((s) => {
                        const pkg = KITTY_PACKAGES.find(
                          (p) => p.id === s.package_id
                        );
                        return (
                          <option key={s.id} value={s.id}>
                            {pkg?.name} ({formatNairaFromKobo(pkg?.rateKobo || 0)}/
                            {pkg?.unitLabel})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700">
                        Days / Weeks
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={offlineUnits}
                        onChange={(e) => setOfflineUnits(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700">
                        Note
                      </label>
                      <input
                        type="text"
                        value={offlineNotes}
                        onChange={(e) => setOfflineNotes(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#083D2C] py-2.5 text-xs font-semibold text-white hover:bg-[#063022] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Record &amp; Credit Member
                  </button>
                </form>

                {/* Pending Transfers Queue */}
                <div className="rounded-xl border border-stone-200 bg-white p-6 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-stone-950">
                      Pending Bank Transfers ({metrics.pendingCount})
                    </h2>
                    <button
                      onClick={() => setActiveTab("payments")}
                      className="text-xs font-semibold text-[#083D2C] hover:underline cursor-pointer"
                    >
                      All payments →
                    </button>
                  </div>

                  <div className="mt-4 divide-y divide-stone-100">
                    {state.kittyPayments
                      .filter((p) => p.status === "pending")
                      .map((p) => {
                        const m = state.users.find((u) => u.id === p.user_id);
                        const pkg = KITTY_PACKAGES.find(
                          (x) => x.id === p.package_id
                        );
                        return (
                          <div
                            key={p.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                          >
                            <div>
                              <p className="text-sm font-bold text-stone-950 tabular-nums">
                                {m?.full_name} ·{" "}
                                <span className="text-[#083D2C]">
                                  {formatNairaFromKobo(p.amount_kobo)}
                                </span>
                              </p>
                              <p className="text-xs text-stone-500">
                                {pkg?.name} ({p.units_covered} {pkg?.unitLabel}s) ·{" "}
                                {p.transaction_ref}
                              </p>
                              {p.notes && (
                                <p className="mt-0.5 text-[11px] text-stone-400">
                                  {p.notes}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {p.receipt_image_url && (
                                <button
                                  onClick={() =>
                                    setViewingReceipt({
                                      paymentId: p.id,
                                      memberName: m?.full_name || "Member",
                                      amountKobo: p.amount_kobo,
                                      packageName: pkg?.name || "Savings",
                                      reference: p.transaction_ref,
                                      status: p.status,
                                      imageUrl: p.receipt_image_url!,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[#083D2C]" /> View Receipt
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  confirmKittyPayment(p.id);
                                  showToast(`Confirmed payment for ${m?.full_name}`);
                                }}
                                className="rounded-lg bg-[#083D2C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#063022] cursor-pointer"
                              >
                                Confirm Paid
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    {metrics.pendingCount === 0 && (
                      <p className="py-8 text-center text-xs text-stone-400">
                        No pending transfers to confirm.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "payments" && (
            <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-5 py-4">
                <h1 className="text-base font-bold text-stone-950">
                  All User Payments
                </h1>
                <button
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#083D2C] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>
              <div className="flex flex-wrap gap-3 border-b border-stone-100 bg-stone-50 px-5 py-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
                  <input
                    type="text"
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    placeholder="Search member, phone, package, reference..."
                    className="w-full rounded-lg border border-stone-300 bg-white py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="all">All</option>
                  <option value="success">Confirmed</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Date</th>
                      <th className="px-5 py-3 font-semibold">Member</th>
                      <th className="px-5 py-3 font-semibold">Package</th>
                      <th className="px-5 py-3 font-semibold">Amount</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredPayments.map((p) => {
                      const m = state.users.find((u) => u.id === p.user_id);
                      const pkg = KITTY_PACKAGES.find(
                        (x) => x.id === p.package_id
                      );
                      return (
                        <tr key={p.id} className="hover:bg-stone-50/60">
                          <td className="px-5 py-3.5 text-stone-500 whitespace-nowrap">
                            {formatDateTime(p.paid_at)}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-stone-900">
                            {m?.full_name}
                            <span className="block text-[11px] font-normal text-stone-400">
                              {m?.phone}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-stone-700">
                            <p className="font-semibold text-stone-900">
                              {pkg?.name} ({p.units_covered} {pkg?.unitLabel}
                              {p.units_covered > 1 ? "s" : ""})
                            </p>
                            <p className="text-[11px] text-stone-400">
                              Ref: <span className="font-mono">{p.transaction_ref}</span>
                              {p.notes ? ` · ${p.notes}` : ""}
                            </p>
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
                          <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                            {p.receipt_image_url ? (
                              <button
                                onClick={() =>
                                  setViewingReceipt({
                                    paymentId: p.id,
                                    memberName: m?.full_name || "Member",
                                    amountKobo: p.amount_kobo,
                                    packageName: pkg?.name || "Savings",
                                    reference: p.transaction_ref,
                                    status: p.status,
                                    imageUrl: p.receipt_image_url!,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 font-bold text-[#083D2C] hover:bg-emerald-100 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" /> View Receipt
                              </button>
                            ) : (
                              <span className="text-[11px] text-stone-400">
                                No receipt
                              </span>
                            )}
                            {p.status === "pending" ? (
                              <>
                                <button
                                  onClick={() => {
                                    confirmKittyPayment(p.id);
                                    showToast(`Confirmed for ${m?.full_name}`);
                                  }}
                                  className="rounded-md bg-[#083D2C] px-2.5 py-1 font-bold text-white hover:bg-[#063022] cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  onClick={() => {
                                    setCancellingPayment({
                                      paymentId: p.id,
                                      memberName: m?.full_name || "Member",
                                      amountKobo: p.amount_kobo,
                                      packageName: pkg?.name || "Savings",
                                      status: p.status,
                                    });
                                    setCancelReviewText("");
                                  }}
                                  className="rounded-md bg-red-50 px-2.5 py-1 font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : p.status === "success" ? (
                              <button
                                onClick={() => {
                                  setCancellingPayment({
                                    paymentId: p.id,
                                    memberName: m?.full_name || "Member",
                                    amountKobo: p.amount_kobo,
                                    packageName: pkg?.name || "Savings",
                                    status: p.status,
                                  });
                                  setCancelReviewText("");
                                }}
                                className="rounded-md bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                              >
                                Cancel &amp; Reverse
                              </button>
                            ) : (
                              <span className="text-stone-400">Cancelled</span>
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

          {activeTab === "thrift" && (() => {
            const allCashPkgs = KITTY_PACKAGES.filter((p) => p.participantsRequired);
            const filteredCashPkgs = allCashPkgs.filter((pkg) => {
              if (thriftFilter !== "all" && pkg.category !== thriftFilter) {
                return false;
              }
              if (!showEmptyThrift) {
                const count = state.subscriptions.filter(
                  (s) => s.package_id === pkg.id && s.status === "active"
                ).length;
                return count > 0;
              }
              return true;
            });

            const totalThriftMembers = allCashPkgs.reduce((sum, pkg) => {
              return (
                sum +
                state.subscriptions.filter(
                  (s) => s.package_id === pkg.id && s.status === "active"
                ).length
              );
            }, 0);

            const fillingGroups = allCashPkgs.filter((pkg) => {
              const count = state.subscriptions.filter(
                (s) => s.package_id === pkg.id && s.status === "active"
              ).length;
              return count > 0 && count < (pkg.participantsRequired || 0);
            }).length;

            return (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-stone-950">
                      Cash Thrift Groups &amp; Slot Tracker
                    </h1>
                    <p className="text-xs text-stone-500">
                      See at a glance which Daily (10), Weekly (20), and Monthly (12) Cash Thrift groups are full and assign payout slots.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showEmptyThrift}
                      onChange={(e) => setShowEmptyThrift(e.target.checked)}
                      className="rounded border-stone-300 text-[#083D2C]"
                    />
                    Show empty groups
                  </label>
                </div>

                {/* Summary Strip */}
                <div className="grid divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="p-5">
                    <p className="text-xs font-medium text-stone-500">
                      Complete &amp; Full Groups
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-[#083D2C] tabular-nums">
                      {metrics.completedThriftGroups}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-400">
                      100% slots filled — ready to run
                    </p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-medium text-stone-500">
                      Groups Still Filling
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-amber-700 tabular-nums">
                      {fillingGroups}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-400">
                      Waiting for remaining participants
                    </p>
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-medium text-stone-500">
                      Active Cash Thrift Savers
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-stone-950 tabular-nums">
                      {totalThriftMembers}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-400">
                      Across Daily, Weekly &amp; Monthly plans
                    </p>
                  </div>
                </div>

                {/* Category Filter Tabs */}
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "all", label: "All Cash Thrift" },
                      { id: "cash_daily", label: "Daily (10 People)" },
                      { id: "cash_weekly", label: "Weekly (20 People)" },
                      { id: "cash_monthly", label: "Monthly (12 People)" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setThriftFilter(tab.id)}
                      className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                        thriftFilter === tab.id
                          ? "bg-[#083D2C] text-white"
                          : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Group Cards */}
                {filteredCashPkgs.length === 0 ? (
                  <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
                    <p className="text-sm font-bold text-stone-800">
                      No active members in this Cash Thrift category yet.
                    </p>
                    <p className="mt-1 text-xs text-stone-500">
                      Tick &ldquo;Show empty groups&rdquo; above to view all Cash Thrift tiers.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {filteredCashPkgs.map((pkg) => {
                      const required = pkg.participantsRequired || 10;
                      const groupSubs = state.subscriptions
                        .filter(
                          (s) => s.package_id === pkg.id && s.status === "active"
                        )
                        .sort((a, b) => (a.slot_number || 999) - (b.slot_number || 999));
                      const joined = groupSubs.length;
                      const remaining = Math.max(0, required - joined);
                      const isComplete = joined >= required;
                      const pct = Math.min(100, Math.round((joined / required) * 100));

                      return (
                        <div
                          key={pkg.id}
                          className={`overflow-hidden rounded-2xl border bg-white ${
                            isComplete
                              ? "border-[#083D2C] ring-1 ring-[#083D2C]/20"
                              : "border-stone-200"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
                            <div>
                              <span className="text-[11px] font-semibold text-stone-500">
                                {pkg.cycleLabel}
                              </span>
                              <h2 className="text-base font-extrabold text-stone-950">
                                {pkg.name}
                              </h2>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                                isComplete
                                  ? "bg-[#083D2C] text-[#E5C158]"
                                  : joined > 0
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-stone-100 text-stone-500"
                              }`}
                            >
                              {isComplete
                                ? `COMPLETE (${joined}/${required}) ✓`
                                : `${joined}/${required} Joined · ${remaining} ${
                                    remaining === 1 ? "person" : "people"
                                  } left`}
                            </span>
                          </div>

                          {/* Progress bar */}
                          <div className="px-5 pt-3">
                            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  isComplete ? "bg-[#083D2C]" : "bg-[#B48A2C]"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          {/* Enrolled Members & Slot Assignment */}
                          {groupSubs.length === 0 ? (
                            <p className="px-5 py-5 text-xs text-stone-400">
                              0 of {required} slots taken yet.
                            </p>
                          ) : (
                            <div className="mt-3 overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-stone-50 text-stone-500">
                                  <tr>
                                    <th className="px-5 py-2.5 font-semibold">
                                      Payout Slot
                                    </th>
                                    <th className="px-5 py-2.5 font-semibold">
                                      Member
                                    </th>
                                    <th className="px-5 py-2.5 font-semibold">
                                      Total Paid
                                    </th>
                                    <th className="px-5 py-2.5 text-right font-semibold">
                                      Quick Action
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-100">
                                  {groupSubs.map((s) => {
                                    const m = state.users.find(
                                      (u) => u.id === s.user_id
                                    );
                                    return (
                                      <tr key={s.id} className="hover:bg-stone-50/60">
                                        <td className="px-5 py-3">
                                          <select
                                            value={s.slot_number || ""}
                                            onChange={(e) => {
                                              const n = Number(e.target.value);
                                              if (n >= 1) {
                                                assignSubscriptionSlot(s.id, n);
                                                showToast(
                                                  `Assigned ${formatSlotLabel(pkg, n)} to ${m?.full_name || "member"}`
                                                );
                                              }
                                            }}
                                            className={`rounded-md border px-2 py-1 text-[11px] font-bold ${
                                              s.slot_number
                                                ? "border-[#083D2C]/30 bg-emerald-50 text-[#083D2C]"
                                                : "border-amber-300 bg-amber-50 text-amber-900"
                                            }`}
                                          >
                                            <option value="">Assign Slot...</option>
                                            {Array.from(
                                              { length: required },
                                              (_, i) => i + 1
                                            ).map((n) => (
                                              <option key={n} value={n}>
                                                {formatSlotLabel(pkg, n)}
                                              </option>
                                            ))}
                                          </select>
                                        </td>
                                        <td className="px-5 py-3">
                                          <p className="font-semibold text-stone-900">
                                            {m?.full_name || "Member"}
                                          </p>
                                          <p className="text-[11px] text-stone-500">
                                            {m?.phone} · {m?.email}
                                          </p>
                                        </td>
                                        <td className="px-5 py-3 font-bold text-[#083D2C] tabular-nums">
                                          {formatNairaFromKobo(s.total_paid_kobo)}
                                          <span className="block text-[10px] font-normal text-stone-400">
                                            {s.units_paid} / {pkg.durationUnits}{" "}
                                            {pkg.unitLabel}s
                                          </span>
                                        </td>
                                        <td className="px-5 py-3 text-right whitespace-nowrap">
                                          {m?.phone && (
                                            <a
                                              href={buildAdminWhatsAppReminderUrl(
                                                m,
                                                pkg
                                              )}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 font-semibold text-[#083D2C] hover:bg-emerald-100"
                                            >
                                              <MessageCircle className="h-3.5 w-3.5" />{" "}
                                              Remind
                                            </a>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {activeTab === "withdrawals" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-stone-950">
                  Payouts &amp; Member Withdrawals
                </h1>
                <p className="text-xs text-stone-500">
                  Send payouts into a member&apos;s Payout Dashboard, then process their bank withdrawal requests here.
                </p>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* SEND MONEY TO USER'S PAYOUT DASHBOARD */}
                <form
                  onSubmit={handleCreditPayout}
                  className="rounded-xl border border-stone-200 bg-white p-6 space-y-4 lg:col-span-5"
                >
                  <div>
                    <h2 className="text-sm font-bold text-stone-950">
                      Send Payout to User&apos;s Withdrawal Dashboard
                    </h2>
                    <p className="text-xs text-stone-500">
                      The member will immediately see this money in their separate Payout Wallet and can press Withdraw.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Select Member
                    </label>
                    <select
                      value={payoutUserId || memberUsers[0]?.id || ""}
                      onChange={(e) => setPayoutUserId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
                    >
                      {memberUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.full_name} ({u.phone}) — Wallet:{" "}
                          {formatNairaFromKobo(u.payout_wallet_kobo || 0)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Payout Amount (₦)
                    </label>
                    <input
                      type="number"
                      min={100}
                      step="any"
                      required
                      value={payoutAmountNaira}
                      onChange={(e) => setPayoutAmountNaira(e.target.value)}
                      placeholder="e.g. 50000"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-bold tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Payout Reason / Description
                    </label>
                    <input
                      type="text"
                      required
                      value={payoutReason}
                      onChange={(e) => setPayoutReason(e.target.value)}
                      placeholder="e.g. Weekly Cash Thrift Slot #4 Payout"
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#083D2C] py-2.5 text-xs font-bold text-white hover:bg-[#063022] cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5 text-[#E5C158]" />
                    Send to Member&apos;s Payout Dashboard
                  </button>
                </form>

                {/* RECENT PAYOUT CREDITS SENT */}
                <div className="rounded-xl border border-stone-200 bg-white overflow-hidden lg:col-span-7">
                  <div className="border-b border-stone-200 px-5 py-3.5">
                    <h2 className="text-sm font-bold text-stone-950">
                      Recent Payouts Sent to Member Wallets (
                      {(state.payoutCredits || []).length})
                    </h2>
                  </div>
                  <div className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
                    {(state.payoutCredits || []).length === 0 ? (
                      <p className="p-6 text-center text-xs text-stone-400">
                        No payouts sent yet.
                      </p>
                    ) : (
                      (state.payoutCredits || []).map((c) => {
                        const m = state.users.find((u) => u.id === c.user_id);
                        return (
                          <div
                            key={c.id}
                            className="flex items-center justify-between px-5 py-3.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-stone-900">
                                {m?.full_name || "Member"} — {c.reason}
                              </p>
                              <p className="text-[11px] text-stone-400">
                                {formatDateTime(c.created_at)} · {c.reference}
                              </p>
                            </div>
                            <span className="font-bold text-[#083D2C] tabular-nums">
                              {formatNairaFromKobo(c.amount_kobo)}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* MEMBER WITHDRAWAL REQUESTS TABLE */}
              <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
                  <h2 className="text-base font-bold text-stone-950">
                    Member Withdrawal Requests (
                    {(state.withdrawalRequests || []).length})
                  </h2>
                  <span className="text-xs font-semibold text-amber-700">
                    {metrics.pendingWithdrawalCount} pending ·{" "}
                    {formatNairaFromKobo(metrics.pendingWithdrawalTotal)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-50 text-stone-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Date</th>
                        <th className="px-5 py-3 font-semibold">Member</th>
                        <th className="px-5 py-3 font-semibold">
                          Member Bank Account (Where to Pay)
                        </th>
                        <th className="px-5 py-3 font-semibold">Amount</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 text-right font-semibold">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {(state.withdrawalRequests || []).length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-5 py-8 text-center text-stone-400"
                          >
                            No withdrawal requests submitted yet.
                          </td>
                        </tr>
                      ) : (
                        (state.withdrawalRequests || []).map((w) => {
                          const m = state.users.find((u) => u.id === w.user_id);
                          return (
                            <tr key={w.id} className="hover:bg-stone-50/60">
                              <td className="px-5 py-3.5 text-stone-400 whitespace-nowrap">
                                {formatDateTime(w.created_at)}
                              </td>
                              <td className="px-5 py-3.5 font-semibold text-stone-900">
                                {m?.full_name || w.account_name}
                                <span className="block text-[11px] font-normal text-stone-400">
                                  {m?.phone}
                                </span>
                              </td>
                              <td className="px-5 py-3.5">
                                <p className="font-bold text-stone-900">
                                  {w.bank_name}
                                </p>
                                <div className="mt-0.5 flex items-center gap-2">
                                  <span className="font-mono font-bold text-[#083D2C]">
                                    {w.nuban_account_number}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard?.writeText(
                                        w.nuban_account_number
                                      );
                                      setCopiedWdrId(w.id);
                                      setTimeout(() => setCopiedWdrId(""), 1800);
                                    }}
                                    className="inline-flex items-center gap-0.5 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700 hover:bg-stone-200 cursor-pointer"
                                  >
                                    {copiedWdrId === w.id ? (
                                      <>
                                        <Check className="h-3 w-3 text-emerald-600" />{" "}
                                        Copied
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3" /> Copy
                                      </>
                                    )}
                                  </button>
                                </div>
                                <p className="text-[11px] text-stone-500">
                                  {w.account_name}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 font-extrabold text-stone-950 tabular-nums">
                                {formatNairaFromKobo(w.amount_kobo)}
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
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
                                    ? "Rejected & Refunded"
                                    : "Pending Transfer"}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right space-x-3 whitespace-nowrap">
                                {w.status === "pending" ? (
                                  <>
                                    <button
                                      onClick={() => {
                                        setMarkingPaidReq(w);
                                        setPayoutProofNote("");
                                        setPayoutProofPreview(null);
                                        setPayoutProofError("");
                                      }}
                                      className="font-bold text-[#083D2C] hover:underline cursor-pointer"
                                    >
                                      Mark Paid
                                    </button>
                                    <button
                                      onClick={() => {
                                        adminProcessWithdrawal(
                                          w.id,
                                          "rejected",
                                          "Refunded to payout wallet"
                                        );
                                        showToast(
                                          "Withdrawal rejected and refunded to member wallet"
                                        );
                                      }}
                                      className="font-semibold text-red-600 hover:underline cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  </>
                                ) : w.payout_proof_url ? (
                                  <button
                                    onClick={() =>
                                      setViewingReceipt({
                                        paymentId: w.id,
                                        memberName: m?.full_name || w.account_name,
                                        amountKobo: w.amount_kobo,
                                        packageName: `Payout to ${w.bank_name} (${w.nuban_account_number})`,
                                        reference: w.reference,
                                        status: "success",
                                        imageUrl: w.payout_proof_url!,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 font-semibold text-[#083D2C] hover:underline cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" /> View Proof
                                  </button>
                                ) : (
                                  <span className="text-stone-400">Done</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "members" && (
            <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
              <div className="border-b border-stone-200 px-5 py-4">
                <h1 className="text-base font-bold text-stone-950">
                  Registered Members ({memberUsers.length})
                </h1>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Member</th>
                      <th className="px-5 py-3 font-semibold">Plans &amp; Cash Thrift Slot</th>
                      <th className="px-5 py-3 font-semibold">Total Saved</th>
                      <th className="px-5 py-3 font-semibold">Referrals</th>
                      <th className="px-5 py-3 font-semibold">KYC</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {memberUsers.map((u) => {
                      const subs = state.subscriptions.filter(
                        (s) => s.user_id === u.id
                      );
                      const hasFoodstuffPlan = subs.some((s) =>
                        isFoodstuffPackage(
                          KITTY_PACKAGES.find((p) => p.id === s.package_id)?.category
                        )
                      );
                      const userPayments = state.kittyPayments.filter(
                        (p) => p.user_id === u.id
                      );
                      const paid = subs.reduce((s, x) => s + x.total_paid_kobo, 0);
                      const targetTotal = subs.reduce((s, x) => {
                        const pk = KITTY_PACKAGES.find((p) => p.id === x.package_id);
                        return s + (pk ? pk.totalTargetKobo : 0);
                      }, 0);
                      const pendingPaid = userPayments
                        .filter((p) => p.status === "pending")
                        .reduce((s, x) => s + x.amount_kobo, 0);
                      const confirmedCount = userPayments.filter(
                        (p) => p.status === "success"
                      ).length;
                      const kyc = state.kycVerifications.find(
                        (k) => k.user_id === u.id
                      );
                      return (
                        <tr key={u.id} className="hover:bg-stone-50/60">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-stone-900">
                              {u.full_name}
                            </p>
                            <p className="text-[11px] font-medium text-stone-600">
                              {u.phone || "No phone"}
                            </p>
                            <p className="text-[11px] text-stone-400">
                              {u.email}
                              {u.location ? ` · ${u.location}` : ""}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 space-y-1.5">
                            {subs.length === 0 ? (
                              <span className="text-stone-400">None yet</span>
                            ) : (
                              subs.map((s) => {
                                const pkg = KITTY_PACKAGES.find(
                                  (p) => p.id === s.package_id
                                );
                                if (!pkg) return null;
                                const joined = packageParticipantCounts[pkg.id] || 1;
                                const rem = pkg.participantsRequired
                                  ? Math.max(0, pkg.participantsRequired - joined)
                                  : null;
                                return (
                                  <div key={s.id} className="text-[11px]">
                                    <span className="font-semibold text-stone-800">
                                      {pkg.name}
                                    </span>
                                    {pkg.participantsRequired && (
                                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">
                                          {joined}/{pkg.participantsRequired} ({rem} left)
                                        </span>
                                        <select
                                          value={s.slot_number || ""}
                                          onChange={(e) => {
                                            const n = Number(e.target.value);
                                            if (n >= 1) {
                                              assignSubscriptionSlot(s.id, n);
                                              showToast(
                                                `Assigned ${formatSlotLabel(pkg, n)} to ${u.full_name}`
                                              );
                                            }
                                          }}
                                          className="rounded border border-stone-300 bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#083D2C]"
                                        >
                                          <option value="">Assign Slot...</option>
                                          {Array.from(
                                            { length: pkg.participantsRequired },
                                            (_, i) => i + 1
                                          ).map((n) => (
                                            <option key={n} value={n}>
                                              {formatSlotLabel(pkg, n)}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </td>
                          <td className="px-5 py-3.5 tabular-nums">
                            <p className="font-extrabold text-[#083D2C]">
                              {formatNairaFromKobo(paid)}
                            </p>
                            {targetTotal > 0 && (
                              <p className="text-[10px] text-stone-400">
                                of {formatNairaFromKobo(targetTotal)} ({confirmedCount}{" "}
                                {confirmedCount === 1 ? "payment" : "payments"})
                              </p>
                            )}
                            {pendingPaid > 0 && (
                              <p className="mt-0.5 text-[10px] font-semibold text-amber-700">
                                +{formatNairaFromKobo(pendingPaid)} pending
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentSearch(u.full_name);
                                setPaymentStatusFilter("all");
                                setActiveTab("payments");
                              }}
                              className="mt-1 text-[10px] font-bold text-[#083D2C] hover:underline cursor-pointer"
                            >
                              View history →
                            </button>
                          </td>
                          <td className="px-5 py-3.5 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-stone-800">
                                {u.referrals_count || 0}
                              </span>
                              {hasFoodstuffPlan && (u.referrals_count || 0) >= 10 ? (
                                <span className="rounded bg-[#E5C158]/30 px-1.5 py-0.5 text-[10px] font-bold text-stone-900">
                                  10kg Rice
                                </span>
                              ) : hasFoodstuffPlan && (u.referrals_count || 0) >= 5 ? (
                                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-[#083D2C]">
                                  5kg Rice
                                </span>
                              ) : null}
                            </div>
                            {u.referred_by_code && (() => {
                              const referrer = state.users.find(
                                (r) =>
                                  (r.referral_code || "").toUpperCase() ===
                                  u.referred_by_code?.toUpperCase()
                              );
                              return (
                                <div className="mt-1 space-y-1 text-[10px]">
                                  <span className="block text-stone-500">
                                    By:{" "}
                                    <strong className="font-mono text-stone-700">
                                      {u.referred_by_code}
                                    </strong>
                                    {referrer ? ` (${referrer.full_name.split(" ")[0]})` : ""}
                                  </span>
                                  {u.referral_status === "approved" ? (
                                    <span className="inline-block rounded bg-emerald-50 px-1.5 py-0.5 font-bold text-emerald-700">
                                      Referral Counted ✓
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = approveReferral(u.id);
                                        showToast(
                                          res.ok
                                            ? `Referral approved! Credited +1 to ${referrer?.full_name || u.referred_by_code}`
                                            : res.error || "Could not approve referral"
                                        );
                                      }}
                                      className="rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
                                      title="Approve once this member stays consistent on their plan"
                                    >
                                      Approve Referral
                                    </button>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="px-5 py-3.5 uppercase text-[11px] font-semibold text-stone-600">
                            {u.kyc_status}
                          </td>
                          <td className="px-5 py-3.5 text-right space-x-3 whitespace-nowrap">
                            {u.phone && (
                              <a
                                href={buildAdminWhatsAppReminderUrl(
                                  u,
                                  subs[0]
                                    ? KITTY_PACKAGES.find(
                                        (p) => p.id === subs[0].package_id
                                      )
                                    : null
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 font-semibold text-[#083D2C] hover:bg-emerald-100"
                                title="Send WhatsApp payment reminder"
                              >
                                <MessageCircle className="h-3.5 w-3.5" /> Remind
                              </a>
                            )}
                            {kyc && u.kyc_status !== "verified" && (
                              <button
                                onClick={() => {
                                  reviewKyc(kyc.id, "verified");
                                  showToast(`KYC verified for ${u.full_name}`);
                                }}
                                className="font-semibold text-[#083D2C] hover:underline cursor-pointer"
                              >
                                Verify KYC
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setResettingMember({
                                  id: u.id,
                                  fullName: u.full_name,
                                  email: u.email,
                                });
                                setMemberTempPassword("");
                              }}
                              className="font-semibold text-stone-700 hover:text-[#083D2C] hover:underline cursor-pointer"
                            >
                              Reset Password
                            </button>
                            <button
                              onClick={() => {
                                toggleUserSuspension(u.id);
                                showToast(`Updated status for ${u.full_name}`);
                              }}
                              className="font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              {u.status === "active" ? "Suspend" : "Restore"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="max-w-lg space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-stone-950">
                  Admin Security &amp; Password
                </h1>
                <p className="text-xs text-stone-500">
                  Change your Admin login password so only you have access to approve payments and manage payouts.
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50/70 p-3.5 text-xs text-[#083D2C]">
                  <ShieldCheck className="h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-bold">Signed in as: {currentUser.email}</p>
                    <p className="text-[11px] text-stone-600">
                      Your new password takes effect immediately across all devices.
                    </p>
                  </div>
                </div>

                {passwordMessage && (
                  <div
                    className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold ${
                      passwordMessage.type === "success"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {passwordMessage.text}
                  </div>
                )}

                <form onSubmit={handleChangeAdminPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      New Admin Password
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showAdminPasswords ? "text" : "password"}
                        required
                        minLength={8}
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        placeholder="At least 8 characters (letters, numbers & symbol)"
                        className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 pr-10 text-sm focus:border-[#083D2C] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPasswords((v) => !v)}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-400 hover:text-stone-700 cursor-pointer"
                        aria-label={showAdminPasswords ? "Hide password" : "Show password"}
                      >
                        {showAdminPasswords ? (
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
                    <div className="relative mt-1">
                      <input
                        type={showAdminPasswords ? "text" : "password"}
                        required
                        minLength={8}
                        value={confirmAdminPassword}
                        onChange={(e) => setConfirmAdminPassword(e.target.value)}
                        placeholder="Re-enter your new password"
                        className="w-full rounded-lg border border-stone-300 px-3.5 py-2.5 pr-10 text-sm focus:border-[#083D2C] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPasswords((v) => !v)}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-400 hover:text-stone-700 cursor-pointer"
                        aria-label={showAdminPasswords ? "Hide password" : "Show password"}
                      >
                        {showAdminPasswords ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-2.5 text-xs font-bold text-white hover:bg-[#063022] disabled:opacity-50 cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4 text-[#E5C158]" />
                    {changingPassword ? "Updating Password..." : "Update Admin Password"}
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === "ledger" && (
            <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
                <h1 className="text-base font-bold text-stone-950">Audit Log</h1>
                <button
                  onClick={handleExportCsv}
                  className="text-xs font-semibold text-[#083D2C] hover:underline cursor-pointer"
                >
                  Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Time</th>
                      <th className="px-5 py-3 font-semibold">Actor</th>
                      <th className="px-5 py-3 font-semibold">Event</th>
                      <th className="px-5 py-3 font-semibold">Reference</th>
                      <th className="px-5 py-3 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {state.auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-5 py-3 text-stone-400 whitespace-nowrap">
                          {formatDateTime(l.created_at)}
                        </td>
                        <td className="px-5 py-3 font-semibold text-stone-900">
                          {l.actor_name}
                        </td>
                        <td className="px-5 py-3 font-mono text-stone-600">
                          {l.action}
                        </td>
                        <td className="px-5 py-3 font-mono text-stone-500">
                          {l.reference}
                        </td>
                        <td className="px-5 py-3 text-right font-bold tabular-nums">
                          {l.amount_kobo > 0
                            ? formatNairaFromKobo(l.amount_kobo)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ADMIN RESET MEMBER PASSWORD MODAL */}
      {resettingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#083D2C] px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#E5C158]">
                  Reset Member Password
                </p>
                <p className="text-sm font-bold">{resettingMember.fullName}</p>
              </div>
              <button
                onClick={() => setResettingMember(null)}
                className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (memberTempPassword.length < 6) {
                  showToast("Password must be at least 6 characters.");
                  return;
                }
                setResettingMemberBusy(true);
                try {
                  const res = await fetch("/api/admin/reset-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      userId: resettingMember.id,
                      newPassword: memberTempPassword,
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    showToast(data.error || "Could not reset password.");
                  } else {
                    showToast(
                      `Password reset for ${resettingMember.fullName}! Send them their new password.`
                    );
                    setResettingMember(null);
                  }
                } catch {
                  showToast("Network error resetting password.");
                } finally {
                  setResettingMemberBusy(false);
                }
              }}
              className="p-5 space-y-4"
            >
              <p className="text-xs text-stone-600">
                Set a new temporary password for{" "}
                <strong>{resettingMember.email}</strong> so they can sign in immediately.
              </p>
              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  New Password (min 6 characters)
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={memberTempPassword}
                  onChange={(e) => setMemberTempPassword(e.target.value)}
                  placeholder="e.g. Goodluck2027"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono focus:border-[#083D2C] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setResettingMember(null)}
                  className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resettingMemberBusy}
                  className="flex-1 rounded-lg bg-[#083D2C] py-2 text-xs font-bold text-white hover:bg-[#063022] disabled:opacity-50 cursor-pointer"
                >
                  {resettingMemberBusy ? "Resetting..." : "Set New Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN CANCEL PAYMENT + SEND REVIEW MODAL */}
      {cancellingPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-red-700 px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-red-100">
                  {cancellingPayment.status === "success"
                    ? "Cancel & Reverse Confirmed Payment"
                    : "Cancel Payment & Send Review"}
                </p>
                <p className="text-sm font-bold">
                  {cancellingPayment.memberName} ·{" "}
                  {formatNairaFromKobo(cancellingPayment.amountKobo)}
                </p>
              </div>
              <button
                onClick={() => setCancellingPayment(null)}
                className="rounded-lg p-1 text-red-100 hover:bg-red-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!cancelReviewText.trim()) return;
                rejectKittyPayment(cancellingPayment.paymentId, cancelReviewText);
                showToast(
                  `Payment cancelled & review sent to ${cancellingPayment.memberName}`
                );
                setCancellingPayment(null);
              }}
              className="p-5 space-y-4"
            >
              {cancellingPayment.status === "success" && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  This payment was previously confirmed. Cancelling it will{" "}
                  <strong>automatically deduct {formatNairaFromKobo(cancellingPayment.amountKobo)}</strong>{" "}
                  back from {cancellingPayment.memberName}&apos;s savings balance.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Quick Reasons (Tap to fill)
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {[
                    "No bank alert received — please re-check your transfer.",
                    "Duplicate receipt uploaded.",
                    "Amount on receipt does not match amount entered.",
                    "Unclear receipt screenshot — please upload a clearer image.",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCancelReviewText(preset)}
                      className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-[10px] font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer text-left"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Review / Explanation for Member <span className="text-red-600">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={cancelReviewText}
                  onChange={(e) => setCancelReviewText(e.target.value)}
                  placeholder="Explain what happened to this payment (the member will see this message on their dashboard)..."
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs focus:border-red-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCancellingPayment(null)}
                  className="rounded-lg border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Keep Payment
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
                >
                  Cancel Payment &amp; Send Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN MARK WITHDRAWAL PAID + OPTIONAL PROOF UPLOAD MODAL */}
      {markingPaidReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/70 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#083D2C] px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#E5C158]">
                  Confirm Bank Payout
                </p>
                <p className="text-sm font-bold">
                  {formatNairaFromKobo(markingPaidReq.amount_kobo)} →{" "}
                  {markingPaidReq.account_name}
                </p>
              </div>
              <button
                onClick={() => setMarkingPaidReq(null)}
                className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                adminProcessWithdrawal(
                  markingPaidReq.id,
                  "paid",
                  payoutProofNote.trim() || "Paid by Goodluck's Kitty Admin",
                  payoutProofPreview
                );
                showToast(
                  `Marked ${formatNairaFromKobo(markingPaidReq.amount_kobo)} as Paid${
                    payoutProofPreview ? " with payout proof!" : "!"
                  }`
                );
                setMarkingPaidReq(null);
              }}
              className="p-5 space-y-4"
            >
              <div className="rounded-xl border border-stone-200 bg-[#FAFAF8] p-3.5 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  Member Destination Bank
                </p>
                <p className="mt-1 font-bold text-stone-900">
                  {markingPaidReq.bank_name} ·{" "}
                  <span className="font-mono text-[#083D2C]">
                    {markingPaidReq.nuban_account_number}
                  </span>
                </p>
                <p className="text-[11px] text-stone-600">
                  {markingPaidReq.account_name}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Transfer Reference / Note (Optional)
                </label>
                <input
                  type="text"
                  value={payoutProofNote}
                  onChange={(e) => setPayoutProofNote(e.target.value)}
                  placeholder="e.g. Paid via Moniepoint / OPay ref"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs focus:border-[#083D2C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">
                  Attach Bank Transfer Proof Screenshot (Optional)
                </label>
                {payoutProofPreview ? (
                  <div className="mt-1.5 rounded-xl border border-stone-200 bg-stone-50 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={payoutProofPreview}
                      alt="Admin payout transfer proof"
                      className="mx-auto max-h-44 rounded-lg object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setPayoutProofPreview(null)}
                      className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-red-50 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove image
                    </button>
                  </div>
                ) : (
                  <label
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={async (e) => {
                      e.preventDefault();
                      setPayoutProofError("");
                      const f = e.dataTransfer.files?.[0];
                      if (!f) return;
                      if (!f.type.startsWith("image/")) {
                        setPayoutProofError("Please upload an image (JPG or PNG).");
                        return;
                      }
                      try {
                        const url = await compressProofImage(f);
                        setPayoutProofPreview(url);
                      } catch {
                        setPayoutProofError("Could not process image.");
                      }
                    }}
                    className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-[#FAFAF8] px-4 py-5 text-center hover:border-[#083D2C] hover:bg-emerald-50/30 transition"
                  >
                    <ImagePlus className="h-6 w-6 text-[#083D2C]" />
                    <span className="mt-1.5 text-xs font-semibold text-stone-700">
                      Tap to upload or drop transfer receipt
                    </span>
                    <span className="mt-0.5 text-[11px] text-stone-400">
                      Member can view &amp; download this proof on their dashboard
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        setPayoutProofError("");
                        const f = e.target.files?.[0];
                        if (!f) return;
                        if (!f.type.startsWith("image/")) {
                          setPayoutProofError("Please upload an image (JPG or PNG).");
                          return;
                        }
                        try {
                          const url = await compressProofImage(f);
                          setPayoutProofPreview(url);
                        } catch {
                          setPayoutProofError("Could not process image.");
                        }
                      }}
                    />
                  </label>
                )}
                {payoutProofError && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {payoutProofError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMarkingPaidReq(null)}
                  className="rounded-lg border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#083D2C] py-2.5 text-xs font-bold text-white hover:bg-[#063022] cursor-pointer"
                >
                  Confirm &amp; Mark as Paid
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN RECEIPT SCREENSHOT LIGHTBOX MODAL */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#083D2C] px-5 py-3.5 text-white">
              <div>
                <p className="text-xs font-bold text-[#E5C158]">
                  Uploaded Transfer Receipt
                </p>
                <p className="text-sm font-bold">
                  {viewingReceipt.memberName} ·{" "}
                  {formatNairaFromKobo(viewingReceipt.amountKobo)}
                </p>
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="bg-stone-100 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={viewingReceipt.imageUrl}
                alt="Member transfer receipt"
                className="mx-auto max-h-[60vh] rounded-xl object-contain shadow-sm"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 px-5 py-3.5 text-xs">
              <div className="text-stone-500">
                <p className="font-semibold text-stone-900">
                  {viewingReceipt.packageName}
                </p>
                <p className="font-mono">{viewingReceipt.reference}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewingReceipt(null)}
                  className="rounded-lg border border-stone-300 px-3.5 py-2 font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Close
                </button>
                {viewingReceipt.status === "pending" && (
                  <button
                    onClick={() => {
                      confirmKittyPayment(viewingReceipt.paymentId);
                      showToast(
                        `Confirmed ${formatNairaFromKobo(viewingReceipt.amountKobo)} for ${viewingReceipt.memberName}`
                      );
                      setViewingReceipt(null);
                    }}
                    className="rounded-lg bg-[#083D2C] px-4 py-2 font-bold text-white hover:bg-[#063022] cursor-pointer"
                  >
                    Confirm &amp; Credit Member
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
