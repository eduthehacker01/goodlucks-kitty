"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, LogOut, ArrowUpRight } from "lucide-react";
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
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#083D2C] text-sm font-black tracking-tighter text-[#E5C158]">
            GK
          </div>
          <div className="leading-tight">
            <span className="block text-[15px] font-bold tracking-tight text-stone-900">
              Goodluck&apos;s Kitty
            </span>
            <span className="block text-[11px] font-medium text-stone-500">
              Save Now, Shop Later
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 text-[13px] font-medium text-stone-600 md:flex">
          <a href="/#packages" className="hover:text-stone-950 transition">
            Packages
          </a>
          <a href="/#how-it-works" className="hover:text-stone-950 transition">
            How it works
          </a>
          <a href="/#rewards" className="hover:text-stone-950 transition">
            Rice Rewards
          </a>
          <a href="/#faq" className="hover:text-stone-950 transition">
            FAQ
          </a>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {currentUser ? (
            <>
              <Link
                href={currentUser.role === "admin" ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#083D2C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#063022] transition"
              >
                {currentUser.role === "admin" ? "Admin Console" : "My Account"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium text-stone-600 hover:bg-stone-100 transition cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" /> Log out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3.5 py-2 text-[13px] font-semibold text-stone-700 hover:bg-stone-100 transition"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#083D2C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#063022] transition"
              >
                Open free account
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-stone-700 hover:bg-stone-100 md:hidden cursor-pointer"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium text-stone-700">
            <a href="/#packages" onClick={() => setMobileOpen(false)} className="py-1">
              Packages
            </a>
            <a href="/#how-it-works" onClick={() => setMobileOpen(false)} className="py-1">
              How it works
            </a>
            <a href="/#rewards" onClick={() => setMobileOpen(false)} className="py-1">
              Rice Rewards
            </a>
            <a href="/#faq" onClick={() => setMobileOpen(false)} className="py-1">
              FAQ
            </a>
            <div className="mt-2 flex flex-col gap-2 border-t border-stone-100 pt-3">
              {currentUser ? (
                <>
                  <Link
                    href={currentUser.role === "admin" ? "/admin" : "/dashboard"}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-[#083D2C] px-4 py-2.5 text-center font-semibold text-white"
                  >
                    {currentUser.role === "admin" ? "Admin Console" : "My Account"}
                  </Link>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="rounded-lg border border-stone-200 px-4 py-2.5 text-center font-medium text-stone-700"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-stone-200 px-4 py-2.5 text-center font-semibold text-stone-700"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-[#083D2C] px-4 py-2.5 text-center font-semibold text-white"
                  >
                    Open free account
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
