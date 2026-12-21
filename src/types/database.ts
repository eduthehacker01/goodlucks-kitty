export type UserRole = "member" | "admin";
export type UserStatus = "active" | "suspended";
export type KycStatus = "unverified" | "pending" | "verified" | "rejected";
export type CircleType = "daily_adashe" | "weekly_ajo" | "monthly_esusu";
export type CircleVisibility = "public" | "private";
export type CircleStatus = "open" | "active" | "paused" | "completed" | "closed";
export type SlotStatus = "paid" | "pending" | "overdue";
export type PaymentMethod =
  | "paystack_card"
  | "paystack_transfer"
  | "paystack_ussd"
  | "manual_transfer";
export type PaymentStatus = "pending" | "success" | "failed" | "overdue";
export type PayoutStatus =
  | "pending_approval"
  | "processing"
  | "disbursed"
  | "failed";
export type WithdrawalStatus = "pending" | "paid" | "rejected";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  location?: string;
  referral_code?: string;
  referrals_count?: number;
  referred_by_code?: string | null;
  referral_status?: "pending" | "approved" | null;
  bank_name: string;
  bank_code: string;
  nuban_account_number: string;
  account_name: string;
  paystack_customer_code?: string | null;
  paystack_recipient_code?: string | null;
  virtual_account_number?: string | null;
  virtual_account_bank?: string | null;
  payout_wallet_kobo?: number;
  kyc_status: KycStatus;
  created_at: string;
}

export interface PayoutCredit {
  id: string;
  reference: string;
  user_id: string;
  amount_kobo: number;
  reason: string;
  credited_by?: string | null;
  created_at: string;
}

export interface WithdrawalRequest {
  id: string;
  reference: string;
  user_id: string;
  amount_kobo: number;
  bank_name: string;
  bank_code: string;
  nuban_account_number: string;
  account_name: string;
  status: WithdrawalStatus;
  notes?: string | null;
  admin_note?: string | null;
  payout_proof_url?: string | null;
  processed_by?: string | null;
  processed_at?: string | null;
  created_at: string;
}

export interface MemberSubscription {
  id: string;
  user_id: string;
  package_id: string;
  status: "active" | "completed" | "paused";
  start_date: string;
  units_paid: number; // number of days or weeks paid so far
  total_paid_kobo: number;
  slot_number?: number | null; // Cash Thrift payout slot (#1-#10 Daily, #1-#20 Weekly, #1-#12 Monthly)
  created_at: string;
}

export interface KittyPayment {
  id: string;
  transaction_ref: string;
  receipt_number: string;
  user_id: string;
  subscription_id: string;
  package_id: string;
  units_covered: number; // e.g. 7 days or 1 week
  amount_kobo: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  paid_at: string;
  confirmed_by?: string | null;
  notes?: string | null;
  receipt_image_url?: string | null;
}

export interface KycVerification {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  bank_name: string;
  bank_code: string;
  nuban_account_number: string;
  account_name: string;
  id_type: "NIN" | "BVN" | "Voters Card" | "International Passport" | "Drivers License";
  id_number: string;
  status: KycStatus;
  rejection_reason?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

export interface Circle {
  id: string;
  name: string;
  description: string;
  type: CircleType;
  visibility: CircleVisibility;
  invite_code: string;
  contribution_amount_kobo: number;
  max_members: number;
  late_penalty_kobo: number;
  platform_fee_percent: number;
  start_date: string;
  current_round: number;
  status: CircleStatus;
  created_by: string;
  created_at: string;
}

export interface CircleMember {
  id: string;
  circle_id: string;
  user_id: string;
  slot_number: number;
  slot_approved: boolean;
  has_received_payout: boolean;
  joined_at: string;
}

export interface Contribution {
  id: string;
  transaction_ref: string;
  circle_id: string;
  user_id: string;
  round_number: number;
  amount_kobo: number;
  penalty_kobo: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  due_date: string;
  paid_at?: string | null;
  paystack_reference?: string | null;
  paystack_channel?: string | null;
  receipt_number?: string | null;
  confirmed_by?: string | null;
  reminder_sent_at?: string | null;
  created_at: string;
}

export interface Payout {
  id: string;
  payout_ref: string;
  circle_id: string;
  recipient_user_id: string;
  round_number: number;
  gross_pot_kobo: number;
  platform_fee_kobo: number;
  net_payout_kobo: number;
  status: PayoutStatus;
  scheduled_date: string;
  disbursed_at?: string | null;
  paystack_transfer_code?: string | null;
  paystack_transfer_reference?: string | null;
  approved_by?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface LinkedCard {
  id: string;
  user_id: string;
  brand: "Mastercard" | "Visa" | "Verve";
  last4: string;
  exp_month: string;
  exp_year: string;
  cardholder_name: string;
  bank_name: string;
  authorization_code: string;
  is_default: boolean;
  autosave_enabled: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id?: string | null;
  actor_name: string;
  action: string;
  entity_type: "contribution" | "payout" | "circle" | "user" | "kyc" | "kitty_payment";
  entity_id?: string | null;
  circle_id?: string | null;
  amount_kobo: number;
  fee_kobo: number;
  reference: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}
