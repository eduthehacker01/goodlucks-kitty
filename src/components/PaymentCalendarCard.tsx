"use client";

import { useMemo, useState } from "react";
import {
  BellRing,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
} from "lucide-react";
import { formatNairaFromKobo } from "@/lib/format";
import { KITTY_PACKAGES, type KittyPackage } from "@/lib/packages";
import {
  buildGoogleCalendarUrl,
  downloadPaymentReminderIcs,
  getDueDaysInMonth,
  getNextDueInfo,
} from "@/lib/reminders";
import type { KittyPayment, MemberSubscription } from "@/types/database";

interface PaymentCalendarCardProps {
  subscriptions: MemberSubscription[];
  payments: KittyPayment[];
  memberName: string;
  onPayClick: (sub: MemberSubscription, pkg: KittyPackage) => void;
  onNotify: (msg: string) => void;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function PaymentCalendarCard({
  subscriptions,
  payments,
  memberName,
  onPayClick,
  onNotify,
}: PaymentCalendarCardProps) {
  const [selectedSubId, setSelectedSubId] = useState<string>(
    subscriptions[0]?.id || ""
  );
  const [viewDate, setViewDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const activeSub =
    subscriptions.find((s) => s.id === selectedSubId) || subscriptions[0];
  const activePkg = activeSub
    ? KITTY_PACKAGES.find((p) => p.id === activeSub.package_id) || null
    : null;

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const dueDays = useMemo(
    () => (activePkg ? getDueDaysInMonth(activePkg, year, month) : new Set<number>()),
    [activePkg, year, month]
  );

  const paidDays = useMemo(() => {
    const set = new Set<number>();
    if (!activeSub) return set;
    for (const p of payments) {
      if (p.subscription_id !== activeSub.id) continue;
      const d = new Date(p.paid_at);
      if (d.getFullYear() === year && d.getMonth() === month) {
        set.add(d.getDate());
      }
    }
    return set;
  }, [activeSub, payments, year, month]);

  if (!activeSub || !activePkg) return null;

  const nextDue = getNextDueInfo(activePkg);
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() === month;

  const monthLabel = new Intl.DateTimeFormat("en-NG", {
    month: "long",
    year: "numeric",
  }).format(viewDate);

  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstDayOfMonth }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#083D2C]/10 text-[#083D2C]">
            <CalendarIcon className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-stone-900">
              Payment Calendar &amp; Reminders
            </h2>
            <p className="text-[11px] text-stone-500">
              {nextDue.scheduleLabel} ·{" "}
              {formatNairaFromKobo(activePkg.rateKobo).replace(".00", "")}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
            nextDue.isDueToday
              ? "bg-amber-100 text-amber-800"
              : "bg-emerald-50 text-[#083D2C]"
          }`}
        >
          {nextDue.countdownLabel}
        </span>
      </div>

      {/* Plan Switcher if member has multiple plans */}
      {subscriptions.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {subscriptions.map((sub) => {
            const p = KITTY_PACKAGES.find((x) => x.id === sub.package_id);
            if (!p) return null;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubId(sub.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  sub.id === activeSub.id
                    ? "bg-[#083D2C] text-white"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Next Payment Due Strip */}
      <div className="mt-3.5 flex items-center justify-between gap-3 rounded-xl border border-[#083D2C]/15 bg-[#FAFAF8] px-3.5 py-2.5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
            Next Scheduled Payment
          </p>
          <p className="text-xs font-bold text-stone-900">
            {nextDue.formattedDate} ·{" "}
            <span className="text-[#083D2C] tabular-nums">
              {formatNairaFromKobo(activePkg.rateKobo).replace(".00", "")}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onPayClick(activeSub, activePkg)}
          className="rounded-lg bg-[#083D2C] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#063022] cursor-pointer"
        >
          Pay now
        </button>
      </div>

      {/* Month Navigation */}
      <div className="mt-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          className="rounded-md p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-bold text-stone-800">{monthLabel}</span>
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          className="rounded-md p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-stone-400">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
        {calendarCells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-7" />;
          }
          const isToday = isCurrentMonth && day === today.getDate();
          const isPaid = paidDays.has(day);
          const isDue = dueDays.has(day);

          let cellClass = "text-stone-600";
          if (isPaid) {
            cellClass = "bg-[#083D2C] font-bold text-white";
          } else if (isDue && activePkg.frequency !== "daily") {
            cellClass =
              "bg-amber-50 font-bold text-amber-800 border border-amber-300";
          } else if (isDue) {
            cellClass = "bg-stone-50 text-stone-700";
          }

          return (
            <div
              key={day}
              title={
                isPaid
                  ? "Payment recorded"
                  : isDue
                  ? `Scheduled ${activePkg.frequency} contribution`
                  : undefined
              }
              className={`flex h-7 items-center justify-center rounded-md tabular-nums ${cellClass} ${
                isToday ? "ring-2 ring-[#B48A2C] ring-offset-1 font-extrabold" : ""
              }`}
            >
              {day}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-stone-100 pt-2.5 text-[10px] text-stone-500">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#083D2C]" /> Paid
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border border-amber-300 bg-amber-50" />{" "}
          Due Date
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm ring-2 ring-[#B48A2C]" /> Today
        </span>
      </div>

      {/* 1-Tap Phone Calendar Alarm Actions */}
      <div className="mt-4 rounded-xl bg-[#083D2C]/5 p-3">
        <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#083D2C]">
          <BellRing className="h-3.5 w-3.5" /> Never miss a payment
        </p>
        <p className="mt-0.5 text-[11px] text-stone-600">
          Add an automatic recurring alarm to your phone with your exact amount &amp; bank details.
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              downloadPaymentReminderIcs(activePkg, memberName);
              onNotify("Calendar reminder downloaded — open it to set your phone alarm!");
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#083D2C] px-2.5 py-2 text-[11px] font-semibold text-white hover:bg-[#063022] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Phone Calendar
          </button>
          <a
            href={buildGoogleCalendarUrl(activePkg, memberName)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-[11px] font-semibold text-stone-800 hover:bg-stone-50"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Google Calendar
          </a>
        </div>
      </div>
    </div>
  );
}
