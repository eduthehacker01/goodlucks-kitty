"use client";

import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  Smartphone,
  X,
} from "lucide-react";
import { formatNairaFromKobo, generateTransactionRef } from "@/lib/format";
import type { KittyPackage } from "@/lib/packages";
import type {
  LinkedCard,
  MemberSubscription,
  PaymentMethod,
  PaymentStatus,
  UserProfile,
} from "@/types/database";
import type { ReceiptData } from "@/components/ReceiptModal";

interface KittyPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: MemberSubscription;
  pkg: KittyPackage;
  user: UserProfile;
  linkedCards?: LinkedCard[];
  onPaymentComplete: (result: {
    unitsCovered: number;
    amountKobo: number;
    paymentMethod: PaymentMethod;
    reference: string;
    receiptNumber: string;
    status: PaymentStatus;
    notes?: string;
  }) => void;
  onShowReceipt: (receipt: ReceiptData) => void;
}

export function KittyPaymentModal({
  isOpen,
  onClose,
  subscription,
  pkg,
  user,
  linkedCards = [],
  onPaymentComplete,
  onShowReceipt,
}: KittyPaymentModalProps) {
  const defaultCard =
    linkedCards.find((c) => c.is_default) || linkedCards[0] || null;
  const remainingUnits = Math.max(1, pkg.durationUnits - subscription.units_paid);
  const presets =
    pkg.frequency === "daily"
      ? [1, 7, 14, 30]
      : pkg.frequency === "monthly"
      ? [1, 2, 3, 6]
      : [1, 2, 4, 8];

  const [units, setUnits] = useState<number>(presets[0]);
  const [method, setMethod] = useState<PaymentMethod>("paystack_card");
  const [useLinkedCard, setUseLinkedCard] = useState<boolean>(Boolean(defaultCard));
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"configure" | "confirm">("configure");
  const [pendingRef, setPendingRef] = useState("");

  if (!isOpen) return null;

  const safeUnits = Math.min(Math.max(1, units), remainingUnits);
  const totalKobo = safeUnits * pkg.rateKobo;

  const handleStartPayment = async () => {
    setError("");

    // 1-Click Linked Card Charge via Paystack Charge Authorization API
    if (method === "paystack_card" && useLinkedCard && defaultCard) {
      setProcessing(true);
      try {
        const res = await fetch("/api/paystack/charge-authorization", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: user.email,
            amountKobo: totalKobo,
            authorizationCode: defaultCard.authorization_code,
            metadata: {
              subscription_id: subscription.id,
              package_id: pkg.id,
              units_covered: safeUnits,
            },
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.verified) {
          throw new Error(data.error || "Could not charge linked card.");
        }

        onPaymentComplete({
          unitsCovered: safeUnits,
          amountKobo: totalKobo,
          paymentMethod: "paystack_card",
          reference: data.reference,
          receiptNumber: data.receiptNumber,
          status: "success",
          notes: `Charged linked ${defaultCard.brand} •••• ${defaultCard.last4}`,
        });
        onClose();
        onShowReceipt({
          receiptNumber: data.receiptNumber,
          transactionRef: data.reference,
          memberName: user.full_name,
          memberEmail: user.email,
          circleName: `Goodluck's Kitty — ${pkg.name} (${safeUnits} ${pkg.unitLabel}${safeUnits > 1 ? "s" : ""})`,
          roundNumber: subscription.units_paid + safeUnits,
          amountKobo: totalKobo,
          penaltyKobo: 0,
          channel: `${defaultCard.brand} •••• ${defaultCard.last4}`,
          paidAt: data.paidAt,
          type: "contribution",
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Card charge failed.");
      } finally {
        setProcessing(false);
      }
      return;
    }

    if (method === "manual_transfer") {
      const ref = generateTransactionRef("MAN");
      const receipt = generateTransactionRef("RCP");
      onPaymentComplete({
        unitsCovered: safeUnits,
        amountKobo: totalKobo,
        paymentMethod: "manual_transfer",
        reference: ref,
        receiptNumber: receipt,
        status: "pending",
        notes: "Member reported manual bank transfer — awaiting Admin confirmation",
      });
      setStep("configure");
      onClose();
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          amountKobo: totalKobo,
          circleId: subscription.id,
          circleName: `Goodluck's Kitty — ${pkg.name}`,
          roundNumber: subscription.units_paid + safeUnits,
          userId: user.id,
          channel: method,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not initialize payment.");

      if (data.mode === "live" && data.authorization_url) {
        window.location.href = data.authorization_url;
        return;
      }

      setPendingRef(data.reference);
      setStep("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment error.");
    } finally {
      setProcessing(false);
    }
  };

  const handleVerifyPayment = async () => {
    setError("");
    setProcessing(true);
    try {
      const channelName =
        method === "paystack_card"
          ? "card"
          : method === "paystack_transfer"
          ? "bank_transfer"
          : "ussd";

      const res = await fetch("/api/paystack/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: pendingRef,
          amountKobo: totalKobo,
          channel: channelName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        throw new Error(data.error || "Verification failed.");
      }

      onPaymentComplete({
        unitsCovered: safeUnits,
        amountKobo: totalKobo,
        paymentMethod: method,
        reference: data.reference,
        receiptNumber: data.receiptNumber,
        status: "success",
      });

      setStep("configure");
      onClose();

      onShowReceipt({
        receiptNumber: data.receiptNumber,
        transactionRef: data.reference,
        memberName: user.full_name,
        memberEmail: user.email,
        circleName: `Goodluck's Kitty — ${pkg.name} (${safeUnits} ${pkg.unitLabel}${safeUnits > 1 ? "s" : ""})`,
        roundNumber: subscription.units_paid + safeUnits,
        amountKobo: totalKobo,
        penaltyKobo: 0,
        channel: channelName,
        paidAt: data.paidAt,
        type: "contribution",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification error.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#0a4d2a] px-6 py-4 text-white">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#f5d67a]">
              Goodluck&apos;s Kitty Payment
            </p>
            <h3 className="text-base font-extrabold">
              {pkg.name} ({pkg.frequency === "daily" ? "Daily" : "Weekly"})
            </h3>
          </div>
          <button
            onClick={() => {
              setStep("configure");
              onClose();
            }}
            className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {step === "configure" ? (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  How many {pkg.unitLabel}s are you paying for?
                </label>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {presets.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setUnits(Math.min(n, remainingUnits))}
                      className={`rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                        safeUnits === n
                          ? "border-[#0a4d2a] bg-[#0a4d2a] text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {n} {pkg.unitLabel}
                      {n > 1 ? "s" : ""}
                    </button>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <span className="text-xs text-slate-500">Custom {pkg.unitLabel}s:</span>
                  <input
                    type="number"
                    min={1}
                    max={remainingUnits}
                    value={safeUnits}
                    onChange={(e) => setUnits(Number(e.target.value) || 1)}
                    className="w-24 rounded-lg border border-slate-300 px-2.5 py-1 text-sm font-bold text-slate-900"
                  />
                  <span className="text-xs text-slate-400">
                    ({remainingUnits} remaining)
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#d4af37]/60 bg-[#f7f5e9] p-4">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>
                    {safeUnits} × {formatNairaFromKobo(pkg.rateKobo)}/{pkg.unitLabel}
                  </span>
                  <span className="font-bold text-[#0a4d2a]">Zero Extra Charges</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-[#d4af37]/30 pt-2">
                  <span className="text-sm font-bold text-slate-900">Amount to Pay</span>
                  <span className="text-2xl font-black text-[#0a4d2a]">
                    {formatNairaFromKobo(totalKobo)}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                Payment Method
              </p>
              <div className="mt-2 space-y-2">
                {defaultCard && (
                  <button
                    type="button"
                    onClick={() => {
                      setMethod("paystack_card");
                      setUseLinkedCard(true);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition cursor-pointer ${
                      method === "paystack_card" && useLinkedCard
                        ? "border-[#0a4d2a] bg-emerald-50 ring-1 ring-[#0a4d2a]"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        method === "paystack_card" && useLinkedCard
                          ? "bg-[#0a4d2a] text-[#f5d67a]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <CreditCard className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        1-Click: {defaultCard.brand} •••• {defaultCard.last4}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {defaultCard.bank_name} · Instant charge via linked card
                      </p>
                    </div>
                  </button>
                )}
                {[
                  {
                    id: "paystack_card" as PaymentMethod,
                    icon: CreditCard,
                    title: defaultCard ? "Pay with another Debit Card" : "Card Payment (Paystack)",
                    sub: "Instant confirmation & digital receipt",
                  },
                  {
                    id: "paystack_transfer" as PaymentMethod,
                    icon: Building2,
                    title: "Bank Transfer (Paystack Virtual Account)",
                    sub: user.virtual_account_number
                      ? `${user.virtual_account_bank} • ${user.virtual_account_number}`
                      : "Instant transfer verification",
                  },
                  {
                    id: "paystack_ussd" as PaymentMethod,
                    icon: Smartphone,
                    title: "USSD (*737#, *919#, *901#)",
                    sub: "Pay directly from your mobile line",
                  },
                  {
                    id: "manual_transfer" as PaymentMethod,
                    icon: CheckCircle2,
                    title: "Manual Bank Transfer (Admin Confirms)",
                    sub: "Submit transfer for Goodluck's Kitty Admin approval",
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setMethod(opt.id);
                      setUseLinkedCard(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition cursor-pointer ${
                      method === opt.id && !(opt.id === "paystack_card" && useLinkedCard)
                        ? "border-[#0a4d2a] bg-emerald-50 ring-1 ring-[#0a4d2a]"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        method === opt.id
                          ? "bg-[#0a4d2a] text-[#f5d67a]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <opt.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{opt.title}</p>
                      <p className="text-[11px] text-slate-500">{opt.sub}</p>
                    </div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={handleStartPayment}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a4d2a] py-3 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-[#f5d67a]" />
                    {method === "manual_transfer"
                      ? `Submit Transfer (${formatNairaFromKobo(totalKobo)})`
                      : `Pay ${formatNairaFromKobo(totalKobo)} Now`}
                  </>
                )}
              </button>
            </>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-[#f7f5e9] p-5 text-center">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0a4d2a]">
                Confirm Paystack Payment
              </p>
              <p className="mt-2 text-2xl font-black text-[#0a4d2a]">
                {formatNairaFromKobo(totalKobo)}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-600">
                Ref: {pendingRef}
              </p>
              <button
                type="button"
                disabled={processing}
                onClick={handleVerifyPayment}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0a4d2a] py-3 text-sm font-bold text-white hover:bg-emerald-900 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#f5d67a]" /> Authorize &amp; Credit My Balance
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
