-- =============================================================================
-- Goodluck's Kitty — Payout Wallet & Withdrawal Requests Migration (002)
-- Run this in Supabase SQL Editor to enable live Payout Wallet & Withdrawals
-- =============================================================================

-- 1. Separate Payout / Withdrawal Wallet balance on each user
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS payout_wallet_kobo BIGINT NOT NULL DEFAULT 0;

-- 2. Payout Credits (Money Admin sends into a member's Payout/Withdrawal Dashboard)
CREATE TABLE IF NOT EXISTS public.payout_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  reason TEXT NOT NULL DEFAULT 'Savings / Cash Thrift Payout',
  credited_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Withdrawal Requests (Submitted by members to withdraw to their saved bank account)
CREATE TABLE IF NOT EXISTS public.withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  bank_name TEXT NOT NULL,
  bank_code TEXT NOT NULL DEFAULT '',
  nuban_account_number TEXT NOT NULL,
  account_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'rejected')),
  notes TEXT,
  admin_note TEXT,
  payout_proof_url TEXT,
  processed_by UUID REFERENCES public.users(id),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Enable Row-Level Security
ALTER TABLE public.payout_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawal_requests ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for payout_credits
DROP POLICY IF EXISTS "payout_credits_select_own_or_admin" ON public.payout_credits;
CREATE POLICY "payout_credits_select_own_or_admin" ON public.payout_credits
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "payout_credits_admin_insert" ON public.payout_credits;
CREATE POLICY "payout_credits_admin_insert" ON public.payout_credits
  FOR INSERT WITH CHECK (public.is_admin());

-- 6. RLS Policies for withdrawal_requests
DROP POLICY IF EXISTS "withdrawal_requests_select_own_or_admin" ON public.withdrawal_requests;
CREATE POLICY "withdrawal_requests_select_own_or_admin" ON public.withdrawal_requests
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "withdrawal_requests_member_insert" ON public.withdrawal_requests;
CREATE POLICY "withdrawal_requests_member_insert" ON public.withdrawal_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "withdrawal_requests_admin_update" ON public.withdrawal_requests;
CREATE POLICY "withdrawal_requests_admin_update" ON public.withdrawal_requests
  FOR UPDATE USING (public.is_admin());

-- 7. Grants
GRANT ALL ON public.payout_credits TO authenticated, service_role;
GRANT ALL ON public.withdrawal_requests TO authenticated, service_role;

-- Safe idempotent column addition if table already existed
ALTER TABLE public.withdrawal_requests
  ADD COLUMN IF NOT EXISTS payout_proof_url TEXT;
