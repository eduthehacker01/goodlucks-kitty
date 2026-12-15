# AjoVault.ng — Nigerian Group Contribution Platform (Ajo, Esusu & Adashe)

A production-ready Nigerian rotational savings web application built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Supabase (Auth + PostgreSQL + RLS)**, and **Paystack API** (Card, Bank Transfer, USSD, Dedicated Virtual Accounts, NUBAN Account Resolution, Webhooks, and Automated Payout Transfers).

## Features
- **Nigerian Fintech UI & Currency**: Emerald Green, Deep Navy/Slate, and White responsive layout with Nigerian Naira (`₦`) formatting (`₦50,000.00`) and clear local labels (Daily Adashe, Weekly Ajo, Monthly Esusu, Pot, Slot, Payout Round).
- **Public Landing Page (`/`)**: Hero with live rotation preview, 3-step "How It Works", Security & Trust, interactive FAQ, and instant Member/Admin demo access.
- **Auth & KYC (`/login`, `/register`, `/forgot-password`)**: Email/phone login, registration, password reset, and KYC profile setup with 10-digit NUBAN verification via Paystack.
- **Member Portal (`/dashboard`)**:
  - Personal Money Tracker (Total Contributed all-time & active, Next Contribution Due + countdown, Expected Payout Pot & Date, Total Payouts Received)
  - Dedicated Paystack Virtual Account provisioning
  - Browse public circles, join private circles by Invite Code, or create new circles
  - Live Rotation & Payout Board (`#1` to `#N`, Paid/Pending/Overdue badges, highlighted current round collector)
  - Paystack Checkout (Card, Bank Transfer, USSD) with downloadable Digital Receipts & full transaction history
- **Admin Portal (`/admin`)**:
  - Role-based access restricted to `admin` accounts
  - 6 Platform Overview KPI cards (Total Collected, Payouts Disbursed, Pending Contributions, Active Circles, Registered Users, Platform Fees Earned)
  - User & KYC Management (Verify/Reject KYC, Suspend/Restore users)
  - Circle & Slot Control (Pause/Resume/Close circles, Approve slots, Swap member slot numbers, Remove inactive members)
  - Payment & Payout Approval Center (Confirm manual bank transfers, Approve & Disburse completed pots via Paystack Transfer API)
  - Defaulter & Penalty Manager (Apply late fees & send reminders)
  - Searchable, filterable Audit Ledger with one-click **Export CSV**

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run locally (works immediately in Sandbox/Demo Mode):**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`. Use **Launch Member Demo** (`chinedu@ajovault.ng`) or **Launch Admin Demo** (`admin@ajovault.ng`).

3. **Connect Live Supabase & Paystack (Production):**
   - Copy `.env.example` to `.env.local` and fill in your Supabase and Paystack keys.
   - Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor to create all 7 tables (`users`, `kyc_verifications`, `circles`, `circle_members`, `contributions`, `payouts`, `audit_logs`) and Row-Level Security (RLS) policies.
   - Configure your Paystack Webhook URL to `https://your-domain.com/api/paystack/webhook`.
