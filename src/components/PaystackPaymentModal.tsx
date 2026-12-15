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
import { formatNairaFromKobo } from "@/lib/format";
import type { Circle, PaymentMethod, UserProfile } from "@/types/database";
import type { ReceiptData } from "@/components/ReceiptModal";

interface PaystackPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  circle: Circle;
  roundNumber: number;
  amountKobo: number;
  penaltyKobo: number;
  user: UserProfile;
  onPaymentConfirmed: (result: {
    paymentMethod: PaymentMethod;
    reference: string;
    receiptNumber: string;
    channel: string;
    paidAt: string;
  }) => void;
  onShowReceipt: (receipt: ReceiptData) => void;
}

export function PaystackPaymentModal({
  isOpen,
  onClose,
  circle,
  roundNumber,
  amountKobo,
  penaltyKobo,
  user,
  onPaymentConfirmed,
  onShowReceipt,
}: PaystackPaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>("paystack_card");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"select" | "sandbox_confirm">("select");
  const [pendingRef, setPendingRef] = useState("");

  if (!isOpen) return null;

  const totalKobo = amountKobo + penaltyKobo;

  const handleInitialize = async () => {
    setError("");
    setProcessing(true);
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          amountKobo: totalKobo,
          circleId: circle.id,
          circleName: circle.name,
          roundNumber,
          userId: user.id,
          channel: method,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not start Paystack payment.");
      }

      if (data.mode === "live" && data.authorization_url) {
        window.location.href = data.authorization_url;
        return;
      }

      // Sandbox mode: show simulated Paystack confirmation step
      setPendingRef(data.reference);
      setStep("sandbox_confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment initialization failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handleVerifySandbox = async () => {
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
          circleId: circle.id,
          userId: user.id,
          roundNumber,
          amountKobo: totalKobo,
          channel: channelName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        throw new Error(data.error || "Verification failed.");
      }

      onPaymentConfirmed({
        paymentMethod: method,
        reference: data.reference,
        receiptNumber: data.receiptNumber,
        channel: data.channel,
        paidAt: data.paidAt,
      });

      onClose();
      setStep("select");

      onShowReceipt({
        receiptNumber: data.receiptNumber,
        transactionRef: data.reference,
        memberName: user.full_name,
        memberEmail: user.email,
        circleName: circle.name,
        roundNumber,
        amountKobo,
        penaltyKobo,
        channel: data.channel,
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
        <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Paystack Naira Checkout
            </p>
            <h3 className="text-base font-bold">{circle.name}</h3>
          </div>
          <button
            onClick={() => {
              setStep("select");
              onClose();
            }}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
            <div className="flex items-center justify-between text-sm text-emerald-900">
              <span>Round #{roundNumber} Contribution</span>
              <span className="font-bold">{formatNairaFromKobo(amountKobo)}</span>
            </div>
            {penaltyKobo > 0 && (
              <div className="mt-1 flex items-center justify-between text-xs text-amber-800">
                <span>Late Payment Penalty</span>
                <span className="font-bold">{formatNairaFromKobo(penaltyKobo)}</span>
              </div>
            )}
            <div className="mt-2.5 flex items-center justify-between border-t border-emerald-200 pt-2.5">
              <span className="text-sm font-bold text-slate-900">Total Payable</span>
              <span className="text-xl font-extrabold text-emerald-700">
                {formatNairaFromKobo(totalKobo)}
              </span>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {step === "select" ? (
            <>
              <p className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">
                Choose Paystack Payment Channel
              </p>

              <div className="mt-3 space-y-2.5">
                {[
                  {
                    id: "paystack_card" as PaymentMethod,
                    icon: CreditCard,
                    title: "Debit Card (Verve, Mastercard, Visa)",
                    sub: "Instant confirmation via Paystack",
                  },
                  {
                    id: "paystack_transfer" as PaymentMethod,
                    icon: Building2,
                    title: "Bank Transfer / Virtual Account",
                    sub: user.virtual_account_number
                      ? `${user.virtual_account_bank} • ${user.virtual_account_number}`
                      : "Paystack Wema/Titan one-time account",
                  },
                  {
                    id: "paystack_ussd" as PaymentMethod,
                    icon: Smartphone,
                    title: "USSD (*737#, *919#, *901#, *894#)",
                    sub: "Dial from your registered Nigerian line",
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMethod(opt.id)}
                    className={`flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      method === opt.id
                        ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        method === opt.id
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <opt.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{opt.title}</p>
                      <p className="text-xs text-slate-500">{opt.sub}</p>
                    </div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={handleInitialize}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Connecting to Paystack...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" /> Pay {formatNairaFromKobo(totalKobo)} Now
                  </>
                )}
              </button>
            </>
          ) : (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Paystack Test / Sandbox Checkout
              </p>
              <p className="mt-2 text-sm text-slate-700">
                Reference: <strong className="font-mono">{pendingRef}</strong>
              </p>
              {method === "paystack_ussd" && (
                <p className="mt-2 rounded-lg bg-slate-900 py-2 font-mono text-sm font-bold text-emerald-400">
                  *737*000*{Math.floor(1000 + Math.random() * 9000)}#
                </p>
              )}
              {method === "paystack_transfer" && (
                <div className="mt-2 rounded-lg bg-white p-3 text-xs text-slate-700 border border-slate-200">
                  <p className="font-bold text-slate-900">
                    {user.virtual_account_bank || "Wema Bank (Paystack Titan)"}
                  </p>
                  <p className="mt-0.5 font-mono text-base font-extrabold text-emerald-700">
                    {user.virtual_account_number || "7829104432"}
                  </p>
                </div>
              )}
              <p className="mt-3 text-xs text-slate-500">
                Click below to simulate webhook verification and generate your
                digital receipt.
              </p>
              <button
                type="button"
                disabled={processing}
                onClick={handleVerifySandbox}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Verifying Webhook...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Authorize & Verify Payment
                  </>
                )}
              </button>
            </div>
          )}

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <Lock className="h-3 w-3" /> 256-bit SSL Encrypted • Powered by Paystack Nigeria
          </p>
        </div>
      </div>
    </div>
  );
}
