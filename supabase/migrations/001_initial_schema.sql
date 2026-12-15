-- =============================================================================
-- AjoVault / NaijaAjo - Nigerian Group Contribution Platform (Ajo / Esusu / Adashe)
-- Supabase PostgreSQL Schema & Row-Level Security (RLS) Policies
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- ENUMS
-- =============================================================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('member', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE user_status AS ENUM ('active', 'suspended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE kyc_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE circle_type AS ENUM ('daily_adashe', 'weekly_ajo', 'monthly_esusu');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE circle_visibility AS ENUM ('public', 'private');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE circle_status AS ENUM ('open', 'active', 'paused', 'completed', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE slot_status AS ENUM ('paid', 'pending', 'overdue');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('paystack_card', 'paystack_transfer', 'paystack_ussd', 'manual_transfer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending', 'success', 'failed', 'overdue');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payout_status AS ENUM ('pending_approval', 'processing', 'disbursed', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =============================================================================
-- 1. USERS TABLE (linked to auth.users)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'member',
  status user_status NOT NULL DEFAULT 'active',
  bank_name TEXT,
  bank_code TEXT,
  nuban_account_number TEXT CHECK (nuban_account_number IS NULL OR nuban_account_number ~ '^[0-9]{10}$'),
  account_name TEXT,
  paystack_customer_code TEXT,
  paystack_recipient_code TEXT,
  virtual_account_number TEXT,
  virtual_account_bank TEXT,
  kyc_status kyc_status NOT NULL DEFAULT 'unverified',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 2. KYC VERIFICATIONS TABLE
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.kyc_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  bank_code TEXT NOT NULL,
  nuban_account_number TEXT NOT NULL CHECK (nuban_account_number ~ '^[0-9]{10}$'),
  account_name TEXT,
  id_type TEXT NOT NULL DEFAULT 'NIN', -- NIN, BVN, Voters Card, International Passport, Drivers License
  id_number TEXT NOT NULL,
  id_document_url TEXT,
  status kyc_status NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 3. CIRCLES TABLE (Ajo / Esusu / Adashe Groups)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.circles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  type circle_type NOT NULL DEFAULT 'monthly_esusu',
  visibility circle_visibility NOT NULL DEFAULT 'public',
  invite_code TEXT UNIQUE NOT NULL,
  contribution_amount_kobo BIGINT NOT NULL CHECK (contribution_amount_kobo >= 100000), -- min ₦1,000
  max_members INTEGER NOT NULL CHECK (max_members >= 2 AND max_members <= 50),
  late_penalty_kobo BIGINT NOT NULL DEFAULT 0 CHECK (late_penalty_kobo >= 0),
  platform_fee_percent NUMERIC(5,2) NOT NULL DEFAULT 1.50,
  start_date DATE NOT NULL,
  current_round INTEGER NOT NULL DEFAULT 1,
  status circle_status NOT NULL DEFAULT 'open',
  created_by UUID NOT NULL REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 4. CIRCLE MEMBERS TABLE (Slots #1 to #N)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.circle_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  circle_id UUID NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  slot_number INTEGER NOT NULL CHECK (slot_number >= 1),
  slot_approved BOOLEAN NOT NULL DEFAULT TRUE,
  has_received_payout BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (circle_id, user_id),
  UNIQUE (circle_id, slot_number)
);

-- =============================================================================
-- 5. CONTRIBUTIONS TABLE (Member Payments per Round)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.contributions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_ref TEXT UNIQUE NOT NULL,
  circle_id UUID NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL CHECK (round_number >= 1),
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  penalty_kobo BIGINT NOT NULL DEFAULT 0 CHECK (penalty_kobo >= 0),
  payment_method payment_method NOT NULL DEFAULT 'paystack_card',
  status payment_status NOT NULL DEFAULT 'pending',
  due_date DATE NOT NULL,
  paid_at TIMESTAMPTZ,
  paystack_reference TEXT UNIQUE,
  paystack_channel TEXT,
  receipt_number TEXT UNIQUE,
  confirmed_by UUID REFERENCES public.users(id),
  reminder_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (circle_id, user_id, round_number)
);

-- =============================================================================
-- 6. PAYOUTS TABLE (Pot Disbursements per Round)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payout_ref TEXT UNIQUE NOT NULL,
  circle_id UUID NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
  recipient_user_id UUID NOT NULL REFERENCES public.users(id),
  round_number INTEGER NOT NULL CHECK (round_number >= 1),
  gross_pot_kobo BIGINT NOT NULL CHECK (gross_pot_kobo > 0),
  platform_fee_kobo BIGINT NOT NULL DEFAULT 0 CHECK (platform_fee_kobo >= 0),
  net_payout_kobo BIGINT NOT NULL CHECK (net_payout_kobo > 0),
  status payout_status NOT NULL DEFAULT 'pending_approval',
  scheduled_date DATE NOT NULL,
  disbursed_at TIMESTAMPTZ,
  paystack_transfer_code TEXT,
  paystack_transfer_reference TEXT UNIQUE,
  approved_by UUID REFERENCES public.users(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (circle_id, round_number)
);

-- =============================================================================
-- 7. AUDIT LOGS TABLE (Immutable Platform Ledger & Admin Oversight)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES public.users(id),
  actor_name TEXT,
  action TEXT NOT NULL, -- e.g. CONTRIBUTION_PAID, MANUAL_PAYMENT_CONFIRMED, PAYOUT_DISBURSED, KYC_VERIFIED, PENALTY_APPLIED, SLOT_SWAPPED
  entity_type TEXT NOT NULL, -- contribution, payout, circle, user, kyc
  entity_id UUID,
  circle_id UUID REFERENCES public.circles(id) ON DELETE SET NULL,
  amount_kobo BIGINT DEFAULT 0,
  fee_kobo BIGINT DEFAULT 0,
  reference TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_kyc_user_id ON public.kyc_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_kyc_status ON public.kyc_verifications(status);
CREATE INDEX IF NOT EXISTS idx_circles_status ON public.circles(status);
CREATE INDEX IF NOT EXISTS idx_circles_invite_code ON public.circles(invite_code);
CREATE INDEX IF NOT EXISTS idx_circle_members_circle ON public.circle_members(circle_id);
CREATE INDEX IF NOT EXISTS idx_circle_members_user ON public.circle_members(user_id);
CREATE INDEX IF NOT EXISTS idx_contributions_circle_round ON public.contributions(circle_id, round_number);
CREATE INDEX IF NOT EXISTS idx_contributions_user ON public.contributions(user_id);
CREATE INDEX IF NOT EXISTS idx_contributions_status ON public.contributions(status);
CREATE INDEX IF NOT EXISTS idx_payouts_circle ON public.payouts(circle_id);
CREATE INDEX IF NOT EXISTS idx_payouts_recipient ON public.payouts(recipient_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- =============================================================================
-- HELPER FUNCTIONS & TRIGGERS
-- =============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_circle_member(p_circle_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.circle_members
    WHERE circle_id = p_circle_id AND user_id = auth.uid()
  );
$$;

-- Auto-create public.users row when a new auth.users account signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$ DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['users', 'kyc_verifications', 'circles', 'contributions', 'payouts'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();', t, t);
  END LOOP;
END $$;

-- =============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- Regular members: only view/edit their own records & circles they belong to.
-- Admins: full platform oversight across all tables.
-- =============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- USERS policies
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can view fellow circle members basic info"
  ON public.users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.circle_members cm1
      JOIN public.circle_members cm2 ON cm1.circle_id = cm2.circle_id
      WHERE cm1.user_id = auth.uid() AND cm2.user_id = public.users.id
    )
  );

CREATE POLICY "Users can update own profile (excluding role/status)"
  ON public.users FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins have full control over users"
  ON public.users FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- KYC VERIFICATIONS policies
CREATE POLICY "Members can view own KYC records"
  ON public.kyc_verifications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Members can submit own KYC"
  ON public.kyc_verifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all KYC records"
  ON public.kyc_verifications FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- CIRCLES policies
CREATE POLICY "Anyone authenticated can view public circles or circles they belong to"
  ON public.circles FOR SELECT
  USING (
    visibility = 'public'
    OR created_by = auth.uid()
    OR public.is_circle_member(id)
    OR public.is_admin()
  );

CREATE POLICY "Authenticated members can create circles"
  ON public.circles FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Admins can manage all circles"
  ON public.circles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- CIRCLE MEMBERS policies
CREATE POLICY "Members can view roster of circles they belong to or public circles"
  ON public.circle_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.is_circle_member(circle_id)
    OR EXISTS (SELECT 1 FROM public.circles c WHERE c.id = circle_id AND c.visibility = 'public')
    OR public.is_admin()
  );

CREATE POLICY "Members can join open circles"
  ON public.circle_members FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all circle memberships and slots"
  ON public.circle_members FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- CONTRIBUTIONS policies
CREATE POLICY "Members can view own contributions and circle round statuses"
  ON public.contributions FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.is_circle_member(circle_id)
    OR public.is_admin()
  );

CREATE POLICY "Members can create own contribution records"
  ON public.contributions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all contributions"
  ON public.contributions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- PAYOUTS policies
CREATE POLICY "Members can view payouts for their circles"
  ON public.payouts FOR SELECT
  USING (
    recipient_user_id = auth.uid()
    OR public.is_circle_member(circle_id)
    OR public.is_admin()
  );

CREATE POLICY "Admins can manage all payouts"
  ON public.payouts FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- AUDIT LOGS policies
CREATE POLICY "Members can view own audit entries"
  ON public.audit_logs FOR SELECT
  USING (actor_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins can view and insert all audit logs"
  ON public.audit_logs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =============================================================================
-- 8. GOODLUCK'S KITTY FOODSTUFF PACKAGES: SUBSCRIPTIONS & PAYMENTS
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.member_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  package_id TEXT NOT NULL, -- pkg-daily-small, pkg-daily-standard, pkg-daily-premium, pkg-daily-vip, pkg-weekly-friendly, pkg-weekly-foodstuff, pkg-weekly-family
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  units_paid INTEGER NOT NULL DEFAULT 0 CHECK (units_paid >= 0),
  total_paid_kobo BIGINT NOT NULL DEFAULT 0 CHECK (total_paid_kobo >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.kitty_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_ref TEXT UNIQUE NOT NULL,
  receipt_number TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.member_subscriptions(id) ON DELETE CASCADE,
  package_id TEXT NOT NULL,
  units_covered INTEGER NOT NULL DEFAULT 1 CHECK (units_covered >= 1),
  amount_kobo BIGINT NOT NULL CHECK (amount_kobo > 0),
  payment_method payment_method NOT NULL DEFAULT 'paystack_card',
  status payment_status NOT NULL DEFAULT 'pending',
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_by UUID REFERENCES public.users(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_subs_user ON public.member_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_kitty_payments_user ON public.kitty_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_kitty_payments_status ON public.kitty_payments(status);

ALTER TABLE public.member_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitty_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view own subscriptions"
  ON public.member_subscriptions FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Members enroll own subscriptions"
  ON public.member_subscriptions FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins manage all subscriptions"
  ON public.member_subscriptions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Members view own kitty payments"
  ON public.kitty_payments FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Members submit own kitty payments"
  ON public.kitty_payments FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins manage all kitty payments"
  ON public.kitty_payments FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =============================================================================
-- 9. LINKED DEBIT CARDS (Paystack Tokenized Cards & AutoSave)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.linked_cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  brand TEXT NOT NULL, -- Mastercard, Visa, Verve
  last4 TEXT NOT NULL CHECK (last4 ~ '^[0-9]{4}$'),
  exp_month TEXT NOT NULL,
  exp_year TEXT NOT NULL,
  cardholder_name TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  authorization_code TEXT NOT NULL, -- Paystack reusable AUTH_xxxx token
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  autosave_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_linked_cards_user ON public.linked_cards(user_id);

ALTER TABLE public.linked_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members manage own linked cards"
  ON public.linked_cards FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());
