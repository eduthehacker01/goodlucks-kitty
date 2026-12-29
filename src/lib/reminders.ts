import { formatNairaFromKobo } from "@/lib/format";
import {
  getBankAccountsForCategory,
  type KittyPackage,
} from "@/lib/packages";

export interface NextDueInfo {
  dueDate: Date;
  daysUntil: number;
  isDueToday: boolean;
  scheduleLabel: string;
  countdownLabel: string;
  formattedDate: string;
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Compute the next scheduled payment date for a Goodluck's Kitty package:
 * - daily: Every day
 * - weekly: Every Saturday
 * - monthly: Every 30th (or last day of February)
 */
export function getNextDueInfo(
  pkg: KittyPackage,
  now: Date = new Date()
): NextDueInfo {
  const today = startOfLocalDay(now);
  let dueDate = new Date(today);
  let scheduleLabel = "Every Day";

  if (pkg.frequency === "weekly") {
    scheduleLabel = "Every Saturday";
    const dayOfWeek = today.getDay(); // 0 = Sun ... 6 = Sat
    const diff = (6 - dayOfWeek + 7) % 7;
    dueDate.setDate(today.getDate() + diff);
  } else if (pkg.frequency === "monthly") {
    scheduleLabel = "Every 30th of the Month";
    const year = today.getFullYear();
    const month = today.getMonth();
    const daysInThisMonth = new Date(year, month + 1, 0).getDate();
    const targetDayThisMonth = Math.min(30, daysInThisMonth);

    if (today.getDate() <= targetDayThisMonth) {
      dueDate = new Date(year, month, targetDayThisMonth);
    } else {
      const nextMonth = month + 1;
      const daysInNextMonth = new Date(year, nextMonth + 1, 0).getDate();
      dueDate = new Date(year, nextMonth, Math.min(30, daysInNextMonth));
    }
  } else {
    scheduleLabel = "Every Day";
    dueDate = new Date(today);
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysUntil = Math.max(
    0,
    Math.round((dueDate.getTime() - today.getTime()) / msPerDay)
  );
  const isDueToday = daysUntil === 0;

  const formattedDate = new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(dueDate);

  const countdownLabel = isDueToday
    ? "Due Today"
    : daysUntil === 1
    ? "Due Tomorrow"
    : `Due in ${daysUntil} days`;

  return {
    dueDate,
    daysUntil,
    isDueToday,
    scheduleLabel,
    countdownLabel,
    formattedDate,
  };
}

/**
 * Returns the set of day-of-month numbers (1..31) that are scheduled due dates
 * for the given package in a specific calendar month.
 */
export function getDueDaysInMonth(
  pkg: KittyPackage,
  year: number,
  monthIndex: number
): Set<number> {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const dueDays = new Set<number>();

  if (pkg.frequency === "daily") {
    for (let d = 1; d <= daysInMonth; d++) dueDays.add(d);
  } else if (pkg.frequency === "weekly") {
    for (let d = 1; d <= daysInMonth; d++) {
      if (new Date(year, monthIndex, d).getDay() === 6) {
        dueDays.add(d);
      }
    }
  } else {
    dueDays.add(Math.min(30, daysInMonth));
  }

  return dueDays;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatIcsLocalDateTime(d: Date, hour: number, minute: number): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(hour)}${pad2(minute)}00`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function getRruleForPackage(pkg: KittyPackage): string {
  const count = Math.max(1, pkg.durationUnits);
  if (pkg.frequency === "daily") {
    return `FREQ=DAILY;COUNT=${count}`;
  }
  if (pkg.frequency === "weekly") {
    return `FREQ=WEEKLY;BYDAY=SA;COUNT=${count}`;
  }
  return `FREQ=MONTHLY;COUNT=${count}`;
}

/**
 * Build an RFC 5545 (.ics) recurring calendar file with a 15-minute phone alarm.
 * Works natively on iPhone, Android, Samsung Calendar, Outlook, and Google Calendar.
 */
export function buildIcsContent(pkg: KittyPackage, memberName: string): string {
  const { dueDate, scheduleLabel } = getNextDueInfo(pkg);
  const amountText = formatNairaFromKobo(pkg.rateKobo).replace(".00", "");
  const accounts = getBankAccountsForCategory(pkg.category);
  const accountLines = accounts
    .map((a) => `${a.bankName}: ${a.accountNumber} (${a.accountName})`)
    .join(" | ");

  const summary = `Goodluck's Kitty Payment: ${pkg.name} (${amountText})`;
  const description = [
    `Hello ${memberName}, it's time for your ${pkg.name} contribution (${scheduleLabel}).`,
    `Amount: ${amountText}`,
    `Official Bank Account: ${accountLines}`,
    `Upload your transfer receipt at: https://goodlucks-kitty.goodluckskitty.workers.dev/dashboard`,
  ].join("\n");

  const dtStart = formatIcsLocalDateTime(dueDate, 9, 0);
  const dtEnd = formatIcsLocalDateTime(dueDate, 9, 30);
  const dtStamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const uid = `goodluckskitty-${pkg.id}-${dueDate.getTime()}@goodluckskitty.ng`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Goodluck's Kitty//Payment Reminder//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `RRULE:${getRruleForPackage(pkg)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "LOCATION:Goodluck's Kitty (https://goodlucks-kitty.goodluckskitty.workers.dev/dashboard)",
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Reminder: Pay ${amountText} for ${pkg.name}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadPaymentReminderIcs(
  pkg: KittyPackage,
  memberName: string
): void {
  const content = buildIcsContent(pkg, memberName);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `goodlucks-kitty-${pkg.id}-reminder.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Build a 1-tap Google Calendar recurring event URL for Android/Web users.
 */
export function buildGoogleCalendarUrl(
  pkg: KittyPackage,
  memberName: string
): string {
  const { dueDate, scheduleLabel } = getNextDueInfo(pkg);
  const amountText = formatNairaFromKobo(pkg.rateKobo).replace(".00", "");
  const accounts = getBankAccountsForCategory(pkg.category);
  const accountLines = accounts
    .map((a) => `${a.bankName}: ${a.accountNumber} (${a.accountName})`)
    .join(" | ");

  const start = formatIcsLocalDateTime(dueDate, 9, 0);
  const end = formatIcsLocalDateTime(dueDate, 9, 30);

  const details = [
    `Hello ${memberName}, it's time for your Goodluck's Kitty ${pkg.name} contribution (${scheduleLabel}).`,
    `Amount to Pay: ${amountText}`,
    `Official Bank Account: ${accountLines}`,
    `Upload your transfer receipt here: https://goodlucks-kitty.goodluckskitty.workers.dev/dashboard`,
  ].join("\n\n");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Goodluck's Kitty: ${pkg.name} (${amountText})`,
    dates: `${start}/${end}`,
    recur: `RRULE:${getRruleForPackage(pkg)}`,
    details,
    location: "https://goodlucks-kitty.goodluckskitty.workers.dev/dashboard",
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Normalize a Nigerian phone number into international WhatsApp format (234XXXXXXXXXX).
 */
export function formatNigerianWhatsAppPhone(phone: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("234") && digits.length >= 13) return digits;
  if (digits.startsWith("0") && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length === 10) return `234${digits}`;
  return digits;
}

/**
 * Build a 1-click WhatsApp reminder link for Admin to nudge a member with
 * their exact plan amount and official Goodluck's Kitty bank account.
 */
export function buildAdminWhatsAppReminderUrl(
  member: { full_name: string; phone: string },
  pkg?: KittyPackage | null
): string {
  const intlPhone = formatNigerianWhatsAppPhone(member.phone);
  const firstName = (member.full_name || "Valued Saver").trim().split(" ")[0];

  let message: string;
  if (pkg) {
    const amountText = formatNairaFromKobo(pkg.rateKobo).replace(".00", "");
    const { scheduleLabel } = getNextDueInfo(pkg);
    const primaryAcct = getBankAccountsForCategory(pkg.category)[0];
    message = [
      `Hello ${firstName}, friendly reminder from Goodluck's Kitty!`,
      ``,
      `Your *${pkg.name}* contribution (${scheduleLabel}) of *${amountText}* is due.`,
      ``,
      `Official Bank Details:`,
      `• Bank: *${primaryAcct.bankName}*`,
      `• Account Number: *${primaryAcct.accountNumber}*`,
      `• Account Name: *${primaryAcct.accountName}*`,
      ``,
      `After transferring, please drop your receipt screenshot on your dashboard so we can credit your balance immediately:`,
      `https://goodlucks-kitty.goodluckskitty.workers.dev/dashboard`,
      ``,
      `Thank you for saving with Goodluck's Kitty!`,
    ].join("\n");
  } else {
    message = [
      `Hello ${firstName}, friendly reminder from Goodluck's Kitty!`,
      ``,
      `Log in to your dashboard to check your savings plan and make your contribution:`,
      `https://goodlucks-kitty.goodluckskitty.workers.dev/dashboard`,
    ].join("\n");
  }

  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
}
