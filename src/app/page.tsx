"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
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
  KITTY_PACKAGES,
  REWARD_TIERS,
  type PackageFrequency,
} from "@/lib/packages";

const FAQS = [
  {
    q: "How does Goodluck's Kitty work?",
    a: "Choose any Daily (2027 Annual) or Weekly (52 Weeks) foodstuff package, create your account, and pay small small via Bank Transfer or Card. Your dashboard tracks every Naira you pay until collection day.",
  },
  {
    q: "I am outside Umuahia. Can I still save with you?",
    a: "Yes — location is not a barrier. We are based in Umuahia, Abia State, and serve savers across Abia, Imo, Rivers, Lagos, Abuja, and the diaspora.",
  },
  {
    q: "Can I pay for several days or weeks at once?",
    a: "Yes. From your dashboard you can pay for 1 day/week or clear 7, 14, or 30 days ahead at once via Paystack Card, Bank Transfer, or USSD, with an instant digital receipt.",
  },
  {
    q: "How do I qualify for the Extra 5kg or 10kg Bag of Rice?",
    a: "Share your personal referral code from your dashboard. When 5 people join and save through you, you get an Extra 5kg Bag of Rice. At 10 referrals, you earn an Extra 10kg Bag of Rice.",
  },
];

export default function HomePage() {
  const [freqTab, setFreqTab] = useState<PackageFrequency>("daily");
  const [selectedCalcId, setSelectedCalcId] = useState("pkg-daily-standard");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const visiblePackages = KITTY_PACKAGES.filter((p) => p.frequency === freqTab);
  const calcPkg =
    KITTY_PACKAGES.find((p) => p.id === selectedCalcId) || KITTY_PACKAGES[1];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF8] text-stone-900">
      <Navbar />

      {/* EDITORIAL HERO */}
      <section className="border-b border-stone-200/80 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#083D2C]">
              <MapPin className="h-3.5 w-3.5 text-[#B48A2C]" />
              Umuahia, Abia State · Location is not a barrier
            </p>

            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-stone-950 sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
              Save small small.
              <br />
              <span className="text-[#083D2C]">Pack big foodstuff</span> later.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
              Goodluck&apos;s Kitty helps families and individuals save daily or
              weekly toward bulk bags of rice, oils, noodles, and household
              provisions — with zero borrowing and live online tracking of every
              Naira you pay.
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
                <strong className="font-bold text-stone-900">Bank Transfer &amp; Card</strong>{" "}
                supported
              </span>
              <span>
                <strong className="font-bold text-stone-900">Instant receipts</strong>{" "}
                on every deposit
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
                <label className="sr-only">Choose a package</label>
                <select
                  value={selectedCalcId}
                  onChange={(e) => setSelectedCalcId(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-stone-900 focus:border-[#083D2C] focus:outline-none"
                >
                  {KITTY_PACKAGES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatNairaFromKobo(p.rateKobo).replace(".00", "")}/
                      {p.unitLabel} ({p.frequency === "daily" ? "Daily" : "Weekly"})
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-5 flex items-baseline justify-between border-y border-stone-200 py-4">
                <div>
                  <p className="text-xs text-stone-500">You save</p>
                  <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-stone-950 tabular-nums">
                    {formatNairaFromKobo(calcPkg.rateKobo).replace(".00", "")}
                    <span className="text-sm font-medium text-stone-500">
                      /{calcPkg.unitLabel}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-stone-500">Total foodstuff value</p>
                  <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#083D2C] tabular-nums">
                    {formatNairaFromKobo(calcPkg.totalTargetKobo).replace(".00", "")}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold text-stone-700">
                  What you pack at maturity:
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
                Start {calcPkg.name} plan
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN TABBED PACKAGES SECTION */}
      <section id="packages" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#B48A2C]">
                2027 Foodstuff Plans
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-stone-950">
                Choose a savings schedule that fits your pocket
              </h2>
            </div>

            {/* Clean Segmented Control */}
            <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
              <button
                onClick={() => setFreqTab("daily")}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  freqTab === "daily"
                    ? "bg-[#083D2C] text-white"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Daily (2027 Annual)
              </button>
              <button
                onClick={() => setFreqTab("weekly")}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  freqTab === "weekly"
                    ? "bg-[#083D2C] text-white"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                Weekly (52 Weeks)
              </button>
            </div>
          </div>

          <div
            className={`mt-10 grid gap-5 ${
              freqTab === "daily"
                ? "sm:grid-cols-2 lg:grid-cols-4"
                : "md:grid-cols-3"
            }`}
          >
            {visiblePackages.map((pkg) => {
              const featured = pkg.id === "pkg-daily-standard" || pkg.id === "pkg-weekly-foodstuff";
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
                      <h3 className="text-lg font-bold text-stone-950">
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

                    <div className="mt-4 pb-4 border-b border-stone-100">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold tracking-tight text-stone-950 tabular-nums">
                          {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}
                        </span>
                        <span className="text-xs font-medium text-stone-500">
                          / {pkg.unitLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-stone-500 tabular-nums">
                        Total: {formatNairaFromKobo(pkg.totalTargetKobo)}
                      </p>
                    </div>

                    <ul className="mt-4 space-y-2.5 text-[13px] text-stone-600">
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
        </div>
      </section>

      {/* HOW IT WORKS — CLEAN HORIZONTAL LIST */}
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
                body: "Choose any Daily (2027 Annual) or Weekly (52 Weeks) foodstuff bundle.",
              },
              {
                n: "02",
                title: "Register",
                body: "Create your account online or message us on WhatsApp (09075752917).",
              },
              {
                n: "03",
                title: "Pay easily",
                body: "Deposit via Bank Transfer, Debit Card, or USSD whenever you're ready.",
              },
              {
                n: "04",
                title: "Track live",
                body: "Sign in anytime to see your exact Naira balance, days paid, and receipts.",
              },
              {
                n: "05",
                title: "Pack your foodstuff",
                body: "Collect your complete foodstuff bundle — no stress, no borrowing.",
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

      {/* REFERRAL REWARDS — REFINED DARK GREEN BAND */}
      <section id="rewards" className="bg-[#083D2C] py-16 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#E5C158]">
                Referral Reward Plan
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
                Earn extra bags of rice when friends save with you
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
                Your account comes with a personal referral code. Track your
                referrals directly from your Member Dashboard.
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
                </a>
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
            © 2026 Goodluck&apos;s Kitty, Umuahia. 100% Trusted · Secure Savings · Withdraw Foodstuff Anytime.
          </p>
        </div>
      </footer>
    </div>
  );
}
