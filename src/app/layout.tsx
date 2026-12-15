import type { Metadata } from "next";
import "./globals.css";
import { AjoProvider } from "@/context/AjoContext";

export const metadata: Metadata = {
  title: "Goodluck's Kitty — Save Now, Shop Later | Umuahia, Abia State",
  description:
    "Save small small daily or weekly and pack your full bulk foodstuff without stress or borrowing. Trusted Umuahia foodstuff savings with live money tracking, Paystack payments, and digital receipts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f7f5e9] text-slate-900 font-sans">
        <AjoProvider>{children}</AjoProvider>
      </body>
    </html>
  );
}
