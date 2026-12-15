import type { CircleType } from "@/types/database";

/**
 * Formats an amount in Kobo to Nigerian Naira (₦) with proper commas and 2 decimals.
 * Example: 5000000 -> "₦50,000.00"
 */
export function formatNairaFromKobo(amountKobo: number): string {
  const naira = (amountKobo || 0) / 100;
  return formatNaira(naira);
}

/**
 * Formats an amount in Naira to "₦50,000.00"
 */
export function formatNaira(amountNaira: number): string {
  const safe = Number.isFinite(amountNaira) ? amountNaira : 0;
  const formatted = new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));
  return `${safe < 0 ? "-" : ""}₦${formatted}`;
}

export function nairaToKobo(naira: number): number {
  return Math.round(naira * 100);
}

export function koboToNaira(kobo: number): number {
  return kobo / 100;
}

export function getCircleTypeLabel(type: CircleType): string {
  switch (type) {
    case "daily_adashe":
      return "Daily Adashe";
    case "weekly_ajo":
      return "Weekly Ajo";
    case "monthly_esusu":
      return "Monthly Esusu";
  }
}

export function getCircleFrequencyDays(type: CircleType): number {
  switch (type) {
    case "daily_adashe":
      return 1;
    case "weekly_ajo":
      return 7;
    case "monthly_esusu":
      return 30;
  }
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export function generateInviteCode(prefix = "AJO"): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${code}`;
}

export function generateTransactionRef(prefix = "AJV"): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

export interface NigerianBank {
  name: string;
  code: string;
}

export const NIGERIAN_BANKS: NigerianBank[] = [
  { name: "Access Bank", code: "044" },
  { name: "First Bank of Nigeria", code: "011" },
  { name: "Guaranty Trust Bank (GTBank)", code: "058" },
  { name: "United Bank for Africa (UBA)", code: "033" },
  { name: "Zenith Bank", code: "057" },
  { name: "Fidelity Bank", code: "070" },
  { name: "First City Monument Bank (FCMB)", code: "214" },
  { name: "Stanbic IBTC Bank", code: "221" },
  { name: "Sterling Bank", code: "232" },
  { name: "Union Bank of Nigeria", code: "032" },
  { name: "Wema Bank", code: "035" },
  { name: "Polaris Bank", code: "076" },
  { name: "Providus Bank", code: "101" },
  { name: "Kuda Microfinance Bank", code: "50211" },
  { name: "OPay Digital Services", code: "999992" },
  { name: "Moniepoint MFB", code: "50515" },
  { name: "PalmPay", code: "999991" },
];
