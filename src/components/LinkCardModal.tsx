"use client";

import { useState } from "react";
import { CreditCard, Loader2, Lock, X } from "lucide-react";
import { NIGERIAN_BANKS } from "@/lib/format";
import type { LinkedCard } from "@/types/database";

interface LinkCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultName: string;
  onCardLinked: (card: {
    brand: LinkedCard["brand"];
    last4: string;
    exp_month: string;
    exp_year: string;
    cardholder_name: string;
    bank_name: string;
    autosave_enabled: boolean;
  }) => void;
}

function detectBrand(digits: string): LinkedCard["brand"] {
  if (digits.startsWith("4")) return "Visa";
  if (digits.startsWith("506") || digits.startsWith("650")) return "Verve";
  return "Mastercard";
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function LinkCardModal({
  isOpen,
  onClose,
  defaultName,
  onCardLinked,
}: LinkCardModalProps) {
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [holderName, setHolderName] = useState(defaultName);
  const [bankName, setBankName] = useState("Access Bank");
  const [autosave, setAutosave] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const digits = cardNumber.replace(/\D/g, "");
  const brand = detectBrand(digits);

  const handleExpiryChange = (val: string) => {
    const clean = val.replace(/\D/g, "").slice(0, 4);
    if (clean.length >= 3) {
      setExpiry(`${clean.slice(0, 2)}/${clean.slice(2)}`);
    } else {
      setExpiry(clean);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (digits.length < 16) {
      setError("Please enter a valid 16-digit (or 19-digit Verve) card number.");
      return;
    }
    const [mm, yy] = expiry.split("/");
    if (!mm || !yy || Number(mm) < 1 || Number(mm) > 12 || yy.length !== 2) {
      setError("Enter a valid expiry date (MM/YY).");
      return;
    }
    if (cvv.length < 3) {
      setError("Enter a valid 3-digit CVV.");
      return;
    }

    setLoading(true);
    // Simulate Paystack card tokenization (₦50 refundable verification)
    await new Promise((r) => setTimeout(r, 700));
    setLoading(false);

    onCardLinked({
      brand,
      last4: digits.slice(-4),
      exp_month: mm,
      exp_year: yy,
      cardholder_name: holderName.trim() || defaultName,
      bank_name: bankName,
      autosave_enabled: autosave,
    });

    setCardNumber("");
    setExpiry("");
    setCvv("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#083D2C]" />
            <h3 className="text-sm font-bold text-stone-950">
              Link Nigerian Debit Card
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-stone-700">
                Card Number
              </label>
              <span className="text-[11px] font-bold text-[#083D2C]">
                {digits.length > 0 ? brand : "Verve · Mastercard · Visa"}
              </span>
            </div>
            <input
              type="text"
              inputMode="numeric"
              required
              value={cardNumber}
              onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
              placeholder="5399 8312 4401 4821"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 font-mono text-sm focus:border-[#083D2C] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Expiry Date
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={expiry}
                onChange={(e) => handleExpiryChange(e.target.value)}
                placeholder="MM/YY"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 font-mono text-sm focus:border-[#083D2C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                CVV
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="•••"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3.5 py-2.5 font-mono text-sm focus:border-[#083D2C] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Name on Card
              </label>
              <input
                type="text"
                required
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs font-medium uppercase focus:border-[#083D2C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Issuing Bank
              </label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-2 text-xs font-medium focus:border-[#083D2C] focus:outline-none"
              >
                {NIGERIAN_BANKS.map((b) => (
                  <option key={b.code} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg bg-stone-50 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={autosave}
              onChange={(e) => setAutosave(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#083D2C]"
            />
            <span className="text-xs text-stone-600">
              <strong className="text-stone-900">Enable AutoSave</strong> —
              Automatically debit my daily/weekly foodstuff contribution from
              this card so I never miss a payment.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-3 text-sm font-semibold text-white hover:bg-[#063022] disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Tokenizing with Paystack...
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" /> Link Card Securely
              </>
            )}
          </button>

          <p className="text-center text-[11px] text-stone-400">
            Secured by Paystack PCI-DSS. We never store your full card number or CVV.
          </p>
        </form>
      </div>
    </div>
  );
}
