-- =============================================================================
-- Goodluck's Kitty — Referral Tracking & Rice Bonus Migration (003)
-- Run this in Supabase SQL Editor to enable live referral tracking
-- =============================================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS referral_code TEXT,
  ADD COLUMN IF NOT EXISTS referrals_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS referred_by_code TEXT,
  ADD COLUMN IF NOT EXISTS referral_status TEXT CHECK (referral_status IN ('pending', 'approved'));
