"use client";

import { useState } from "react";
import { Building2, Check, CheckCircle2, Copy, X } from "lucide-react";
import { formatNairaFromKobo, generateTransactionRef } from "@/lib/format";
import {
  getBankAccountsForCategory,
  type KittyPackage,
} from "@/lib/packages";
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
  onPaymentComplete,
}: KittyPaymentModalProps) {
  const remainingUnits = Math.max(1, pkg.durationUnits - subscription.units_paid);
  const presets =
    pkg.frequency === "daily"
      ? [1, 5, 10, 30]
      : pkg.frequency === "monthly"
      ? [1, 2, 3, 6]
      : [1, 2, 4, 8];

  const [units, setUnits] = useState<number>(presets[0]);
  const [senderName, setSenderName] = useState<string>(user.full_name);
  const [bankRef, setBankRef] = useState<string>("");
  const [copiedAcct, setCopiedAcct] = useState<string>("");

  if (!isOpen) return null;

  const safeUnits = Math.min(Math.max(1, units), remainingUnits);
  const totalKobo = safeUnits * pkg.rateKobo;
  const bankAccounts = getBankAccountsForCategory(pkg.category);

  const handleCopyAccount = (acct: string) => {
    navigator.clipboard?.writeText(acct);
    setCopiedAcct(acct);
    setTimeout(() => setCopiedAcct(""), 1800);
  };

  const handleSubmitTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const ref = bankRef.trim() || generateTransactionRef("TRF");
    const receipt = generateTransactionRef("RCP");
    onPaymentComplete({
      unitsCovered: safeUnits,
      amountKobo: totalKobo,
      paymentMethod: "manual_transfer",
      reference: ref,
      receiptNumber: receipt,
      status: "pending",
      notes: `Bank transfer from ${senderName.trim() || user.full_name} — awaiting Admin alert confirmation`,
    });
    setBankRef("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#083D2C] px-6 py-4 text-white">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E5C158]">
              Direct Bank Transfer · 0% Fee
            </p>
            <h3 className="text-sm font-bold">{pkg.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmitTransfer} className="p-6 space-y-4">
          {/* Units Selector */}
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              How many {pkg.unitLabel}s are you paying for?
            </label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {presets.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setUnits(Math.min(n, remainingUnits))}
                  className={`rounded-lg border py-2 text-xs font-semibold transition cursor-pointer ${
                    safeUnits === n
                      ? "border-[#083D2C] bg-[#083D2C] text-white"
                      : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {n} {pkg.unitLabel}
                  {n > 1 ? "s" : ""}
                </button>
              ))}
            </div>
          </div>

          {/* Total Payable */}
          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-[#FAFAF8] px-4 py-3">
            <span className="text-xs font-semibold text-stone-600">
              Amount to Transfer ({safeUnits} ×{" "}
              {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")})
            </span>
            <span className="text-xl font-extrabold text-[#083D2C] tabular-nums">
              {formatNairaFromKobo(totalKobo)}
            </span>
          </div>

          {/* Official Goodluck's Kitty Bank Details (Matched Automatically to Package Type) */}
          <div className="space-y-2.5">
            {bankAccounts.map((acct) => (
              <div
                key={`${acct.bankName}-${acct.accountNumber}`}
                className="rounded-xl border border-[#083D2C]/25 bg-emerald-50/50 p-3.5"
              >
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#083D2C]">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5" /> {acct.label}
                  </span>
                  <span>{acct.bankName}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="font-mono text-lg font-extrabold tracking-wider text-stone-950">
                    {acct.accountNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyAccount(acct.accountNumber)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#083D2C] px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    {copiedAcct === acct.accountNumber ? (
                      <>
                        <Check className="h-3 w-3 text-[#E5C158]" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1 text-xs font-bold text-stone-800">
                  {acct.accountName}
                </p>
              </div>
            ))}
          </div>

          {/* Sender Confirmation Fields */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Sender Account Name
              </label>
              <input
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Name on your bank alert"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs focus:border-[#083D2C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Bank Ref / Narration (Optional)
              </label>
              <input
                type="text"
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
                placeholder="e.g. OPay / GTB ref"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs focus:border-[#083D2C] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-3 text-xs font-bold text-white hover:bg-[#063022] cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4 text-[#E5C158]" />
            I Have Sent {formatNairaFromKobo(totalKobo)} (Notify Admin)
          </button>

          <p className="text-center text-[11px] text-stone-500">
            Your balance updates automatically once Goodluck&apos;s Kitty Admin confirms your bank alert.
          </p>
        </form>
      </div>
    </div>
  );
}
