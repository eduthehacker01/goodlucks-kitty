# Goodluck's Kitty & Goody's Savings — Save Now, Shop Later

A full-stack Nigerian foodstuff, provision, and rotational cash thrift (Ajo/Esusu) web application built for **Goodluck's Kitty** (Umuahia, Abia State — *"Location is not a barrier"*).

- **Live Website:** https://goodlucks-kitty.vercel.app
- **Private Admin Portal:** https://goodlucks-kitty.vercel.app/admin/login
- **GitHub Repository:** https://github.com/eduthehacker01/goodlucks-kitty
- **Contact / WhatsApp:** `09075752917` · **Facebook:** `Go Od Luck`

---

## Tech Stack
- **Frontend:** Next.js 16 (App Router, TypeScript), Tailwind CSS, Lucide Icons
- **Backend & Auth:** Supabase (Authentication + PostgreSQL + Row-Level Security)
- **Hosting & CI/CD:** Vercel (connected to GitHub `main`)

---

## Supported Savings Schemes (All 5 Official Flyers)

1. **2027 Annual Daily Foodstuff (350 Days):**
   - Small (`₦350/day → ₦122,500`), Standard (`₦550/day → ₦192,500`), Premium (`₦750/day → ₦262,500`), VIP (`₦1,250/day → ₦437,500`)
2. **Weekly Foodstuff Contribution (52 Weeks) + Reward Plan:**
   - Friendly Pack (`₦2,200/wk → ₦114,400`), Foodstuff Package (`₦3,500/wk → ₦182,000`), Family Pack (`₦5,000/wk → ₦260,000`)
   - Referral Rewards: **Refer 5 = Extra 5kg Bag of Rice**, **Refer 10 = Extra 10kg Bag of Rice**
3. **6-Month Foodstuffs Contribution Scheme (Jan 1 – June 30):**
   - Starter Pack (`₦90,000` Value), Classic Pack (`₦126,000` Value), Premium Family Pack (`₦180,000` Value) — flexible Daily, Weekly, or Monthly rates
4. **End-of-Year Provision Plan (Dec 2026 – Nov 2027):**
   - Provision Pack Maxi (`₦10,000 × 12 Months = ₦120,000`), Provision Pack Medi (`₦6,000 × 12 Months = ₦72,000`)
5. **Goody's Savings — Cash Thrift (Rotational Group Savings):**
   - **Daily Plan (10 Participants · Reg `₦500`):** `₦650/day → ₦30,000`, `₦1,050/day → ₦50,000`, `₦1,350/day → ₦65,000`
   - **Weekly Plan (20 Participants · Reg `₦1,000` · Every Saturday):** `₦2,700 → ₦50,000`, `₦3,700 → ₦70,000`, `₦4,750 → ₦90,000`, `₦6,000 → ₦110,000`
   - **Monthly Plan (12 Participants · Jan–Dec · Reg `₦2,000` · Every 30th):** `₦10,500 → ₦120,000` up to `₦51,000 → ₦600,000`

---

## Core Features

### Member Portal (`/`, `/register`, `/login`, `/dashboard`)
- **2-Step Registration:** Pick Savings Type (Cash Thrift Daily/Weekly/Monthly or Foodstuff/Provision) → Pick Package.
- **Live Money Tracker Dashboard:** Total Naira saved (`₦`), target balance, progress bar per active plan, and referral rice bonus counter.
- **Live Cash Thrift Group Slot Ticket:** Displays how many participants are remaining to complete a group (e.g., *"8 people remaining to complete (2/10 joined)"*) and the member's assigned payout slot/month.
- **Direct Bank Transfer + Receipt Upload:** Automatically shows the exact official bank account for the member's plan (**Moniepoint** for Daily Thrift, **PalmPay** for Weekly Thrift, **OPay** for Monthly Thrift, **FCMB / UBA** for Foodstuffs & Provision) with 1-tap Copy and receipt screenshot upload.
- **Downloadable Digital Receipts & KYC:** Full transaction history with downloadable HTML/printable receipts and Nigerian 10-digit NUBAN profile setup.

### Separate Admin Portal (`/admin/login`, `/admin`)
- **Strictly Isolated:** Zero Admin links appear on the public site or member dashboard. Non-admin accounts are automatically blocked at `/admin/login`.
- **Collections Overview:** Total Money Collected (`₦`), Pending Bank Transfers, Registered Savers, and Active Plans.
- **Receipt Screenshot Lightbox & 1-Click Approval:** Inspect uploaded customer bank transfer screenshots right inside `/admin` and click **Confirm & Credit Member** to update their live balance.
- **Record Cash / WhatsApp Transfers:** Log offline payments paid via WhatsApp (`09075752917`) or cash directly onto any member's balance.
- **Slot Assignment & CSV Export:** Assign Cash Thrift payout slots (`#1–#10`, `#1–#20`, `#1–#12 Jan–Dec`), verify KYC, suspend/restore users, and export all payments to CSV.

---

## Project Structure
```text
src/
├── app/
│   ├── page.tsx                  # Public landing page (all 5 schemes + estimator + FAQ)
│   ├── login/page.tsx            # Member login
│   ├── register/page.tsx         # 2-step Member registration
│   ├── forgot-password/page.tsx  # Supabase password reset
│   ├── dashboard/page.tsx        # Member money tracker & live slot tickets
│   ├── admin/
│   │   ├── login/page.tsx        # Separate Admin-only login portal
│   │   └── page.tsx              # Admin payment tracker, receipt viewer & CSV export
│   └── api/
│       ├── thrift-counts/        # Live aggregate Cash Thrift participant counts
│       └── paystack/             # Ready-to-activate Paystack API & webhook routes
├── components/
│   ├── Navbar.tsx
│   ├── KittyPaymentModal.tsx     # Auto-matched bank accounts + receipt screenshot upload
│   └── ReceiptModal.tsx          # Downloadable digital receipt
├── context/AjoContext.tsx        # Live Supabase Auth + PostgreSQL state sync
├── lib/
│   ├── packages.ts               # All 5 official schemes + 5 bank accounts + slot helpers
│   ├── format.ts                 # Nigerian Naira (₦) formatting & bank codes
│   └── supabase/                 # Browser, Server, and Admin Supabase clients
└── types/database.ts             # TypeScript schema definitions
supabase/
└── migrations/001_initial_schema.sql
```

---

## Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure `.env.local`** (copy from `.env.example`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-key
   SUPABASE_SERVICE_ROLE_KEY=your-secret-key
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
3. **Run database schema:** Execute `supabase/migrations/001_initial_schema.sql` in Supabase SQL Editor.
4. **Start local dev server:**
   ```bash
   npm run dev
   ```
   - Member Portal: `http://localhost:3000`
   - Admin Portal: `http://localhost:3000/admin/login`
