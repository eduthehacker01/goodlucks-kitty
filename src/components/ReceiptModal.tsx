"use client";

import { CheckCircle2, Download, Printer, ShieldCheck, X } from "lucide-react";
import { formatDateTime, formatNairaFromKobo } from "@/lib/format";

export interface ReceiptData {
  receiptNumber: string;
  transactionRef: string;
  memberName: string;
  memberEmail: string;
  circleName: string;
  roundNumber: number;
  amountKobo: number;
  penaltyKobo: number;
  channel: string;
  paidAt: string;
  type: "contribution" | "payout";
}

interface ReceiptModalProps {
  receipt: ReceiptData | null;
  onClose: () => void;
}

export function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  if (!receipt) return null;

  const totalKobo = receipt.amountKobo + (receipt.penaltyKobo || 0);

  const handleDownload = () => {
    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>AjoVault Digital Receipt - ${receipt.receiptNumber}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f8fafc; padding: 32px; color: #0f172a; }
  .card { max-width: 520px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }
  .hdr { background: #0f172a; color: #fff; padding: 24px; }
  .brand { font-size: 20px; font-weight: 800; color: #34d399; }
  .body { padding: 24px; }
  .amount { font-size: 30px; font-weight: 800; color: #059669; margin: 8px 0 20px; }
  .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
  .label { color: #64748b; }
  .val { font-weight: 600; text-align: right; }
  .footer { background: #f8fafc; padding: 16px 24px; font-size: 12px; color: #64748b; text-align: center; }
</style>
</head>
<body>
  <div class="card">
    <div class="hdr">
      <div class="brand">AjoVault.ng</div>
      <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">Official Digital ${receipt.type === "payout" ? "Payout" : "Contribution"} Receipt</div>
    </div>
    <div class="body">
      <div style="font-size:12px;text-transform:uppercase;color:#64748b;font-weight:700;">Total Amount ${receipt.type === "payout" ? "Disbursed" : "Paid"}</div>
      <div class="amount">${formatNairaFromKobo(totalKobo)}</div>
      <div class="row"><span class="label">Receipt Number</span><span class="val">${receipt.receiptNumber}</span></div>
      <div class="row"><span class="label">Transaction ID</span><span class="val">${receipt.transactionRef}</span></div>
      <div class="row"><span class="label">Member Name</span><span class="val">${receipt.memberName}</span></div>
      <div class="row"><span class="label">Contribution Circle</span><span class="val">${receipt.circleName}</span></div>
      <div class="row"><span class="label">Payout Round</span><span class="val">Round #${receipt.roundNumber}</span></div>
      <div class="row"><span class="label">Base Amount</span><span class="val">${formatNairaFromKobo(receipt.amountKobo)}</span></div>
      ${receipt.penaltyKobo > 0 ? `<div class="row"><span class="label">Late Penalty Fee</span><span class="val">${formatNairaFromKobo(receipt.penaltyKobo)}</span></div>` : ""}
      <div class="row"><span class="label">Payment Channel</span><span class="val">${receipt.channel.toUpperCase()}</span></div>
      <div class="row"><span class="label">Date & Time</span><span class="val">${formatDateTime(receipt.paidAt)}</span></div>
      <div class="row"><span class="label">Status</span><span class="val" style="color:#059669;">VERIFIED & CONFIRMED</span></div>
    </div>
    <div class="footer">Verified via Paystack & AjoVault Immutable Ledger • Keep this receipt for your records.</div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AjoVault-Receipt-${receipt.receiptNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <span className="font-bold">Goodluck&apos;s Kitty Receipt</span>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className="mt-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
              {receipt.type === "payout"
                ? "Payout Disbursed"
                : "Payment Confirmed"}
            </p>
            <p className="mt-1 text-3xl font-extrabold text-slate-900">
              {formatNairaFromKobo(totalKobo)}
            </p>
          </div>

          <div className="mt-6 space-y-2.5 rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Receipt No.</span>
              <span className="font-mono font-bold text-slate-900">
                {receipt.receiptNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Transaction ID</span>
              <span className="font-mono text-xs font-semibold text-slate-800">
                {receipt.transactionRef}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Member</span>
              <span className="font-semibold text-slate-900">
                {receipt.memberName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Circle</span>
              <span className="font-semibold text-slate-900 text-right">
                {receipt.circleName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payout Round</span>
              <span className="font-semibold text-slate-900">
                Round #{receipt.roundNumber}
              </span>
            </div>
            {receipt.penaltyKobo > 0 && (
              <div className="flex justify-between text-amber-700">
                <span>Late Penalty Included</span>
                <span className="font-semibold">
                  {formatNairaFromKobo(receipt.penaltyKobo)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Channel</span>
              <span className="font-semibold uppercase text-slate-900">
                {receipt.channel.replace("_", " ")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Timestamp</span>
              <span className="font-medium text-slate-800">
                {formatDateTime(receipt.paidAt)}
              </span>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={handleDownload}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition cursor-pointer"
            >
              <Download className="h-4 w-4" /> Download Receipt
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <Printer className="h-4 w-4" /> Print
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
