"use client";

import { useState } from "react";
import {
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ImagePlus,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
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
    receiptImageUrl?: string | null;
  }) => void;
  onShowReceipt: (receipt: ReceiptData) => void;
}

/** Compress uploaded phone screenshot to a clean, lightweight JPEG data URL */
function compressReceiptImage(file: File): Promise<string> {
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
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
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
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string>("");
  const [showAutoTransferTip, setShowAutoTransferTip] = useState<boolean>(false);

  if (!isOpen) return null;

  const safeUnits = Math.min(Math.max(1, units), remainingUnits);
  const totalKobo = safeUnits * pkg.rateKobo;
  const bankAccounts = getBankAccountsForCategory(pkg.category);

  const handleCopyAccount = (acct: string) => {
    navigator.clipboard?.writeText(acct);
    setCopiedAcct(acct);
    setTimeout(() => setCopiedAcct(""), 1800);
  };

  const handleFileChange = async (file: File | null) => {
    setUploadError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please upload an image screenshot (JPG or PNG).");
      return;
    }
    try {
      const dataUrl = await compressReceiptImage(file);
      setReceiptPreview(dataUrl);
    } catch {
      setUploadError("Could not process image. Please try another screenshot.");
    }
  };

  const handleSubmitTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptPreview) {
      setUploadError(
        "You must upload your bank transfer receipt screenshot before submitting."
      );
      return;
    }
    const ref = bankRef.trim() || generateTransactionRef("TRF");
    const receipt = generateTransactionRef("RCP");
    onPaymentComplete({
      unitsCovered: safeUnits,
      amountKobo: totalKobo,
      paymentMethod: "manual_transfer",
      reference: ref,
      receiptNumber: receipt,
      status: "pending",
      notes: `Sender: ${senderName.trim() || user.full_name}`,
      receiptImageUrl: receiptPreview,
    });
    setBankRef("");
    setReceiptPreview(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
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

        <form onSubmit={handleSubmitTransfer} className="max-h-[82vh] overflow-y-auto p-6 space-y-4">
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

          {/* Official Goodluck's Kitty Bank Details */}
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

          {/* Self-Service Bank Auto-Transfer Tip */}
          <div className="rounded-xl border border-stone-200 bg-[#FAFAF8]">
            <button
              type="button"
              onClick={() => setShowAutoTransferTip((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[11px] font-bold text-[#083D2C] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Repeat className="h-3.5 w-3.5 text-[#B48A2C]" />
                Want to pay automatically without reminders?
              </span>
              {showAutoTransferTip ? (
                <ChevronUp className="h-3.5 w-3.5 text-stone-500" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-stone-500" />
              )}
            </button>
            {showAutoTransferTip && (
              <div className="border-t border-stone-200 px-3.5 py-3 text-[11px] leading-relaxed text-stone-600 space-y-1.5">
                <p className="font-semibold text-stone-800">
                  Set up a 1-time Scheduled / Recurring Transfer in your bank app (OPay, PalmPay, Moniepoint, Kuda, GTWorld, AccessMore, or Zenith):
                </p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>
                    Open your bank app → tap <strong>Transfer</strong> → choose{" "}
                    <strong>Scheduled / Recurring Transfer</strong>.
                  </li>
                  <li>
                    Enter <strong>{bankAccounts[0].bankName}</strong> ·{" "}
                    <span className="font-mono font-bold text-stone-900">
                      {bankAccounts[0].accountNumber}
                    </span>{" "}
                    ({bankAccounts[0].accountName}).
                  </li>
                  <li>
                    Set amount to{" "}
                    <strong>
                      {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}
                    </strong>{" "}
                    repeating{" "}
                    <strong>
                      {pkg.frequency === "daily"
                        ? "Every Day"
                        : pkg.frequency === "weekly"
                        ? "Every Saturday"
                        : "Every 30th of the Month"}
                    </strong>
                    .
                  </li>
                </ol>
              </div>
            )}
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
                Bank Ref / Narration
              </label>
              <input
                type="text"
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
                placeholder="e.g. OPay / Moniepoint ref"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs focus:border-[#083D2C] focus:outline-none"
              />
            </div>
          </div>

          {/* DROP / UPLOAD PAYMENT RECEIPT SCREENSHOT (MANDATORY) */}
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              Upload Bank Transfer Receipt Screenshot{" "}
              <span className="text-red-600">* (Required)</span>
            </label>
            {receiptPreview ? (
              <div className="relative mt-1.5 overflow-hidden rounded-xl border border-stone-200 bg-stone-50 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={receiptPreview}
                  alt="Uploaded transfer receipt"
                  className="mx-auto max-h-40 rounded-lg object-contain"
                />
                <button
                  type="button"
                  onClick={() => setReceiptPreview(null)}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-red-50 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove &amp; choose another image
                </button>
              </div>
            ) : (
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0] || null;
                  void handleFileChange(f);
                }}
                className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-[#FAFAF8] px-4 py-5 text-center hover:border-[#083D2C] hover:bg-emerald-50/30 transition"
              >
                <ImagePlus className="h-6 w-6 text-[#083D2C]" />
                <span className="mt-1.5 text-xs font-semibold text-stone-700">
                  Tap to select or drop transfer receipt here
                </span>
                <span className="mt-0.5 text-[11px] text-stone-400">
                  JPG or PNG screenshot from your bank app
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    void handleFileChange(e.target.files?.[0] || null)
                  }
                />
              </label>
            )}
            {uploadError && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {uploadError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!receiptPreview}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-3 text-xs font-bold text-white hover:bg-[#063022] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4 text-[#E5C158]" />
            {receiptPreview
              ? `Submit Transfer & Receipt (${formatNairaFromKobo(totalKobo)})`
              : "Upload Receipt Screenshot Above to Submit"}
          </button>

          <p className="text-center text-[11px] text-stone-500">
            Your receipt pops up immediately on the Admin Dashboard for verification.
          </p>
        </form>
      </div>
    </div>
  );
}
