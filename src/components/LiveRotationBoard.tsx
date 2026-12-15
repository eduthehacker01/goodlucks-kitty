"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Wallet,
} from "lucide-react";
import {
  formatNairaFromKobo,
  getCircleTypeLabel,
} from "@/lib/format";
import type {
  Circle,
  CircleMember,
  Contribution,
  UserProfile,
} from "@/types/database";

interface LiveRotationBoardProps {
  circle: Circle;
  members: CircleMember[];
  users: UserProfile[];
  contributions: Contribution[];
  currentUserId?: string;
  onPayNow?: (circle: Circle, roundNumber: number, penaltyKobo: number) => void;
}

export function LiveRotationBoard({
  circle,
  members,
  users,
  contributions,
  currentUserId,
  onPayNow,
}: LiveRotationBoardProps) {
  const [copied, setCopied] = useState(false);

  const sortedMembers = [...members].sort((a, b) => a.slot_number - b.slot_number);
  const roundContributions = contributions.filter(
    (c) => c.circle_id === circle.id && c.round_number === circle.current_round
  );

  const paidCount = roundContributions.filter((c) => c.status === "success").length;
  const totalSlots = circle.max_members;
  const collectedKobo = paidCount * circle.contribution_amount_kobo;
  const targetPotKobo = totalSlots * circle.contribution_amount_kobo;
  const progressPct = totalSlots > 0 ? Math.min(100, Math.round((paidCount / totalSlots) * 100)) : 0;

  const winnerMember = sortedMembers.find(
    (m) => m.slot_number === circle.current_round
  );
  const winnerUser = winnerMember
    ? users.find((u) => u.id === winnerMember.user_id)
    : null;

  const myContribution = currentUserId
    ? roundContributions.find((c) => c.user_id === currentUserId)
    : undefined;
  const isMember = currentUserId
    ? sortedMembers.some((m) => m.user_id === currentUserId)
    : false;
  const needsToPay =
    isMember && (!myContribution || myContribution.status !== "success");

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(circle.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Header Banner */}
      <div className="bg-slate-900 p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                {getCircleTypeLabel(circle.type)}
              </span>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                Payout Round #{circle.current_round} of {circle.max_members}
              </span>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-300">
                {circle.visibility}
              </span>
            </div>
            <h3 className="mt-2 text-xl font-bold">{circle.name}</h3>
            <p className="mt-1 text-xs text-slate-400">{circle.description}</p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-300 hover:bg-slate-700 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Code: {circle.invite_code}
                </>
              )}
            </button>
            {needsToPay && onPayNow && (
              <button
                onClick={() =>
                  onPayNow(
                    circle,
                    circle.current_round,
                    myContribution?.penalty_kobo || 0
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow hover:bg-emerald-400 transition cursor-pointer"
              >
                <Wallet className="h-4 w-4" />
                Pay Round #{circle.current_round} (
                {formatNairaFromKobo(
                  circle.contribution_amount_kobo +
                    (myContribution?.penalty_kobo || 0)
                )}
                )
              </button>
            )}
          </div>
        </div>

        {/* Pot Progress Bar */}
        <div className="mt-5 rounded-xl bg-slate-950/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">
              Round #{circle.current_round} Pot Progress ({paidCount}/{totalSlots} Slots Paid)
            </span>
            <span className="font-bold text-emerald-400">
              {formatNairaFromKobo(collectedKobo)} / {formatNairaFromKobo(targetPotKobo)}
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {winnerUser && (
            <div className="mt-3 flex items-center gap-2 text-xs text-amber-300">
              <Award className="h-4 w-4 shrink-0" />
              <span>
                <strong>Current Pot Collector (Slot #{circle.current_round}):</strong>{" "}
                {winnerUser.full_name} ({winnerUser.bank_name || "Bank Pending"})
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Slots Table #1 to #N */}
      <div className="divide-y divide-slate-100">
        {Array.from({ length: circle.max_members }, (_, i) => i + 1).map(
          (slotNum) => {
            const member = sortedMembers.find((m) => m.slot_number === slotNum);
            const user = member
              ? users.find((u) => u.id === member.user_id)
              : null;
            const contrib = member
              ? roundContributions.find((c) => c.user_id === member.user_id)
              : null;

            const isCollector = slotNum === circle.current_round;
            const status = !member
              ? "open"
              : contrib?.status === "success"
              ? "paid"
              : contrib?.status === "overdue"
              ? "overdue"
              : "pending";

            return (
              <div
                key={slotNum}
                className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm ${
                  isCollector ? "bg-emerald-50/70" : "bg-white"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-bold text-xs ${
                      isCollector
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    #{slotNum}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {user ? user.full_name : "Open Slot — Waiting for Member"}
                      </span>
                      {user?.id === currentUserId && (
                        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          YOU
                        </span>
                      )}
                      {isCollector && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                          <Award className="h-3 w-3" /> Collects Pot
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {member
                        ? member.has_received_payout
                          ? "Already collected payout in an earlier round"
                          : isCollector
                          ? `Scheduled to receive ${formatNairaFromKobo(targetPotKobo)} (less ${circle.platform_fee_percent}% fee)`
                          : `Scheduled for Payout Round #${slotNum}`
                        : `Contribution: ${formatNairaFromKobo(circle.contribution_amount_kobo)}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {status === "paid" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Paid
                    </span>
                  )}
                  {status === "pending" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                      <Clock className="h-3.5 w-3.5" /> Pending
                    </span>
                  )}
                  {status === "overdue" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> Overdue
                      {contrib?.penalty_kobo
                        ? ` (+${formatNairaFromKobo(contrib.penalty_kobo)})`
                        : ""}
                    </span>
                  )}
                  {status === "open" && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                      Available
                    </span>
                  )}
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}
