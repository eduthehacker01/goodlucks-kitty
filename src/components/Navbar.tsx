"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Menu,
  X,
  LayoutDashboard,
  ShieldAlert,
  LogOut,
  ShoppingBag,
} from "lucide-react";
import { useAjo } from "@/context/AjoContext";
import { useRouter } from "next/navigation";

export function Navbar() {
  const { currentUser, logout } = useAjo();
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-900/15 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a4d2a] text-[#f5d67a] shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-[#0a4d2a]">
              Goodluck&apos;s Kitty
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-600">
              Save Now, Shop Later • Umuahia
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-700 md:flex">
          <a href="/#daily-packages" className="hover:text-[#0a4d2a] transition">
            Daily Packages
          </a>
          <a href="/#weekly-packages" className="hover:text-[#0a4d2a] transition">
            Weekly Packages
          </a>
          <a href="/#rewards" className="hover:text-[#0a4d2a] transition">
            Rewards
          </a>
          <a href="/#how-it-works" className="hover:text-[#0a4d2a] transition">
            How It Works
          </a>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {currentUser ? (
            <>
              <Link
                href={currentUser.role === "admin" ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0a4d2a] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-900 transition"
              >
                {currentUser.role === "admin" ? (
                  <>
                    <ShieldAlert className="h-4 w-4 text-[#f5d67a]" /> Admin Portal
                  </>
                ) : (
                  <>
                    <LayoutDashboard className="h-4 w-4 text-[#f5d67a]" /> My Dashboard
                  </>
                )}
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-[#0a4d2a] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-900 transition"
              >
                Create Account
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden cursor-pointer"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-semibold text-slate-700">
            <a href="/#daily-packages" onClick={() => setMobileOpen(false)} className="py-1">
              Daily Packages
            </a>
            <a href="/#weekly-packages" onClick={() => setMobileOpen(false)} className="py-1">
              Weekly Packages
            </a>
            <a href="/#rewards" onClick={() => setMobileOpen(false)} className="py-1">
              Reward Plan
            </a>
            <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="py-1">
              How It Works
            </a>
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
              {currentUser ? (
                <>
                  <Link
                    href={currentUser.role === "admin" ? "/admin" : "/dashboard"}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-[#0a4d2a] px-4 py-2.5 text-center font-bold text-white"
                  >
                    Open {currentUser.role === "admin" ? "Admin" : "Member"} Portal
                  </Link>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-center font-semibold text-slate-700"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-center font-bold text-slate-700"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-[#0a4d2a] px-4 py-2.5 text-center font-bold text-white"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
