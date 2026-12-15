"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Gift,
  LayoutDashboard,
  Loader2,
  LogOut,
  PlusCircle,
  RefreshCcw,
  Search,
  ShieldAlert,
  ShieldBan,
  ShoppingBag,
  UserCheck,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAjo } from "@/context/AjoContext";
import { formatDateTime, formatNairaFromKobo } from "@/lib/format";
import { KITTY_PACKAGES } from "@/lib/packages";

type AdminTab = "overview" | "payments" | "members" | "ledger";

export default function AdminPortalPage() {
  const {
    state,
    currentUser,
    isHydrated,
    logout,
    switchDemoRole,
    confirmKittyPayment,
    adminLogOfflinePayment,
    reviewKyc,
    toggleUserSuspension,
    resetDemoData,
  } = useAjo();

  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");

  // Record Offline / WhatsApp Cash-Transfer Payment Form
  const [offlineUserId, setOfflineUserId] = useState("usr-mem-01");
  const [offlineSubId, setOfflineSubId] = useState("sub-01");
  const [offlineUnits, setOfflineUnits] = useState("7");
  const [offlineNotes, setOfflineNotes] = useState("Paid via WhatsApp bank transfer");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  // ==================== ADMIN MONEY TRACKING METRICS ====================
  const metrics = useMemo(() => {
    const confirmedPayments = state.kittyPayments.filter(
      (p) => p.status === "success"
    );
    const pendingPayments = state.kittyPayments.filter(
      (p) => p.status === "pending"
    );

    const totalMoneyCollected = confirmedPayments.reduce(
      (sum, p) => sum + p.amount_kobo,
      0
    );
    const pendingMoneyTotal = pendingPayments.reduce(
      (sum, p) => sum + p.amount_kobo,
      0
    );
    const totalMembers = state.users.filter((u) => u.role === "member").length;
    const activeSubscriptions = state.subscriptions.filter(
      (s) => s.status === "active"
    ).length;
    const riceBonusQualified = state.users.filter(
      (u) => (u.referrals_count || 0) >= 5
    ).length;

    return {
      totalMoneyCollected,
      confirmedCount: confirmedPayments.length,
      pendingMoneyTotal,
      pendingCount: pendingPayments.length,
      totalMembers,
      activeSubscriptions,
      riceBonusQualified,
    };
  }, [state.kittyPayments, state.subscriptions, state.users]);

  const filteredPayments = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    return state.kittyPayments
      .filter((p) => {
        if (paymentStatusFilter !== "all" && p.status !== paymentStatusFilter) {
          return false;
        }
        if (!q) return true;
        const member = state.users.find((u) => u.id === p.user_id);
        const pkg = KITTY_PACKAGES.find((x) => x.id === p.package_id);
        return (
          (member?.full_name || "").toLowerCase().includes(q) ||
          (member?.phone || "").toLowerCase().includes(q) ||
          (pkg?.name || "").toLowerCase().includes(q) ||
          p.transaction_ref.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.paid_at.localeCompare(a.paid_at));
  }, [paymentSearch, paymentStatusFilter, state.kittyPayments, state.users]);

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a4d2a]">
        <Loader2 className="h-8 w-8 animate-spin text-[#f5d67a]" />
      </div>
    );
  }

  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
        <ShieldAlert className="h-12 w-12 text-[#f5d67a]" />
        <h1 className="mt-4 text-2xl font-extrabold">
          Goodluck&apos;s Kitty — Admin Access Only
        </h1>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          This portal allows the administrator to track all user payments,
          confirm bank transfers, and export financial reports.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-bold text-white"
          >
            Back to Member Dashboard
          </Link>
          <button
            onClick={() => switchDemoRole("admin")}
            className="rounded-xl bg-[#d4af37] px-5 py-2.5 text-sm font-extrabold text-[#0a4d2a] cursor-pointer"
          >
            Sign in as Goodluck Admin
          </button>
        </div>
      </div>
    );
  }

  const memberUsers = state.users.filter((u) => u.role === "member");
  const selectedUserSubs = state.subscriptions.filter(
    (s) => s.user_id === offlineUserId
  );

  const handleRecordOfflinePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const sub =
      selectedUserSubs.find((s) => s.id === offlineSubId) || selectedUserSubs[0];
    if (!sub) {
      showToast("Selected member has no active package.");
      return;
    }
    const pkg = KITTY_PACKAGES.find((p) => p.id === sub.package_id);
    if (!pkg) return;

    const units = Math.max(1, Number(offlineUnits) || 1);
    const amountKobo = units * pkg.rateKobo;

    const res = adminLogOfflinePayment({
      userId: offlineUserId,
      subscriptionId: sub.id,
      unitsCovered: units,
      amountKobo,
      notes: offlineNotes,
    });
    if (res.ok) {
      showToast(
        `Recorded ${formatNairaFromKobo(amountKobo)} (${units} ${pkg.unitLabel}s) and credited member's dashboard!`
      );
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Date",
      "Member Name",
      "Phone",
      "Package",
      "Units Covered",
      "Amount (NGN)",
      "Channel",
      "Status",
      "Reference",
    ];
    const rows = filteredPayments.map((p) => {
      const member = state.users.find((u) => u.id === p.user_id);
      const pkg = KITTY_PACKAGES.find((x) => x.id === p.package_id);
      return [
        p.paid_at,
        `"${(member?.full_name || "").replace(/"/g, '""')}"`,
        `"${member?.phone || ""}"`,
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
    a.download = `goodlucks-kitty-payments-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredPayments.length} payment records to CSV.`);
  };

  return (
    <div className="min-h-screen bg-[#f7f5e9] text-slate-900">
      {/* Admin Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-900 bg-[#0a4d2a] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d4af37] text-[#0a4d2a]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold tracking-tight">
                Goodluck&apos;s Kitty
              </span>
            </Link>
            <span className="rounded-full bg-[#d4af37]/20 border border-[#d4af37]/50 px-2.5 py-0.5 text-xs font-bold text-[#f5d67a]">
              Admin Payment Tracker
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                switchDemoRole("member");
                router.push("/dashboard");
              }}
              className="hidden items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 sm:inline-flex cursor-pointer"
            >
              <Users className="h-3.5 w-3.5 text-[#f5d67a]" /> Member View
            </button>
            <button
              onClick={() => {
                resetDemoData();
                showToast("Demo data reset.");
              }}
              className="hidden items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-emerald-200 hover:text-white md:inline-flex cursor-pointer"
            >
              <RefreshCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-950/70 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-950 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>

        {/* Admin Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
          {[
            { id: "overview" as AdminTab, label: "Overview", icon: LayoutDashboard },
            {
              id: "payments" as AdminTab,
              label: `All User Payments${metrics.pendingCount ? ` (${metrics.pendingCount} Pending)` : ""}`,
              icon: Banknote,
            },
            { id: "members" as AdminTab, label: `Members & Balances (${metrics.totalMembers})`, icon: Users },
            { id: "ledger" as AdminTab, label: "Audit Log & CSV", icon: FileSpreadsheet },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition cursor-pointer ${
                activeTab === t.id
                  ? "border-[#f5d67a] text-[#f5d67a]"
                  : "border-transparent text-emerald-200 hover:text-white"
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-xl border border-[#d4af37]">
          <CheckCircle2 className="h-4 w-4 text-[#f5d67a]" />
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ==================== TAB 1: OVERVIEW ==================== */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border-2 border-[#d4af37]/60 bg-[#0a4d2a] p-5 text-white shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#f5d67a]">
                    Total Money Collected
                  </span>
                  <Wallet className="h-5 w-5 text-[#f5d67a]" />
                </div>
                <p className="mt-3 text-3xl font-black">
                  {formatNairaFromKobo(metrics.totalMoneyCollected)}
                </p>
                <p className="mt-1 text-xs text-emerald-200">
                  {metrics.confirmedCount} confirmed payments from all savers
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Pending Transfers
                  </span>
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-amber-700">
                  {formatNairaFromKobo(metrics.pendingMoneyTotal)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics.pendingCount} transfer(s) awaiting confirmation
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Active Savers &amp; Plans
                  </span>
                  <Users className="h-5 w-5 text-[#0a4d2a]" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-slate-900">
                  {metrics.totalMembers} Users
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics.activeSubscriptions} active Daily/Weekly packages
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Rice Bonus Qualified
                  </span>
                  <Gift className="h-5 w-5 text-[#d4af37]" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-[#0a4d2a]">
                  {metrics.riceBonusQualified} Members
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  5+ referrals (5kg / 10kg Extra Rice)
                </p>
              </div>
            </div>

            {/* Record Offline / WhatsApp Transfer + Pending Approvals */}
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleRecordOfflinePayment}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 lg:col-span-5"
              >
                <div className="flex items-center gap-2">
                  <PlusCircle className="h-5 w-5 text-[#0a4d2a]" />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0a4d2a]">
                      Record Cash / WhatsApp Transfer Payment
                    </h3>
                    <p className="text-xs text-slate-500">
                      Credit a member&apos;s account when they pay via WhatsApp (09075752917) or cash.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Select Member
                  </label>
                  <select
                    value={offlineUserId}
                    onChange={(e) => {
                      const uid = e.target.value;
                      setOfflineUserId(uid);
                      const firstSub = state.subscriptions.find(
                        (s) => s.user_id === uid
                      );
                      setOfflineSubId(firstSub?.id || "");
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    {memberUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.phone})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Member&apos;s Active Package
                  </label>
                  <select
                    value={offlineSubId}
                    onChange={(e) => setOfflineSubId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
                  >
                    {selectedUserSubs.map((s) => {
                      const pkg = KITTY_PACKAGES.find((p) => p.id === s.package_id);
                      return (
                        <option key={s.id} value={s.id}>
                          {pkg?.name} ({formatNairaFromKobo(pkg?.rateKobo || 0)}/{pkg?.unitLabel})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Days / Weeks Paid
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={offlineUnits}
                      onChange={(e) => setOfflineUnits(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Note / Reference
                    </label>
                    <input
                      type="text"
                      value={offlineNotes}
                      onChange={(e) => setOfflineNotes(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0a4d2a] py-2.5 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
                >
                  Record Payment &amp; Credit Member Balance
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-[#0a4d2a]">
                    Pending Bank Transfers Awaiting Confirmation ({metrics.pendingCount})
                  </h3>
                  <button
                    onClick={() => setActiveTab("payments")}
                    className="text-xs font-bold text-[#0a4d2a] hover:underline cursor-pointer"
                  >
                    View all payments →
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {state.kittyPayments
                    .filter((p) => p.status === "pending")
                    .map((p) => {
                      const member = state.users.find((u) => u.id === p.user_id);
                      const pkg = KITTY_PACKAGES.find(
                        (x) => x.id === p.package_id
                      );
                      return (
                        <div
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
                        >
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">
                              {member?.full_name} — {formatNairaFromKobo(p.amount_kobo)}
                            </p>
                            <p className="text-xs text-slate-600">
                              {pkg?.name} ({p.units_covered} {pkg?.unitLabel}s) • Ref:{" "}
                              <span className="font-mono">{p.transaction_ref}</span>
                            </p>
                            {p.notes && (
                              <p className="mt-0.5 text-[11px] text-amber-800">
                                {p.notes}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              confirmKittyPayment(p.id);
                              showToast(
                                `Confirmed ${formatNairaFromKobo(p.amount_kobo)} for ${member?.full_name}!`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0a4d2a] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4 text-[#f5d67a]" /> Confirm &amp; Credit
                          </button>
                        </div>
                      );
                    })}
                  {metrics.pendingCount === 0 && (
                    <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-500">
                      All user bank transfers have been confirmed!
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: ALL USER PAYMENTS TRACKER ==================== */}
        {activeTab === "payments" && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
              <div>
                <h2 className="text-base font-extrabold text-[#0a4d2a]">
                  All User Payments Tracker
                </h2>
                <p className="text-xs text-slate-500">
                  Track every Naira paid by every saver across all Daily and Weekly foodstuff packages.
                </p>
              </div>
              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0a4d2a] px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#f5d67a]" /> Export CSV ({filteredPayments.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  placeholder="Search member name, phone, package, or reference..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs focus:border-[#0a4d2a] focus:outline-none"
                />
              </div>
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
              >
                <option value="all">All Statuses</option>
                <option value="success">Confirmed</option>
                <option value="pending">Pending Confirmation</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-5 py-3">Package</th>
                    <th className="px-5 py-3">Amount Paid (₦)</th>
                    <th className="px-5 py-3">Channel</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((p) => {
                    const member = state.users.find((u) => u.id === p.user_id);
                    const pkg = KITTY_PACKAGES.find((x) => x.id === p.package_id);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(p.paid_at)}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900">
                            {member?.full_name}
                          </p>
                          <p className="text-xs text-slate-500">{member?.phone}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          <p className="font-bold text-slate-800">{pkg?.name}</p>
                          <p className="text-slate-500">
                            {p.units_covered} {pkg?.unitLabel}
                            {p.units_covered > 1 ? "s" : ""} • {p.transaction_ref}
                          </p>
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
                            {p.status === "success" ? "Confirmed" : "Pending"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {p.status === "pending" ? (
                            <button
                              onClick={() => {
                                confirmKittyPayment(p.id);
                                showToast(
                                  `Confirmed ${formatNairaFromKobo(p.amount_kobo)} for ${member?.full_name}!`
                                );
                              }}
                              className="rounded-lg bg-[#0a4d2a] px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-900 cursor-pointer"
                            >
                              Confirm Paid
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-700">
                              Credited ✓
                            </span>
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

        {/* ==================== TAB 3: MEMBERS, BALANCES & KYC ==================== */}
        {activeTab === "members" && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 p-5">
              <h2 className="text-base font-extrabold text-[#0a4d2a]">
                All Registered Savers, Money Balances &amp; KYC
              </h2>
              <p className="text-xs text-slate-500">
                Monitor every member&apos;s total saved amount, remaining target, referral count, and KYC status.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-5 py-3">Active Packages</th>
                    <th className="px-5 py-3">Total Paid (₦)</th>
                    <th className="px-5 py-3">Referrals</th>
                    <th className="px-5 py-3">KYC / Status</th>
                    <th className="px-5 py-3 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {memberUsers.map((u) => {
                    const subs = state.subscriptions.filter(
                      (s) => s.user_id === u.id
                    );
                    const totalPaid = subs.reduce(
                      (sum, s) => sum + s.total_paid_kobo,
                      0
                    );
                    const totalGoal = subs.reduce((sum, s) => {
                      const pkg = KITTY_PACKAGES.find(
                        (p) => p.id === s.package_id
                      );
                      return sum + (pkg?.totalTargetKobo || 0);
                    }, 0);
                    const kyc = state.kycVerifications.find(
                      (k) => k.user_id === u.id
                    );

                    return (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900">
                            {u.full_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {u.phone} • {u.location || "Umuahia"}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          {subs.length > 0 ? (
                            subs.map((s) => {
                              const pkg = KITTY_PACKAGES.find(
                                (p) => p.id === s.package_id
                              );
                              return (
                                <span
                                  key={s.id}
                                  className="mr-1 mb-1 inline-block rounded-full bg-[#e8f0d8] px-2.5 py-0.5 font-bold text-[#0a4d2a]"
                                >
                                  {pkg?.name}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-slate-400">None yet</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-extrabold text-[#0a4d2a]">
                            {formatNairaFromKobo(totalPaid)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            of {formatNairaFromKobo(totalGoal)}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-bold text-amber-700">
                          {u.referrals_count || 0}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                              u.kyc_status === "verified"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            KYC: {u.kyc_status}
                          </span>
                          {u.status === "suspended" && (
                            <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold uppercase text-red-700">
                              Suspended
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex justify-end gap-1.5">
                            {kyc && u.kyc_status !== "verified" && (
                              <button
                                onClick={() => {
                                  reviewKyc(kyc.id, "verified");
                                  showToast(`KYC verified for ${u.full_name}`);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0a4d2a] px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                              >
                                <UserCheck className="h-3.5 w-3.5" /> Verify KYC
                              </button>
                            )}
                            {kyc && u.kyc_status === "pending" && (
                              <button
                                onClick={() => {
                                  reviewKyc(kyc.id, "rejected");
                                  showToast(`KYC rejected for ${u.full_name}`);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs font-bold text-red-700 cursor-pointer"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </button>
                            )}
                            <button
                              onClick={() => {
                                toggleUserSuspension(u.id);
                                showToast(
                                  `${u.full_name} ${u.status === "active" ? "suspended" : "restored"}.`
                                );
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              <ShieldBan className="h-3.5 w-3.5" />
                              {u.status === "active" ? "Suspend" : "Restore"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: AUDIT LOG & CSV ==================== */}
        {activeTab === "ledger" && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
              <div>
                <h2 className="text-base font-extrabold text-[#0a4d2a]">
                  Platform Audit Trail
                </h2>
                <p className="text-xs text-slate-500">
                  Every payment, registration, confirmation, and admin action logged permanently.
                </p>
              </div>
              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0a4d2a] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Download className="h-4 w-4 text-[#f5d67a]" /> Export Payments CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-5 py-3">Actor</th>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-5 py-3 text-right">Amount (₦)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="px-5 py-3 font-bold text-slate-900">
                        {log.actor_name}
                      </td>
                      <td className="px-5 py-3 font-mono font-bold text-[#0a4d2a]">
                        {log.action}
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-600">
                        {log.reference}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-slate-900">
                        {log.amount_kobo > 0
                          ? formatNairaFromKobo(log.amount_kobo)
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
  );
}
