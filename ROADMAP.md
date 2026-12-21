# Goodluck's Kitty & Goody's Savings — Product Roadmap

This roadmap outlines what is **live today** and the recommended next phases to grow Goodluck's Kitty into a high-trust, automated Nigerian savings platform.

---

## Phase 1 — Core Platform Launch (Completed ✅)
- [x] **Official Brand & All 5 Flyers Live:** Daily Annual Foodstuff (350 Days), Weekly Foodstuff (52 Weeks), 6-Month Foodstuffs (Jan 1 – June 30), End-of-Year Provision (12 Months), and Goody's Cash Thrift (Daily 10 / Weekly 20 / Monthly 12).
- [x] **Full Mobile Responsiveness:** Clean fintech UI across phones, tablets, and desktops.
- [x] **Live Supabase Auth & PostgreSQL:** Real user registration, login, logout, password reset, and Row-Level Security (RLS).
- [x] **Member Money Tracker (`/dashboard`):** Live Naira (`₦`) saved vs. target balance, package progress bars, downloadable digital receipts, and referral rice bonus tracker.
- [x] **Live Cash Thrift Group Slot Tickets:** Displays remaining participants needed to complete each Cash Thrift group (`X/10`, `X/20`, `X/12`) and assigned payout slot/month.
- [x] **Official Bank Accounts Auto-Matched by Plan:** Moniepoint (Daily Thrift), PalmPay (Weekly Thrift), OPay (Monthly Thrift), FCMB & UBA (Foodstuffs/Provision).
- [x] **Receipt Screenshot Upload & Admin Lightbox:** Members drop/upload bank transfer screenshots; Admin inspects and confirms with 1 click.
- [x] **Separate Private Admin Portal (`/admin/login` → `/admin`):** Dedicated Admin-only login, pending transfers queue, offline WhatsApp/cash payment recorder, slot assignment, KYC review, and CSV export.
- [x] **Production Deployment:** Pushed to GitHub (`main`) and deployed live on Vercel (`https://goodlucks-kitty.vercel.app`).

---

## Phase 2 — Custom Domain & Business Trust (Next 1–2 Weeks)
- [ ] **Custom Domain + Cloudflare Proxy:** Connect a branded Nigerian domain (e.g., `goodluckskitty.com.ng` or `goodluckskitty.com`) via Cloudflare so Nigerian ISPs (MTN/Airtel/Glo) load the site reliably with zero `vercel.app` timeouts.
- [ ] **Official Flyers Gallery:** Add a swipeable gallery of the 5 original promotional flyers on the homepage for visitors who want to save/share them on WhatsApp Status.
- [ ] **Cash Thrift Cycle Batches (Group #1, Group #2, etc.):** Automatically open "Batch #2" once Batch #1 hits 10/10, 20/20, or 12/12 participants, so unlimited groups can run in parallel.
- [ ] **Admin Bank Account Settings UI:** Allow Admin to update or add bank account numbers directly inside `/admin` without touching code.

---

## Phase 3 — Notifications & Member Retention (Month 2)
- [ ] **Automated WhatsApp / SMS Reminders:** Remind members automatically on Saturday mornings (Weekly Thrift), the 28th–30th (Monthly Thrift), and when Admin confirms their receipt.
- [ ] **Referral Tracking Automation:** Auto-credit a member's `referrals_count` when a new saver enters their referral code (`GLK-XXXX`) during `/register`, and notify Admin when a member unlocks an Extra 5kg or 10kg Bag of Rice.
- [ ] **Foodstuff Collection & Delivery Tracker:** Let members select **Umuahia Pickup** or **Interstate Delivery** when their cycle completes, and let Admin mark orders as *Packed* / *Delivered*.
- [ ] **Registration Fee Tracking:** Dedicated checkbox in Admin to mark each Cash Thrift member's registration fee (`₦500` / `₦1,000` / `₦2,000`) as Paid.

---

## Phase 4 — Automated Payments & Scale (Month 3+)
- [ ] **Business Paystack / Monnify Activation:** Once Goodluck's Kitty registers a business Paystack/Monnify merchant account, activate the pre-built `/api/paystack/*` routes for instant webhook-verified card payments, dedicated virtual accounts, and automated NUBAN payouts.
- [ ] **Progressive Web App (PWA):** Enable "Add to Home Screen" so Umuahia & diaspora savers can open Goodluck's Kitty like a native Android/iOS app.
- [ ] **Monthly Financial Statements:** Auto-generated PDF monthly summaries for Admin and year-end savings statements for members.
