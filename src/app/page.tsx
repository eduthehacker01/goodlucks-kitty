"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { formatNairaFromKobo } from "@/lib/format";
import {
  GOODLUCK_CONTACT,
  GOODYS_CASH_PLANS,
  KITTY_PACKAGES,
  REWARD_TIERS,
} from "@/lib/packages";

const FAQS = [
  {
    q: "How does Goodluck's Kitty work?",
    a: "Choose any of our savings schemes — 2027 Annual Daily (350 Days), Weekly Foodstuff (52 Weeks), 6-Month Foodstuffs (Jan 1 – June 30), End-of-Year Provision (Dec 2026 – Nov 2027), or Goody's Savings Cash Thrift — create your account, transfer directly to our official bank account, upload your receipt, and track every Naira live.",
  },
  {
    q: "I am outside Umuahia. Can I still save with you?",
    a: "Yes — location is not a barrier. We are based in Umuahia, Abia State, and serve savers across Abia, Imo, Rivers, Lagos, Abuja, and the diaspora.",
  },
  {
    q: "Can I pay for several days or weeks at once?",
    a: "Yes. From your dashboard you can pay for 1 day/week or pay ahead for multiple days, weeks, or months at once via direct bank transfer, upload your receipt, and receive an instant digital receipt once confirmed.",
  },
  {
    q: "How do I qualify for the Extra 5kg or 10kg Bag of Rice?",
    a: "This reward is exclusively for Foodstuff savers (not Cash Thrift). Share your personal referral link from your dashboard — once 5 referred friends join a Foodstuff plan and stay consistent, you earn an extra 5kg bag of rice; 10 consistent Foodstuff referrals earn an extra 10kg bag of rice!",
  },
];

type HomeTabId = "daily_annual" | "weekly_52" | "six_month" | "provision" | "goodys_cash";

const CATEGORY_TABS: { id: HomeTabId; label: string }[] = [
  { id: "daily_annual", label: "Daily Annual (350 Days)" },
  { id: "weekly_52", label: "Weekly (52 Weeks)" },
  { id: "six_month", label: "6-Month Plan" },
  { id: "provision", label: "End-of-Year Provision" },
  { id: "goodys_cash", label: "Goody's Cash Thrift" },
];

export default function HomePage() {
  const [activeCat, setActiveCat] = useState<HomeTabId>("daily_annual");
  const [selectedCalcId, setSelectedCalcId] = useState("pkg-daily-standard");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const visiblePackages = KITTY_PACKAGES.filter((p) => p.category === activeCat);
  const calcPkg =
    KITTY_PACKAGES.find((p) => p.id === selectedCalcId) || KITTY_PACKAGES[1];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF8] text-stone-900">
      <Navbar />

      {/* JANUARY 1ST SAVINGS KICK-OFF ANNOUNCEMENT BANNER */}
      <div className="bg-[#083D2C] px-4 py-2.5 text-center text-xs text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <Calendar className="h-3.5 w-3.5 text-[#E5C158] shrink-0" />
          <span>
            <strong className="text-[#E5C158]">Registration is Open Now!</strong>{" "}
            Official savings contributions kick off{" "}
            <strong className="underline decoration-[#E5C158] underline-offset-2">
              January 1st, 2027
            </strong>{" "}
            — register today to secure your slot.
          </span>
          <Link
            href="/register"
            className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#E5C158] px-2.5 py-0.5 text-[11px] font-bold text-stone-950 hover:bg-[#d8b447] transition"
          >
            Register now <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* EDITORIAL HERO */}
      <section className="border-b border-stone-200/80 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#083D2C]">
              <MapPin className="h-3.5 w-3.5 text-[#B48A2C]" />
              Umuahia, Abia State · Location is not a barrier
            </p>

            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-stone-950 sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Save small small.
              <br />
              <span className="text-[#083D2C]">Pack big foodstuff</span> &amp; cash later.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
              Goodluck&apos;s Kitty &amp; Goody&apos;s Savings offer flexible
              Daily (350 Days), Weekly (52 Weeks), 6-Month Foodstuff, End-of-Year
              Provision, and Cash Thrift plans — with live online tracking of
              every Naira you pay.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#083D2C] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#063022] transition"
              >
                Create free account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={`${GOODLUCK_CONTACT.whatsappBase}?text=${encodeURIComponent("Hello Goodluck's Kitty, I want to join")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-3.5 text-sm font-semibold text-stone-800 hover:bg-stone-50 transition"
              >
                <MessageCircle className="h-4 w-4 text-[#16A34A]" />
                Chat on WhatsApp
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-stone-100 pt-6 text-xs text-stone-500">
              <span>
                <strong className="font-bold text-stone-900">From ₦350/day</strong>{" "}
                or ₦2,200/week
              </span>
              <span>
                <strong className="font-bold text-stone-900">5 Savings Schemes</strong>{" "}
                (Foodstuff, Provision &amp; Cash)
              </span>
              <span>
                <strong className="font-bold text-stone-900">Facebook:</strong>{" "}
                {GOODLUCK_CONTACT.facebookName}
              </span>
            </div>
          </div>

          {/* INTERACTIVE PACKAGE ESTIMATOR CARD */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-stone-200 bg-[#FAFAF8] p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Quick Plan Preview
                </span>
                <span className="text-xs font-semibold text-[#083D2C]">
                  {calcPkg.cycleLabel}
                </span>
              </div>

              <div className="mt-3">
                <select
                  value={selectedCalcId}
                  onChange={(e) => setSelectedCalcId(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 focus:border-[#083D2C] focus:outline-none"
                >
                  {KITTY_PACKAGES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatNairaFromKobo(p.rateKobo).replace(".00", "")}/
                      {p.unitLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-5 flex items-baseline justify-between border-y border-stone-200 py-4">
                <div>
                  <p className="text-xs text-stone-500">Contribution</p>
                  <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-stone-950 tabular-nums">
                    {formatNairaFromKobo(calcPkg.rateKobo).replace(".00", "")}
                    <span className="text-sm font-medium text-stone-500">
                      /{calcPkg.unitLabel}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-stone-500">Package Value</p>
                  <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#083D2C] tabular-nums">
                    {formatNairaFromKobo(calcPkg.totalTargetKobo).replace(".00", "")}
                  </p>
                </div>
              </div>

              {calcPkg.altRatesNote && (
                <p className="mt-3 text-xs font-medium text-stone-600">
                  Flexible options: {calcPkg.altRatesNote}
                </p>
              )}

              <div className="mt-4">
                <p className="text-xs font-semibold text-stone-700">
                  What you pack:
                </p>
                <ul className="mt-2.5 space-y-2 text-[13px] text-stone-600">
                  {calcPkg.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#083D2C]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={`/register?package=${calcPkg.id}`}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#083D2C] py-3 text-sm font-semibold text-white hover:bg-[#063022] transition"
              >
                Start {calcPkg.name}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ALL 5 SCHEMES — CLEAN TABBED PACKAGES SECTION */}
      <section id="packages" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#B48A2C]">
                All Goodluck&apos;s Kitty &amp; Goody&apos;s Savings Plans
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-stone-950">
                Choose your contribution scheme
              </h2>
            </div>

            {/* Scheme Tabs */}
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-white p-1.5">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveCat(tab.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    activeCat === tab.id
                      ? "bg-[#083D2C] text-white"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* GOODY'S SAVINGS CASH THRIFT VIEW */}
          {activeCat === "goodys_cash" ? (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {GOODYS_CASH_PLANS.map((plan) => (
                <div
                  key={plan.plan}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-stone-950">
                        {plan.title}
                      </h3>
                      <span className="rounded-md bg-[#083D2C] px-2.5 py-1 text-[11px] font-bold text-[#E5C158]">
                        {plan.participants} Participants
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[#083D2C]">
                      {plan.regFeeLabel}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      Schedule: {plan.scheduleNote}
                    </p>

                    <div className="mt-5 divide-y divide-stone-100 border-t border-stone-100">
                      {plan.tiers.map((tier) => (
                        <div
                          key={tier.contribution}
                          className="flex items-center justify-between gap-3 py-3 text-xs"
                        >
                          <span className="text-stone-700 font-medium">
                            {tier.contribution}
                          </span>
                          <span className="shrink-0 font-extrabold text-[#083D2C] tabular-nums">
                            {tier.payout}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 space-y-2">
                    <Link
                      href={`/register?package=${
                        plan.plan === "daily"
                          ? "pkg-cash-daily-30k"
                          : plan.plan === "weekly"
                          ? "pkg-cash-weekly-50k"
                          : "pkg-cash-monthly-120k"
                      }`}
                      className="flex w-full items-center justify-center rounded-lg bg-[#083D2C] py-2.5 text-xs font-semibold text-white hover:bg-[#063022]"
                    >
                      Register for {plan.title}
                    </Link>
                    <a
                      href={`${GOODLUCK_CONTACT.whatsappBase}?text=${encodeURIComponent(`Hello, I want to join Goody's Savings ${plan.title}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center rounded-lg py-2 text-xs font-medium text-stone-600 hover:bg-stone-100"
                    >
                      Chat on WhatsApp ({GOODLUCK_CONTACT.phoneDisplay})
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className={`mt-10 grid gap-5 ${
                activeCat === "daily_annual"
                  ? "sm:grid-cols-2 lg:grid-cols-4"
                  : activeCat === "provision"
                  ? "md:grid-cols-2"
                  : "md:grid-cols-3"
              }`}
            >
              {visiblePackages.map((pkg) => {
                const featured =
                  pkg.id === "pkg-daily-standard" ||
                  pkg.id === "pkg-weekly-foodstuff" ||
                  pkg.id === "pkg-6m-classic" ||
                  pkg.id === "pkg-prov-maxi";

                return (
                  <div
                    key={pkg.id}
                    className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                      featured
                        ? "border-[#083D2C] bg-white shadow-md ring-1 ring-[#083D2C]/10"
                        : "border-stone-200 bg-white hover:border-stone-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-stone-950">
                          {pkg.name}
                        </h3>
                        {pkg.badge && (
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              featured
                                ? "bg-[#083D2C] text-[#E5C158]"
                                : "bg-stone-100 text-stone-600"
                            }`}
                          >
                            {pkg.badge}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-[11px] font-medium text-stone-500">
                        {pkg.cycleLabel}
                      </p>

                      <div className="mt-4 pb-4 border-b border-stone-100">
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-extrabold tracking-tight text-stone-950 tabular-nums">
                            {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}
                          </span>
                          <span className="text-xs font-medium text-stone-500">
                            / {pkg.unitLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#083D2C] tabular-nums">
                          Total Value: {formatNairaFromKobo(pkg.totalTargetKobo)}
                        </p>
                        {pkg.altRatesNote && (
                          <p className="mt-1 text-[11px] text-stone-500">
                            {pkg.altRatesNote}
                          </p>
                        )}
                      </div>

                      <ul className="mt-4 space-y-2 text-[13px] text-stone-600">
                        {pkg.items.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#083D2C]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 space-y-2">
                      <Link
                        href={`/register?package=${pkg.id}`}
                        className={`flex w-full items-center justify-center rounded-lg py-2.5 text-xs font-semibold transition ${
                          featured
                            ? "bg-[#083D2C] text-white hover:bg-[#063022]"
                            : "bg-stone-900 text-white hover:bg-stone-800"
                        }`}
                      >
                        Select {pkg.name}
                      </Link>
                      <a
                        href={`${GOODLUCK_CONTACT.whatsappBase}?text=${encodeURIComponent(pkg.whatsappText)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-stone-600 hover:bg-stone-100 transition"
                      >
                        Ask on WhatsApp
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-6 text-center text-xs text-stone-500">
            {GOODLUCK_CONTACT.disclaimer}
          </p>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-y border-stone-200 bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#B48A2C]">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-stone-950">
              No paperwork. Every deposit is recorded in real time.
            </h2>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                n: "01",
                title: "Pick a package",
                body: "Choose Daily (350 Days), Weekly (52 Weeks), 6-Month, Provision, or Cash Thrift.",
              },
              {
                n: "02",
                title: "Register",
                body: "Create your account online or message us on WhatsApp (09075752917).",
              },
              {
                n: "03",
                title: "Pay easily",
                body: "Deposit via Bank Transfer, Linked Debit Card, or USSD at your convenience.",
              },
              {
                n: "04",
                title: "Track live",
                body: "Sign in anytime to see your exact Naira balance, days paid, and digital receipts.",
              },
              {
                n: "05",
                title: "Pack your items",
                body: "Collect your full foodstuff, provision bundle, or cash payout — no stress!",
              },
            ].map((s) => (
              <div key={s.n} className="border-t-2 border-stone-200 pt-4">
                <span className="font-mono text-xs font-bold text-[#B48A2C]">
                  {s.n}
                </span>
                <h3 className="mt-2 text-sm font-bold text-stone-950">
                  {s.title}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-stone-600">
                  {s.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REFERRAL REWARDS */}
      <section id="rewards" className="bg-[#083D2C] py-16 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#E5C158]">
                Foodstuff Reward Plan · Foodstuff Savers Only
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
                Earn extra bags of rice when friends save for Foodstuffs
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
                Exclusively for Foodstuff contribution members (not Cash Thrift).
                Share your referral link from your Member Dashboard — referrals
                count once your friend joins a Foodstuff plan and stays consistent.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {REWARD_TIERS.map((tier) => (
                <div
                  key={tier.referralsRequired}
                  className="rounded-2xl border border-white/15 bg-white/5 p-6"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#E5C158]">
                    Refer {tier.referralsRequired} persons
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-white">
                    {tier.reward}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-emerald-100/80">
                    {tier.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-stone-950 sm:text-3xl">
            Common questions
          </h2>
          <div className="mt-8 divide-y divide-stone-200 border-y border-stone-200">
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={faq.q} className="py-4">
                  <button
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-stone-900 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-stone-400 transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="mt-3 text-sm leading-relaxed text-stone-600">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-base font-bold text-stone-950">
                Goodluck&apos;s Kitty{" "}
                <span className="font-normal text-stone-500">
                  — Save Now, Shop Later
                </span>
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {GOODLUCK_CONTACT.location} ·{" "}
                <a
                  href={GOODLUCK_CONTACT.whatsappBase}
                  className="font-semibold text-[#083D2C] hover:underline"
                >
                  <Phone className="mr-1 inline h-3 w-3" />
                  {GOODLUCK_CONTACT.phoneDisplay}
                </a>{" "}
                · Facebook: <strong>{GOODLUCK_CONTACT.facebookName}</strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <a
                href={GOODLUCK_CONTACT.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-stone-200 px-4 py-2 text-stone-700 hover:bg-stone-50"
              >
                Join WhatsApp Group
              </a>
              <Link
                href="/login"
                className="rounded-lg border border-stone-200 px-4 py-2 text-stone-700 hover:bg-stone-50"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#083D2C] px-4 py-2 text-white hover:bg-[#063022]"
              >
                Open account
              </Link>
            </div>
          </div>
          <p className="mt-8 border-t border-stone-100 pt-6 text-xs text-stone-400">
            © 2026 Goodluck&apos;s Kitty &amp; Goody&apos;s Savings, Umuahia. {GOODLUCK_CONTACT.disclaimer}
          </p>
        </div>
      </footer>
    </div>
  );
}
