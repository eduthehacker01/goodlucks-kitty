"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Gift,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useAjo } from "@/context/AjoContext";
import { formatNairaFromKobo } from "@/lib/format";
import {
  GOODLUCK_CONTACT,
  KITTY_PACKAGES,
  REWARD_TIERS,
} from "@/lib/packages";

const FAQS = [
  {
    q: "How does Goodluck's Kitty work?",
    a: "Pick any Daily (2027 Annual) or Weekly (52 Weeks) foodstuff package, create your account, and save small small via Bank Transfer or Card Payment. Every Naira you pay is tracked live on your personal dashboard until it's time to pack your full bulk foodstuff!",
  },
  {
    q: "I don't live in Umuahia — can I still join?",
    a: "Yes! Location is not a barrier. While we are based in Umuahia, Abia State, savers from Aba, Owerri, Port Harcourt, Lagos, Abuja, and even the diaspora save with us and arrange convenient pickup or delivery.",
  },
  {
    q: "Can I pay for multiple days or weeks at once?",
    a: "Yes! Inside your Member Dashboard, you can pay for 1 day/week or pay for 7, 14, or 30 days ahead at once via Paystack Card, Bank Transfer, or USSD, and immediately download a digital receipt.",
  },
  {
    q: "How do the Extra 5kg and 10kg Bag of Rice referral rewards work?",
    a: "Share your personal referral code from your Member Dashboard. When 5 people register and start saving through you, you earn an Extra 5kg Bag of Rice. Refer 10 active savers and you earn an Extra 10kg Bag of Rice!",
  },
];

export default function GoodlucksKittyLandingPage() {
  const { switchDemoRole } = useAjo();
  const router = useRouter();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const dailyPackages = KITTY_PACKAGES.filter((p) => p.frequency === "daily");
  const weeklyPackages = KITTY_PACKAGES.filter((p) => p.frequency === "weekly");

  const handleQuickDemo = (role: "member" | "admin") => {
    switchDemoRole(role);
    router.push(role === "admin" ? "/admin" : "/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f5e9] text-slate-900">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#0a4d2a] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 18% 20%, #d4af37 0%, transparent 45%), radial-gradient(circle at 82% 80%, #10b981 0%, transparent 45%)",
          }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/15 px-3.5 py-1.5 text-xs font-bold text-[#f5d67a]">
              <Sparkles className="h-3.5 w-3.5" />
              Save Now, Shop Later • 2027 Annual & 52-Week Foodstuff Kitty
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-tight">
              Save Small Small,{" "}
              <span className="text-[#f5d67a]">Chop Big Foodstuff</span> Later!
            </h1>

            <p className="mt-5 max-w-2xl text-base text-emerald-100 sm:text-lg leading-relaxed">
              Join thousands saving daily &amp; weekly for bulk foodstuff in
              Umuahia. No stress, no borrowing. Log in anytime to track every
              Naira you&apos;ve saved live on your dashboard.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#f5d67a]">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>
                {GOODLUCK_CONTACT.location} • {GOODLUCK_CONTACT.locationNote}
              </span>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#d4af37] px-6 py-3.5 text-sm font-extrabold text-[#0a4d2a] shadow-lg hover:bg-[#e5c351] transition"
              >
                Start Saving Online
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={`${GOODLUCK_CONTACT.whatsappBase}?text=${encodeURIComponent("Hello Goodluck's Kitty, I want to join")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-6 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-emerald-500 transition"
              >
                <MessageCircle className="h-4 w-4" />
                Join on WhatsApp
              </a>
              <a
                href={GOODLUCK_CONTACT.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition"
              >
                <Users className="h-4 w-4" />
                WhatsApp Group
              </a>
            </div>

            {/* Instant Interactive Portal Previews */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5 text-xs text-emerald-200">
              <span>Explore the live portals:</span>
              <button
                onClick={() => handleQuickDemo("member")}
                className="rounded-lg border border-[#f5d67a]/40 bg-emerald-950/60 px-3 py-1.5 font-bold text-[#f5d67a] hover:bg-emerald-900 transition cursor-pointer"
              >
                Member Money Tracker Demo →
              </button>
              <button
                onClick={() => handleQuickDemo("admin")}
                className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-bold text-white hover:bg-white/20 transition cursor-pointer"
              >
                Admin Payment Tracker Demo →
              </button>
            </div>
          </div>

          {/* Right: Live Member Savings Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#d4af37]/40 bg-white p-6 text-slate-900 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Live Savings Tracker
                  </span>
                  <h3 className="mt-0.5 text-lg font-extrabold text-[#0a4d2a]">
                    Standard Daily Package
                  </h3>
                </div>
                <span className="rounded-full bg-[#f5d67a] px-3 py-1 text-xs font-extrabold text-[#0a4d2a]">
                  ₦550 / day
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-[#f7f5e9] p-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Total Saved So Far
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#0a4d2a]">
                    {formatNairaFromKobo(4070000)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    2027 Annual Target
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-slate-900">
                    {formatNairaFromKobo(20075000)}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>74 / 365 Days Paid</span>
                  <span className="text-[#0a4d2a]">20.3% Complete</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full w-1/5 rounded-full bg-[#0a4d2a]" />
                </div>
              </div>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <p className="font-bold text-slate-900">
                  Your Foodstuff Pack Includes:
                </p>
                {[
                  "1 bag Rice & 1 carton Spaghetti",
                  "1 big carton Indomie",
                  "5L Veg Oil & 5L Palm Oil",
                  "Milo, Milk, Seasoning & Sugar",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold text-slate-500">
                <span className="flex items-center gap-1.5 text-[#0a4d2a]">
                  <ShieldCheck className="h-4 w-4" /> Instant Digital Receipts
                </span>
                <span>100% Trusted</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DAILY PACKAGES SECTION */}
      <section id="daily-packages" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-[#e8f0d8] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0a4d2a]">
              2027 Annual Plans • 365 Days
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0a4d2a] sm:text-4xl">
              Daily Foodstuff Packages
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Drop a small amount daily and pack full bags of rice, oils,
              cartons of Indomie &amp; provisions at the end of the cycle.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {dailyPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="flex flex-col justify-between rounded-2xl border-2 border-[#d4af37] bg-white p-6 shadow-sm hover:shadow-lg transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-extrabold text-[#0a4d2a]">
                      {pkg.name}
                    </h3>
                    {pkg.badge && (
                      <span className="rounded-full bg-[#f5d67a] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0a4d2a]">
                        {pkg.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-4">
                    <span className="text-2xl font-black text-[#0a4d2a]">
                      {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}
                    </span>
                    <span className="text-sm font-semibold text-slate-500">
                      {" "}
                      / {pkg.unitLabel}
                    </span>
                    <p className="mt-1 text-xs font-bold text-amber-700">
                      Total: {formatNairaFromKobo(pkg.totalTargetKobo)}
                    </p>
                  </div>

                  <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-700">
                    {pkg.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 space-y-2">
                  <Link
                    href={`/register?package=${pkg.id}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0a4d2a] py-2.5 text-xs font-bold text-white hover:bg-emerald-900 transition"
                  >
                    <Wallet className="h-3.5 w-3.5 text-[#f5d67a]" /> Choose{" "}
                    {pkg.name} Online
                  </Link>
                  <a
                    href={`${GOODLUCK_CONTACT.whatsappBase}?text=${encodeURIComponent(pkg.whatsappText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-bold text-[#0a4d2a] hover:bg-emerald-100 transition"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" /> Chat
                    on WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WEEKLY PACKAGES SECTION */}
      <section id="weekly-packages" className="bg-[#e8f0d8]/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-white px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0a4d2a]">
              52 Weeks Contribution Plans
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0a4d2a] sm:text-4xl">
              Weekly Foodstuff Packages
            </h2>
            <p className="mt-2 text-sm text-slate-700 sm:text-base">
              Prefer saving once a week? Choose a 52-week foodstuff plan loaded
              with rice, garri, beans, yam, stockfish, oils, and beverages.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {weeklyPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="flex flex-col justify-between rounded-2xl border-2 border-[#d4af37] bg-white p-6 shadow-sm hover:shadow-lg transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-extrabold text-[#0a4d2a]">
                      {pkg.name}
                    </h3>
                    {pkg.badge && (
                      <span className="rounded-full bg-[#f5d67a] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0a4d2a]">
                        {pkg.badge}
                      </span>
                    )}
                  </div>

                  <div className="mt-4">
                    <span className="text-2xl font-black text-[#0a4d2a]">
                      {formatNairaFromKobo(pkg.rateKobo).replace(".00", "")}
                    </span>
                    <span className="text-sm font-semibold text-slate-500">
                      {" "}
                      / week
                    </span>
                    <p className="mt-1 text-xs font-bold text-amber-700">
                      Total (52 Weeks): {formatNairaFromKobo(pkg.totalTargetKobo)}
                    </p>
                  </div>

                  <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-700">
                    {pkg.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 space-y-2">
                  <Link
                    href={`/register?package=${pkg.id}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0a4d2a] py-2.5 text-xs font-bold text-white hover:bg-emerald-900 transition"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-[#f5d67a]" /> Choose{" "}
                    {pkg.name}
                  </Link>
                  <a
                    href={`${GOODLUCK_CONTACT.whatsappBase}?text=${encodeURIComponent(pkg.whatsappText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-bold text-[#0a4d2a] hover:bg-emerald-100 transition"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" /> Chat
                    on WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REWARD / REFERRAL PLAN */}
      <section id="rewards" className="bg-[#0a4d2a] py-16 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d4af37] text-[#0a4d2a]">
              <Gift className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-3xl font-extrabold text-white">
              Referral Reward Plan
            </h2>
            <p className="mt-2 text-sm text-emerald-100">
              Invite friends, family, and neighbours to save with Goodluck&apos;s
              Kitty and earn free extra bags of rice!
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {REWARD_TIERS.map((tier) => (
              <div
                key={tier.referralsRequired}
                className="rounded-2xl border border-[#d4af37]/50 bg-white/10 p-6 backdrop-blur"
              >
                <span className="inline-block rounded-full bg-[#f5d67a] px-3 py-1 text-xs font-extrabold text-[#0a4d2a]">
                  Refer {tier.referralsRequired} Persons
                </span>
                <h3 className="mt-3 text-2xl font-extrabold text-[#f5d67a]">
                  {tier.reward}
                </h3>
                <p className="mt-2 text-sm text-emerald-100">
                  {tier.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS (5 STEPS) */}
      <section id="how-it-works" className="bg-white py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-600">
              Simple & Transparent
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-[#0a4d2a]">
              How Goodluck&apos;s Kitty Works
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                num: "01",
                title: "Choose Your Package",
                desc: "Pick any Daily (2027 Annual) or Weekly (52 Weeks) foodstuff package.",
              },
              {
                num: "02",
                title: "Register Online or WhatsApp",
                desc: "Create your account here or chat us on WhatsApp (09075752917).",
              },
              {
                num: "03",
                title: "Bank Transfer or Card",
                desc: "Pay easily via Bank Transfer, Paystack Card, or USSD.",
              },
              {
                num: "04",
                title: "Track Your Money Live",
                desc: "Log into your dashboard anytime to see your exact Naira balance & receipts.",
              },
              {
                num: "05",
                title: "Pack Your Foodstuff!",
                desc: "Collect your full bulk foodstuff package — no stress, no borrowing!",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-slate-200 bg-[#f7f5e9] p-5"
              >
                <span className="text-2xl font-black text-[#d4af37]">
                  {step.num}
                </span>
                <h3 className="mt-2 text-sm font-extrabold text-[#0a4d2a]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="rounded-xl bg-[#0a4d2a] px-6 py-3 text-sm font-bold text-white hover:bg-emerald-900 transition"
            >
              Create Account &amp; Start Saving
            </Link>
            <a
              href={GOODLUCK_CONTACT.whatsappBase}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-6 py-3 text-sm font-bold text-white hover:bg-emerald-500 transition"
            >
              <Phone className="h-4 w-4" /> Chat Us Now — {GOODLUCK_CONTACT.phoneDisplay}
            </a>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="bg-[#f7f5e9] py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-extrabold text-[#0a4d2a] sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-[#0a4d2a] hover:bg-slate-50 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0a4d2a] text-emerald-100">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
            <div>
              <h3 className="text-xl font-extrabold text-white">
                Goodluck&apos;s Kitty —{" "}
                <span className="text-[#f5d67a]">Save Now, Shop Later</span>
              </h3>
              <p className="mt-1.5 text-sm text-emerald-100">
                📍 {GOODLUCK_CONTACT.location} • 📞 {GOODLUCK_CONTACT.phoneDisplay}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#f5d67a]">
                100% Trusted • Secure Savings • Withdraw Foodstuff Anytime
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="rounded-xl border border-white/25 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/10"
              >
                Member Login
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-[#d4af37] px-5 py-2.5 text-xs font-extrabold text-[#0a4d2a] hover:bg-[#e5c351]"
              >
                Create Account
              </Link>
            </div>
          </div>
          <div className="mt-8 border-t border-emerald-800/80 pt-6 text-center text-xs text-emerald-200/80">
            © 2026 Goodluck&apos;s Kitty, Umuahia. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
