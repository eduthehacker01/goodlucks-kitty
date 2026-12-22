-- =============================================================================
-- Goodluck's Kitty — Production Security Hardening Migration (004)
-- Protects financial balances, admin roles, referrals, and payment statuses
-- =============================================================================

-- 1. Trigger to prevent non-admins from tampering with sensitive columns on public.users
--    (role, status, referrals_count, referral_status, kyc_status, or increasing payout_wallet_kobo)
CREATE OR REPLACE FUNCTION public.protect_user_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Allow admins and service_role (where auth.uid() is NULL) full control
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Only administrators can change user roles.';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Only administrators can change account status.';
  END IF;

  IF NEW.referrals_count IS DISTINCT FROM OLD.referrals_count THEN
    RAISE EXCEPTION 'Only administrators can update referral counts.';
  END IF;

  IF NEW.referral_status IS DISTINCT FROM OLD.referral_status THEN
    RAISE EXCEPTION 'Only administrators can approve referrals.';
  END IF;

  IF NEW.kyc_status IS DISTINCT FROM OLD.kyc_status AND NEW.kyc_status = 'verified' THEN
    RAISE EXCEPTION 'Only administrators can verify KYC.';
  END IF;

  -- Members may only DECREASE their own payout_wallet_kobo (when requesting a withdrawal),
  -- NEVER increase it or make it negative.
  IF NEW.payout_wallet_kobo > OLD.payout_wallet_kobo OR NEW.payout_wallet_kobo < 0 THEN
    RAISE EXCEPTION 'Invalid payout wallet update.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_user_sensitive_columns ON public.users;
CREATE TRIGGER trg_protect_user_sensitive_columns
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_user_sensitive_columns();

-- 2. Tighten member INSERT policies so members cannot self-approve payments or fake balances
DROP POLICY IF EXISTS "Members submit own kitty payments" ON public.kitty_payments;
CREATE POLICY "Members submit own kitty payments"
  ON public.kitty_payments FOR INSERT
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS "Members enroll own subscriptions" ON public.member_subscriptions;
CREATE POLICY "Members enroll own subscriptions"
  ON public.member_subscriptions FOR INSERT
  WITH CHECK (user_id = auth.uid() AND units_paid = 0 AND total_paid_kobo = 0);

DROP POLICY IF EXISTS "withdrawal_requests_member_insert" ON public.withdrawal_requests;
CREATE POLICY "withdrawal_requests_member_insert"
  ON public.withdrawal_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- 3. Allow authenticated members to log their own audit trail entries safely
DROP POLICY IF EXISTS "Members can insert own audit logs" ON public.audit_logs;
CREATE POLICY "Members can insert own audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (actor_id = auth.uid());
