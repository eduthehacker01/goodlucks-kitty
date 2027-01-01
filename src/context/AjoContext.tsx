"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { INITIAL_SEED_STATE, type AjoState } from "@/lib/seed-data";
import { generateTransactionRef } from "@/lib/format";
import { KITTY_PACKAGES } from "@/lib/packages";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  AuditLog,
  KittyPayment,
  KycVerification,
  LinkedCard,
  MemberSubscription,
  PaymentMethod,
  PaymentStatus,
  PayoutCredit,
  UserProfile,
  WithdrawalRequest,
} from "@/types/database";

const STORAGE_KEY = "goodlucks_kitty_state_v2";
const SESSION_KEY = "goodlucks_kitty_user_id_v2";

/**
 * PostgrestBuilder in @supabase/supabase-js is a lazy Thenable — the HTTP
 * request is ONLY sent when `.then()` or `await` is called on it.
 */
function execQuery(
  label: string,
  query: PromiseLike<{ error: { message: string } | null }>,
  onSuccess?: () => void
) {
  query.then(({ error }) => {
    if (error) {
      console.error(`[Supabase ${label}]`, error.message);
    } else if (onSuccess) {
      onSuccess();
    }
  });
}

interface SubmitKycInput {
  full_name: string;
  phone: string;
  bank_name: string;
  bank_code: string;
  nuban_account_number: string;
  account_name: string;
  id_type: KycVerification["id_type"];
  id_number: string;
}

interface AjoContextValue {
  state: AjoState;
  currentUser: UserProfile | null;
  isHydrated: boolean;
  isLiveSupabase: boolean;
  packageParticipantCounts: Record<string, number>;
  refreshData: () => Promise<void>;

  login: (email: string, password?: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (params: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    location?: string;
    initialPackageId?: string;
    referredByCode?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchDemoRole: (role: "member" | "admin") => void;

  enrollInPackage: (packageId: string) => { ok: boolean; subscription?: MemberSubscription; error?: string };
  recordKittyPayment: (params: {
    subscriptionId: string;
    packageId: string;
    unitsCovered: number;
    amountKobo: number;
    paymentMethod: PaymentMethod;
    reference: string;
    receiptNumber: string;
    status?: PaymentStatus;
    notes?: string;
    receiptImageUrl?: string | null;
  }) => KittyPayment | null;
  submitKyc: (input: SubmitKycInput) => void;
  updateWithdrawalBank: (input: {
    bank_name: string;
    bank_code: string;
    nuban_account_number: string;
    account_name: string;
    full_name?: string;
    phone?: string;
  }) => { ok: boolean; error?: string };
  requestWithdrawal: (params: {
    amountKobo: number;
    notes?: string;
  }) => { ok: boolean; error?: string; request?: WithdrawalRequest };
  updateVirtualAccount: (userId: string, accountNumber: string, bankName: string) => void;
  linkCard: (input: {
    brand: LinkedCard["brand"];
    last4: string;
    exp_month: string;
    exp_year: string;
    cardholder_name: string;
    bank_name: string;
    autosave_enabled: boolean;
  }) => LinkedCard | null;
  removeCard: (cardId: string) => void;
  setDefaultCard: (cardId: string) => void;
  toggleCardAutosave: (cardId: string) => void;

  confirmKittyPayment: (paymentId: string) => void;
  rejectKittyPayment: (paymentId: string, reviewReason?: string) => void;
  adminLogOfflinePayment: (params: {
    userId: string;
    subscriptionId: string;
    unitsCovered: number;
    amountKobo: number;
    notes?: string;
  }) => { ok: boolean; error?: string };
  reviewKyc: (kycId: string, decision: "verified" | "rejected", reason?: string) => void;
  toggleUserSuspension: (userId: string) => void;
  assignSubscriptionSlot: (subscriptionId: string, slotNumber: number) => void;
  approveReferral: (referredUserId: string) => { ok: boolean; error?: string };
  adminCreditPayoutWallet: (params: {
    userId: string;
    amountKobo: number;
    reason: string;
  }) => { ok: boolean; error?: string };
  adminProcessWithdrawal: (
    requestId: string,
    decision: "paid" | "rejected",
    adminNote?: string,
    payoutProofUrl?: string | null
  ) => void;
  resetDemoData: () => void;
}

const EMPTY_STATE: AjoState = {
  users: [],
  subscriptions: [],
  kittyPayments: [],
  linkedCards: [],
  kycVerifications: [],
  payoutCredits: [],
  withdrawalRequests: [],
  circles: [],
  circleMembers: [],
  contributions: [],
  payouts: [],
  auditLogs: [],
};

const AjoContext = createContext<AjoContextValue | null>(null);

export function AjoProvider({ children }: { children: React.ReactNode }) {
  const isLiveSupabase = isSupabaseConfigured();
  const [state, setState] = useState<AjoState>(
    isLiveSupabase ? EMPTY_STATE : INITIAL_SEED_STATE
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [livePackageCounts, setLivePackageCounts] = useState<Record<string, number>>({});

  const loadSupabaseData = useCallback(async (uid: string) => {
    const supabase = createClient();
    if (!supabase) return;

    // Fetch live aggregate Cash Thrift participant counts in background (non-blocking!)
    void fetch("/api/thrift-counts")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.counts) setLivePackageCounts(json.counts);
      })
      .catch(() => {});

    const { data: profile } = await supabase
      .from("users")
      .select("*")
      .eq("id", uid)
      .maybeSingle();

    if (!profile) {
      setState(EMPTY_STATE);
      return;
    }

    const userRow = profile as UserProfile;

    if (userRow.role === "admin") {
      const [
        usersRes,
        subsRes,
        payRes,
        logsRes,
        creditsRes,
        withdrawalsRes,
      ] = await Promise.all([
        supabase.from("users").select("*").order("created_at", { ascending: false }),
        supabase.from("member_subscriptions").select("*").order("created_at", { ascending: false }),
        supabase.from("kitty_payments").select("*").order("paid_at", { ascending: false }),
        supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("payout_credits").select("*").order("created_at", { ascending: false }),
        supabase.from("withdrawal_requests").select("*").order("created_at", { ascending: false }),
      ]);

      setState({
        ...EMPTY_STATE,
        users: (usersRes.data as UserProfile[]) || [userRow],
        subscriptions: (subsRes.data as MemberSubscription[]) || [],
        kittyPayments: (payRes.data as KittyPayment[]) || [],
        payoutCredits: (creditsRes.data as PayoutCredit[]) || [],
        withdrawalRequests: (withdrawalsRes.data as WithdrawalRequest[]) || [],
        auditLogs: (logsRes.data as AuditLog[]) || [],
      });
    } else {
      const [subsRes, payRes, creditsRes, withdrawalsRes] = await Promise.all([
        supabase
          .from("member_subscriptions")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: false }),
        supabase
          .from("kitty_payments")
          .select("*")
          .eq("user_id", uid)
          .order("paid_at", { ascending: false }),
        supabase
          .from("payout_credits")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: false }),
        supabase
          .from("withdrawal_requests")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: false }),
      ]);

      setState({
        ...EMPTY_STATE,
        users: [userRow],
        subscriptions: (subsRes.data as MemberSubscription[]) || [],
        kittyPayments: (payRes.data as KittyPayment[]) || [],
        payoutCredits: (creditsRes.data as PayoutCredit[]) || [],
        withdrawalRequests: (withdrawalsRes.data as WithdrawalRequest[]) || [],
      });
    }
  }, []);

  // Hydrate live Supabase Auth session OR local Demo storage
  useEffect(() => {
    if (isLiveSupabase) {
      const supabase = createClient();
      if (!supabase) {
        setIsHydrated(true);
        return;
      }

      const init = async () => {
        try {
          // Use local cached session first for instant load on mobile networks
          const { data } = await supabase.auth.getSession();
          const sessionUser = data.session?.user;
          if (sessionUser) {
            setCurrentUserId(sessionUser.id);
            await loadSupabaseData(sessionUser.id);
          }
        } finally {
          setIsHydrated(true);
        }
      };
      void init();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === "INITIAL_SESSION") return;
        if (session?.user) {
          setCurrentUserId(session.user.id);
          if (event === "SIGNED_IN") {
            void loadSupabaseData(session.user.id);
          }
        } else if (event === "SIGNED_OUT") {
          setCurrentUserId(null);
          setState(EMPTY_STATE);
        }
      });

      return () => subscription.unsubscribe();
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AjoState;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.subscriptions)) {
          setState({
            ...INITIAL_SEED_STATE,
            ...parsed,
            linkedCards: Array.isArray(parsed.linkedCards)
              ? parsed.linkedCards
              : INITIAL_SEED_STATE.linkedCards,
          });
        }
      }
      const savedUser = localStorage.getItem(SESSION_KEY);
      if (savedUser) setCurrentUserId(savedUser);
    } catch {
      // ignore
    }
    setIsHydrated(true);
  }, [isLiveSupabase, loadSupabaseData]);

  useEffect(() => {
    if (isLiveSupabase || !isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state, isHydrated, isLiveSupabase]);

  useEffect(() => {
    if (isLiveSupabase || !isHydrated) return;
    if (currentUserId) localStorage.setItem(SESSION_KEY, currentUserId);
    else localStorage.removeItem(SESSION_KEY);
  }, [currentUserId, isHydrated, isLiveSupabase]);

  const refreshData = useCallback(async () => {
    if (isLiveSupabase && currentUserId) {
      await loadSupabaseData(currentUserId);
    }
  }, [isLiveSupabase, currentUserId, loadSupabaseData]);

  // Auto-sync when user switches back to this tab (so Admin sees new payments immediately)
  useEffect(() => {
    if (!isLiveSupabase || !currentUserId) return;
    const onFocus = () => {
      void loadSupabaseData(currentUserId);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [isLiveSupabase, currentUserId, loadSupabaseData]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) || null,
    [state.users, currentUserId]
  );

  const writeAudit = useCallback(
    (entry: Omit<AuditLog, "id" | "created_at">) => {
      const log: AuditLog = {
        ...entry,
        id: crypto.randomUUID ? crypto.randomUUID() : `aud-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "audit_logs.insert",
            supabase.from("audit_logs").insert({
              actor_id: log.actor_id,
              actor_name: log.actor_name,
              action: log.action,
              entity_type: log.entity_type,
              amount_kobo: log.amount_kobo,
              fee_kobo: log.fee_kobo,
              reference: log.reference,
            })
          );
        }
      }
      return log;
    },
    [isLiveSupabase]
  );

  // ==================== AUTH ACTIONS ====================
  const login = useCallback(
    async (email: string, password?: string) => {
      const normalized = email.trim().toLowerCase();

      if (isLiveSupabase) {
        const supabase = createClient();
        if (!supabase) return { ok: false, error: "Supabase client unavailable." };
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalized,
          password: password || "",
        });
        if (error) return { ok: false, error: error.message };
        if (data.user) {
          // Block suspended accounts from signing in
          const { data: prof } = await supabase
            .from("users")
            .select("status")
            .eq("id", data.user.id)
            .maybeSingle();
          if (prof?.status === "suspended") {
            await supabase.auth.signOut();
            return {
              ok: false,
              error:
                "This account is suspended. Contact Goodluck's Kitty on 09075752917.",
            };
          }
          setCurrentUserId(data.user.id);
          await loadSupabaseData(data.user.id);
          return { ok: true };
        }
        return { ok: false, error: "Could not sign in." };
      }

      const found = state.users.find(
        (u) =>
          u.email.toLowerCase() === normalized ||
          u.phone.replace(/\s+/g, "") === normalized.replace(/\s+/g, "")
      );
      if (!found) {
        return {
          ok: false,
          error:
            "Account not found. Try chinedu@goodluckskitty.ng (Member), admin@goodluckskitty.ng (Admin), or create a new account.",
        };
      }
      if (found.status === "suspended") {
        return {
          ok: false,
          error: "This account is suspended. Contact Goodluck's Kitty on 09075752917.",
        };
      }
      setCurrentUserId(found.id);
      return { ok: true };
    },
    [isLiveSupabase, loadSupabaseData, state.users]
  );

  const signUp = useCallback(
    async (params: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      location?: string;
      initialPackageId?: string;
      referredByCode?: string;
    }) => {
      const normalized = params.email.trim().toLowerCase();
      if (!normalized || !params.fullName.trim()) {
        return { ok: false, error: "Full name and email are required." };
      }

      const now = new Date().toISOString();
      const refCode = `GLK-${params.fullName.trim().slice(0, 3).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;
      const cleanReferredBy = params.referredByCode
        ? params.referredByCode.trim().toUpperCase()
        : null;

      if (isLiveSupabase) {
        const supabase = createClient();
        if (!supabase) return { ok: false, error: "Supabase client unavailable." };
        const { data, error } = await supabase.auth.signUp({
          email: normalized,
          password: params.password,
          options: {
            data: {
              full_name: params.fullName.trim(),
              phone: params.phone.trim(),
            },
          },
        });
        if (error) return { ok: false, error: error.message };
        if (!data.user) {
          return {
            ok: false,
            error: "Please check your email to confirm your account before signing in.",
          };
        }

        // Update profile with phone, referral_code, and optional referred_by_code (pending until plan consistency)
        await supabase
          .from("users")
          .upsert({
            id: data.user.id,
            email: normalized,
            full_name: params.fullName.trim(),
            phone: params.phone.trim() || "09075752917",
            referral_code: refCode,
            referred_by_code: cleanReferredBy,
            referral_status: cleanReferredBy ? "pending" : null,
          })
          .select();

        if (
          params.initialPackageId &&
          KITTY_PACKAGES.some((p) => p.id === params.initialPackageId)
        ) {
          await supabase.from("member_subscriptions").insert({
            user_id: data.user.id,
            package_id: params.initialPackageId,
            status: "active",
            start_date: now.split("T")[0],
            units_paid: 0,
            total_paid_kobo: 0,
          });
        }

        setCurrentUserId(data.user.id);
        await loadSupabaseData(data.user.id);
        return { ok: true };
      }

      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: "An account with this email already exists." };
      }

      const newUserId = `usr-${Date.now()}`;
      const newUser: UserProfile = {
        id: newUserId,
        email: normalized,
        full_name: params.fullName.trim(),
        phone: params.phone.trim() || "09075752917",
        location: params.location?.trim() || "Umuahia, Abia State",
        referral_code: refCode,
        referrals_count: 0,
        referred_by_code: cleanReferredBy,
        referral_status: cleanReferredBy ? "pending" : null,
        role: "member",
        status: "active",
        bank_name: "",
        bank_code: "",
        nuban_account_number: "",
        account_name: "",
        kyc_status: "unverified",
        created_at: now,
      };

      const initialSubs: MemberSubscription[] = [];
      if (
        params.initialPackageId &&
        KITTY_PACKAGES.some((p) => p.id === params.initialPackageId)
      ) {
        initialSubs.push({
          id: `sub-${Date.now()}`,
          user_id: newUserId,
          package_id: params.initialPackageId,
          status: "active",
          start_date: now.split("T")[0],
          units_paid: 0,
          total_paid_kobo: 0,
          created_at: now,
        });
      }

      const log = writeAudit({
        actor_id: newUserId,
        actor_name: newUser.full_name,
        action: "USER_REGISTERED",
        entity_type: "user",
        entity_id: newUserId,
        amount_kobo: 0,
        fee_kobo: 0,
        reference: refCode,
      });

      setState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        subscriptions: [...initialSubs, ...prev.subscriptions],
        auditLogs: [log, ...prev.auditLogs],
      }));

      setCurrentUserId(newUserId);
      return { ok: true };
    },
    [isLiveSupabase, loadSupabaseData, state.users, writeAudit]
  );

  const logout = useCallback(async () => {
    if (isLiveSupabase) {
      const supabase = createClient();
      await supabase?.auth.signOut();
      setState(EMPTY_STATE);
    }
    setCurrentUserId(null);
  }, [isLiveSupabase]);

  const switchDemoRole = useCallback(
    (role: "member" | "admin") => {
      if (isLiveSupabase) return;
      setCurrentUserId(role === "admin" ? "usr-admin-01" : "usr-mem-01");
    },
    [isLiveSupabase]
  );

  // ==================== MEMBER ACTIONS ====================
  const enrollInPackage = useCallback(
    (packageId: string) => {
      if (!currentUser) return { ok: false, error: "Please log in first." };
      const pkg = KITTY_PACKAGES.find((p) => p.id === packageId);
      if (!pkg) return { ok: false, error: "Package not found." };

      if (
        state.subscriptions.some(
          (s) =>
            s.user_id === currentUser.id &&
            s.package_id === packageId &&
            s.status === "active"
        )
      ) {
        return { ok: false, error: `Already saving on ${pkg.name}.` };
      }

      const now = new Date().toISOString();
      const newSub: MemberSubscription = {
        id: crypto.randomUUID ? crypto.randomUUID() : `sub-${Date.now()}`,
        user_id: currentUser.id,
        package_id: packageId,
        status: "active",
        start_date: now.split("T")[0],
        units_paid: 0,
        total_paid_kobo: 0,
        created_at: now,
      };

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action: "PACKAGE_ENROLLED",
        entity_type: "kitty_payment",
        entity_id: newSub.id,
        amount_kobo: 0,
        fee_kobo: 0,
        reference: pkg.name.toUpperCase(),
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          void supabase
            .from("member_subscriptions")
            .insert({
              id: newSub.id,
              user_id: newSub.user_id,
              package_id: newSub.package_id,
              status: newSub.status,
              start_date: newSub.start_date,
              units_paid: 0,
              total_paid_kobo: 0,
            })
            .then(() => loadSupabaseData(currentUser.id));
        }
      }

      setState((prev) => ({
        ...prev,
        subscriptions: [newSub, ...prev.subscriptions],
        auditLogs: [log, ...prev.auditLogs],
      }));

      return { ok: true, subscription: newSub };
    },
    [currentUser, isLiveSupabase, loadSupabaseData, state.subscriptions, writeAudit]
  );

  const recordKittyPayment = useCallback(
    (params: {
      subscriptionId: string;
      packageId: string;
      unitsCovered: number;
      amountKobo: number;
      paymentMethod: PaymentMethod;
      reference: string;
      receiptNumber: string;
      status?: PaymentStatus;
      notes?: string;
      receiptImageUrl?: string | null;
    }): KittyPayment | null => {
      if (!currentUser) return null;
      const now = new Date().toISOString();
      const paymentStatus: PaymentStatus = params.status || "success";
      const pkg = KITTY_PACKAGES.find((p) => p.id === params.packageId);

      const newPayment: KittyPayment = {
        id: crypto.randomUUID ? crypto.randomUUID() : `kp-${Date.now()}`,
        transaction_ref: params.reference,
        receipt_number: params.receiptNumber,
        user_id: currentUser.id,
        subscription_id: params.subscriptionId,
        package_id: params.packageId,
        units_covered: params.unitsCovered,
        amount_kobo: params.amountKobo,
        payment_method: params.paymentMethod,
        status: paymentStatus,
        paid_at: now,
        notes: params.notes || null,
        receipt_image_url: params.receiptImageUrl || null,
      };

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action:
          paymentStatus === "success"
            ? "KITTY_PAYMENT_PAID"
            : "MANUAL_TRANSFER_SUBMITTED",
        entity_type: "kitty_payment",
        entity_id: newPayment.id,
        amount_kobo: params.amountKobo,
        fee_kobo: 0,
        reference: params.reference,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "kitty_payments.insert",
            supabase.from("kitty_payments").insert({
              id: newPayment.id,
              transaction_ref: newPayment.transaction_ref,
              receipt_number: newPayment.receipt_number,
              user_id: newPayment.user_id,
              subscription_id: newPayment.subscription_id,
              package_id: newPayment.package_id,
              units_covered: newPayment.units_covered,
              amount_kobo: newPayment.amount_kobo,
              payment_method: newPayment.payment_method,
              status: newPayment.status,
              paid_at: newPayment.paid_at,
              notes: newPayment.notes,
              receipt_image_url: newPayment.receipt_image_url,
            })
          );
          if (paymentStatus === "success") {
            const sub = state.subscriptions.find(
              (s) => s.id === params.subscriptionId
            );
            if (sub) {
              const nextUnits = sub.units_paid + params.unitsCovered;
              const nextPaid = sub.total_paid_kobo + params.amountKobo;
              const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
              execQuery(
                "member_subscriptions.update",
                supabase
                  .from("member_subscriptions")
                  .update({
                    units_paid: nextUnits,
                    total_paid_kobo: nextPaid,
                    status: isDone ? "completed" : sub.status,
                  })
                  .eq("id", sub.id)
              );
            }
          }
        }
      }

      setState((prev) => ({
        ...prev,
        kittyPayments: [newPayment, ...prev.kittyPayments],
        subscriptions:
          paymentStatus === "success"
            ? prev.subscriptions.map((s) => {
                if (s.id !== params.subscriptionId) return s;
                const nextUnits = s.units_paid + params.unitsCovered;
                const nextPaid = s.total_paid_kobo + params.amountKobo;
                const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
                return {
                  ...s,
                  units_paid: nextUnits,
                  total_paid_kobo: nextPaid,
                  status: isDone ? "completed" : s.status,
                };
              })
            : prev.subscriptions,
        auditLogs: [log, ...prev.auditLogs],
      }));

      return newPayment;
    },
    [currentUser, isLiveSupabase, state.subscriptions, writeAudit]
  );

  const submitKyc = useCallback(
    (input: SubmitKycInput) => {
      if (!currentUser) return;
      const newKyc: KycVerification = {
        id: crypto.randomUUID ? crypto.randomUUID() : `kyc-${Date.now()}`,
        user_id: currentUser.id,
        ...input,
        status: "pending",
        created_at: new Date().toISOString(),
      };

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: input.full_name,
        action: "KYC_SUBMITTED",
        entity_type: "kyc",
        entity_id: newKyc.id,
        amount_kobo: 0,
        fee_kobo: 0,
        reference: `KYC-${input.nuban_account_number.slice(-4)}`,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "kyc_verifications.insert",
            supabase.from("kyc_verifications").insert({
              id: newKyc.id,
              user_id: currentUser.id,
              full_name: input.full_name,
              phone: input.phone,
              bank_name: input.bank_name,
              bank_code: input.bank_code,
              nuban_account_number: input.nuban_account_number,
              account_name: input.account_name,
              id_type: input.id_type,
              id_number: input.id_number,
              status: "pending",
            })
          );
          execQuery(
            "users.update(kyc)",
            supabase
              .from("users")
              .update({
                full_name: input.full_name,
                phone: input.phone,
                bank_name: input.bank_name,
                bank_code: input.bank_code,
                nuban_account_number: input.nuban_account_number,
                account_name: input.account_name,
                kyc_status: "pending",
              })
              .eq("id", currentUser.id)
          );
        }
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, ...input, kyc_status: "pending" } : u
        ),
        kycVerifications: [
          newKyc,
          ...prev.kycVerifications.filter((k) => k.user_id !== currentUser.id),
        ],
        auditLogs: [log, ...prev.auditLogs],
      }));
    },
    [currentUser, isLiveSupabase, writeAudit]
  );

  const updateWithdrawalBank = useCallback(
    (input: {
      bank_name: string;
      bank_code: string;
      nuban_account_number: string;
      account_name: string;
      full_name?: string;
      phone?: string;
    }) => {
      if (!currentUser) return { ok: false, error: "Please log in first." };
      const cleanNuban = input.nuban_account_number.replace(/\D/g, "");
      if (cleanNuban.length !== 10) {
        return { ok: false, error: "Enter a valid 10-digit Nigerian NUBAN account number." };
      }
      if (!input.account_name.trim() || !input.bank_name.trim()) {
        return { ok: false, error: "Bank name and account name are required." };
      }

      const patch: Record<string, string> = {
        bank_name: input.bank_name.trim(),
        bank_code: input.bank_code.trim(),
        nuban_account_number: cleanNuban,
        account_name: input.account_name.trim().toUpperCase(),
      };
      if (input.full_name?.trim()) patch.full_name = input.full_name.trim();
      if (input.phone?.trim()) patch.phone = input.phone.trim();

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "users.update(bank)",
            supabase.from("users").update(patch).eq("id", currentUser.id)
          );
        }
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, ...patch } : u
        ),
      }));

      return { ok: true };
    },
    [currentUser, isLiveSupabase]
  );

  const requestWithdrawal = useCallback(
    (params: { amountKobo: number; notes?: string }) => {
      if (!currentUser) return { ok: false, error: "Please log in first." };
      const available = currentUser.payout_wallet_kobo || 0;
      if (params.amountKobo <= 0) {
        return { ok: false, error: "Enter a valid withdrawal amount." };
      }
      if (params.amountKobo > available) {
        return {
          ok: false,
          error: "Withdrawal amount exceeds your available Payout Wallet balance.",
        };
      }
      if (
        !currentUser.nuban_account_number ||
        currentUser.nuban_account_number.replace(/\D/g, "").length !== 10 ||
        !currentUser.bank_name
      ) {
        return {
          ok: false,
          error: "Please save your 10-digit Nigerian withdrawal bank account first.",
        };
      }

      const now = new Date().toISOString();
      const ref = generateTransactionRef("WDR");
      const newReq: WithdrawalRequest = {
        id: crypto.randomUUID ? crypto.randomUUID() : `wdr-${Date.now()}`,
        reference: ref,
        user_id: currentUser.id,
        amount_kobo: params.amountKobo,
        bank_name: currentUser.bank_name,
        bank_code: currentUser.bank_code || "",
        nuban_account_number: currentUser.nuban_account_number,
        account_name: currentUser.account_name || currentUser.full_name.toUpperCase(),
        status: "pending",
        notes: params.notes?.trim() || null,
        created_at: now,
      };

      const nextBalance = available - params.amountKobo;

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action: "WITHDRAWAL_REQUESTED",
        entity_type: "payout",
        entity_id: newReq.id,
        amount_kobo: params.amountKobo,
        fee_kobo: 0,
        reference: ref,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "withdrawal_requests.insert",
            supabase.from("withdrawal_requests").insert({
              id: newReq.id,
              reference: newReq.reference,
              user_id: newReq.user_id,
              amount_kobo: newReq.amount_kobo,
              bank_name: newReq.bank_name,
              bank_code: newReq.bank_code,
              nuban_account_number: newReq.nuban_account_number,
              account_name: newReq.account_name,
              status: "pending",
              notes: newReq.notes,
            })
          );
          execQuery(
            "users.update(payout_wallet)",
            supabase
              .from("users")
              .update({ payout_wallet_kobo: nextBalance })
              .eq("id", currentUser.id)
          );
        }
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id ? { ...u, payout_wallet_kobo: nextBalance } : u
        ),
        withdrawalRequests: [newReq, ...(prev.withdrawalRequests || [])],
        auditLogs: [log, ...prev.auditLogs],
      }));

      return { ok: true, request: newReq };
    },
    [currentUser, isLiveSupabase, writeAudit]
  );

  const updateVirtualAccount = useCallback(
    (userId: string, accountNumber: string, bankName: string) => {
      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "users.update(virtual_account)",
            supabase
              .from("users")
              .update({
                virtual_account_number: accountNumber,
                virtual_account_bank: bankName,
              })
              .eq("id", userId)
          );
        }
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId
            ? {
                ...u,
                virtual_account_number: accountNumber,
                virtual_account_bank: bankName,
              }
            : u
        ),
      }));
    },
    [isLiveSupabase]
  );

  const linkCard = useCallback(
    (input: {
      brand: LinkedCard["brand"];
      last4: string;
      exp_month: string;
      exp_year: string;
      cardholder_name: string;
      bank_name: string;
      autosave_enabled: boolean;
    }): LinkedCard | null => {
      if (!currentUser) return null;
      const now = new Date().toISOString();
      const newCard: LinkedCard = {
        id: crypto.randomUUID ? crypto.randomUUID() : `card-${Date.now()}`,
        user_id: currentUser.id,
        brand: input.brand,
        last4: input.last4,
        exp_month: input.exp_month,
        exp_year: input.exp_year,
        cardholder_name: input.cardholder_name.toUpperCase(),
        bank_name: input.bank_name,
        authorization_code: `AUTH_${Math.random().toString(36).slice(2, 10)}${input.last4}`,
        is_default: true,
        autosave_enabled: input.autosave_enabled,
        created_at: now,
      };

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action: "CARD_LINKED",
        entity_type: "user",
        entity_id: newCard.id,
        amount_kobo: 0,
        fee_kobo: 0,
        reference: `${input.brand.toUpperCase()}-${input.last4}`,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          void supabase
            .from("linked_cards")
            .update({ is_default: false })
            .eq("user_id", currentUser.id)
            .then(() =>
              supabase.from("linked_cards").insert({
                id: newCard.id,
                user_id: newCard.user_id,
                brand: newCard.brand,
                last4: newCard.last4,
                exp_month: newCard.exp_month,
                exp_year: newCard.exp_year,
                cardholder_name: newCard.cardholder_name,
                bank_name: newCard.bank_name,
                authorization_code: newCard.authorization_code,
                is_default: true,
                autosave_enabled: newCard.autosave_enabled,
              })
            );
        }
      }

      setState((prev) => ({
        ...prev,
        linkedCards: [
          newCard,
          ...prev.linkedCards.map((c) =>
            c.user_id === currentUser.id ? { ...c, is_default: false } : c
          ),
        ],
        auditLogs: [log, ...prev.auditLogs],
      }));

      return newCard;
    },
    [currentUser, isLiveSupabase, writeAudit]
  );

  const removeCard = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "linked_cards.delete",
            supabase.from("linked_cards").delete().eq("id", cardId)
          );
        }
      }
      setState((prev) => {
        const remaining = prev.linkedCards.filter((c) => c.id !== cardId);
        const userCards = remaining.filter((c) => c.user_id === currentUser.id);
        const hasDefault = userCards.some((c) => c.is_default);
        return {
          ...prev,
          linkedCards:
            !hasDefault && userCards.length > 0
              ? remaining.map((c) =>
                  c.id === userCards[0].id ? { ...c, is_default: true } : c
                )
              : remaining,
        };
      });
    },
    [currentUser, isLiveSupabase]
  );

  const setDefaultCard = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          void supabase
            .from("linked_cards")
            .update({ is_default: false })
            .eq("user_id", currentUser.id)
            .then(() =>
              supabase
                .from("linked_cards")
                .update({ is_default: true })
                .eq("id", cardId)
            );
        }
      }
      setState((prev) => ({
        ...prev,
        linkedCards: prev.linkedCards.map((c) =>
          c.user_id === currentUser.id ? { ...c, is_default: c.id === cardId } : c
        ),
      }));
    },
    [currentUser, isLiveSupabase]
  );

  const toggleCardAutosave = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      const target = state.linkedCards.find((c) => c.id === cardId);
      if (!target) return;
      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "linked_cards.update(autosave)",
            supabase
              .from("linked_cards")
              .update({ autosave_enabled: !target.autosave_enabled })
              .eq("id", cardId)
          );
        }
      }
      setState((prev) => ({
        ...prev,
        linkedCards: prev.linkedCards.map((c) =>
          c.id === cardId ? { ...c, autosave_enabled: !c.autosave_enabled } : c
        ),
      }));
    },
    [currentUser, isLiveSupabase, state.linkedCards]
  );

  // ==================== ADMIN ACTIONS ====================
  const confirmKittyPayment = useCallback(
    (paymentId: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const payment = state.kittyPayments.find((p) => p.id === paymentId);
      if (!payment || payment.status === "success") return;
      const pkg = KITTY_PACKAGES.find((p) => p.id === payment.package_id);

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action: "ADMIN_PAYMENT_CONFIRMED",
        entity_type: "kitty_payment",
        entity_id: paymentId,
        amount_kobo: payment.amount_kobo,
        fee_kobo: 0,
        reference: payment.transaction_ref,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "kitty_payments.confirm",
            supabase
              .from("kitty_payments")
              .update({ status: "success", confirmed_by: currentUser.id })
              .eq("id", paymentId)
          );
          const sub = state.subscriptions.find(
            (s) => s.id === payment.subscription_id
          );
          if (sub) {
            const nextUnits = sub.units_paid + payment.units_covered;
            const nextPaid = sub.total_paid_kobo + payment.amount_kobo;
            const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
            execQuery(
              "member_subscriptions.credit",
              supabase
                .from("member_subscriptions")
                .update({
                  units_paid: nextUnits,
                  total_paid_kobo: nextPaid,
                  status: isDone ? "completed" : sub.status,
                })
                .eq("id", sub.id)
            );
          }
        }
      }

      setState((prev) => ({
        ...prev,
        kittyPayments: prev.kittyPayments.map((p) =>
          p.id === paymentId
            ? { ...p, status: "success", confirmed_by: currentUser.id }
            : p
        ),
        subscriptions: prev.subscriptions.map((s) => {
          if (s.id !== payment.subscription_id) return s;
          const nextUnits = s.units_paid + payment.units_covered;
          const nextPaid = s.total_paid_kobo + payment.amount_kobo;
          const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
          return {
            ...s,
            units_paid: nextUnits,
            total_paid_kobo: nextPaid,
            status: isDone ? "completed" : s.status,
          };
        }),
        auditLogs: [log, ...prev.auditLogs],
      }));
    },
    [currentUser, isLiveSupabase, state.kittyPayments, state.subscriptions, writeAudit]
  );

  const rejectKittyPayment = useCallback(
    (paymentId: string, reviewReason?: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const payment = state.kittyPayments.find((p) => p.id === paymentId);
      if (!payment || payment.status === "failed") return;

      const wasConfirmed = payment.status === "success";
      const cleanReview = reviewReason?.trim()
        ? `Admin Review: ${reviewReason.trim()}`
        : "Admin Review: Payment cancelled — bank alert not confirmed.";

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action: wasConfirmed
          ? "ADMIN_PAYMENT_REVERSED"
          : "ADMIN_PAYMENT_CANCELLED",
        entity_type: "kitty_payment",
        entity_id: paymentId,
        amount_kobo: payment.amount_kobo,
        fee_kobo: 0,
        reference: payment.transaction_ref,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "kitty_payments.cancel",
            supabase
              .from("kitty_payments")
              .update({
                status: "failed",
                confirmed_by: currentUser.id,
                notes: cleanReview,
              })
              .eq("id", paymentId)
          );
          if (wasConfirmed) {
            const sub = state.subscriptions.find(
              (s) => s.id === payment.subscription_id
            );
            if (sub) {
              const nextUnits = Math.max(0, sub.units_paid - payment.units_covered);
              const nextPaid = Math.max(0, sub.total_paid_kobo - payment.amount_kobo);
              execQuery(
                "member_subscriptions.reverse",
                supabase
                  .from("member_subscriptions")
                  .update({
                    units_paid: nextUnits,
                    total_paid_kobo: nextPaid,
                    status: "active",
                  })
                  .eq("id", sub.id)
              );
            }
          }
        }
      }

      setState((prev) => ({
        ...prev,
        kittyPayments: prev.kittyPayments.map((p) =>
          p.id === paymentId
            ? {
                ...p,
                status: "failed",
                confirmed_by: currentUser.id,
                notes: cleanReview,
              }
            : p
        ),
        subscriptions: wasConfirmed
          ? prev.subscriptions.map((s) => {
              if (s.id !== payment.subscription_id) return s;
              return {
                ...s,
                units_paid: Math.max(0, s.units_paid - payment.units_covered),
                total_paid_kobo: Math.max(0, s.total_paid_kobo - payment.amount_kobo),
                status: "active",
              };
            })
          : prev.subscriptions,
        auditLogs: [log, ...prev.auditLogs],
      }));
    },
    [currentUser, isLiveSupabase, state.kittyPayments, state.subscriptions, writeAudit]
  );

  const adminLogOfflinePayment = useCallback(
    (params: {
      userId: string;
      subscriptionId: string;
      unitsCovered: number;
      amountKobo: number;
      notes?: string;
    }) => {
      if (!currentUser || currentUser.role !== "admin") {
        return { ok: false, error: "Admin role required." };
      }
      const sub = state.subscriptions.find((s) => s.id === params.subscriptionId);
      if (!sub) return { ok: false, error: "Member subscription not found." };
      const member = state.users.find((u) => u.id === params.userId);
      const pkg = KITTY_PACKAGES.find((p) => p.id === sub.package_id);

      const now = new Date().toISOString();
      const ref = generateTransactionRef("GLK");
      const receipt = generateTransactionRef("RCP");

      const newPayment: KittyPayment = {
        id: crypto.randomUUID ? crypto.randomUUID() : `kp-${Date.now()}`,
        transaction_ref: ref,
        receipt_number: receipt,
        user_id: params.userId,
        subscription_id: params.subscriptionId,
        package_id: sub.package_id,
        units_covered: params.unitsCovered,
        amount_kobo: params.amountKobo,
        payment_method: "manual_transfer",
        status: "success",
        paid_at: now,
        confirmed_by: currentUser.id,
        notes: params.notes || "Recorded by Goodluck's Kitty Admin",
      };

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: `${currentUser.full_name} (for ${member?.full_name || "Member"})`,
        action: "ADMIN_OFFLINE_PAYMENT_RECORDED",
        entity_type: "kitty_payment",
        entity_id: newPayment.id,
        amount_kobo: params.amountKobo,
        fee_kobo: 0,
        reference: ref,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "kitty_payments.adminInsert",
            supabase.from("kitty_payments").insert({
              id: newPayment.id,
              transaction_ref: newPayment.transaction_ref,
              receipt_number: newPayment.receipt_number,
              user_id: newPayment.user_id,
              subscription_id: newPayment.subscription_id,
              package_id: newPayment.package_id,
              units_covered: newPayment.units_covered,
              amount_kobo: newPayment.amount_kobo,
              payment_method: "manual_transfer",
              status: "success",
              paid_at: newPayment.paid_at,
              confirmed_by: currentUser.id,
              notes: newPayment.notes,
            })
          );
          const nextUnits = sub.units_paid + params.unitsCovered;
          const nextPaid = sub.total_paid_kobo + params.amountKobo;
          const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
          execQuery(
            "member_subscriptions.adminCredit",
            supabase
              .from("member_subscriptions")
              .update({
                units_paid: nextUnits,
                total_paid_kobo: nextPaid,
                status: isDone ? "completed" : sub.status,
              })
              .eq("id", sub.id)
          );
        }
      }

      setState((prev) => ({
        ...prev,
        kittyPayments: [newPayment, ...prev.kittyPayments],
        subscriptions: prev.subscriptions.map((s) => {
          if (s.id !== params.subscriptionId) return s;
          const nextUnits = s.units_paid + params.unitsCovered;
          const nextPaid = s.total_paid_kobo + params.amountKobo;
          const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
          return {
            ...s,
            units_paid: nextUnits,
            total_paid_kobo: nextPaid,
            status: isDone ? "completed" : s.status,
          };
        }),
        auditLogs: [log, ...prev.auditLogs],
      }));

      return { ok: true };
    },
    [currentUser, isLiveSupabase, state.subscriptions, state.users, writeAudit]
  );

  const reviewKyc = useCallback(
    (kycId: string, decision: "verified" | "rejected", reason?: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const target = state.kycVerifications.find((k) => k.id === kycId);
      if (!target) return;
      const now = new Date().toISOString();

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action: decision === "verified" ? "KYC_VERIFIED" : "KYC_REJECTED",
        entity_type: "kyc",
        entity_id: kycId,
        amount_kobo: 0,
        fee_kobo: 0,
        reference: `KYC-${target.nuban_account_number.slice(-4)}`,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "kyc_verifications.review",
            supabase
              .from("kyc_verifications")
              .update({
                status: decision,
                rejection_reason:
                  decision === "rejected" ? reason || "Document mismatch" : null,
                reviewed_by: currentUser.id,
                reviewed_at: now,
              })
              .eq("id", kycId)
          );
          execQuery(
            "users.reviewKyc",
            supabase
              .from("users")
              .update({ kyc_status: decision })
              .eq("id", target.user_id)
          );
        }
      }

      setState((prev) => ({
        ...prev,
        kycVerifications: prev.kycVerifications.map((k) =>
          k.id === kycId
            ? {
                ...k,
                status: decision,
                rejection_reason:
                  decision === "rejected" ? reason || "Document mismatch" : null,
                reviewed_by: currentUser.id,
                reviewed_at: now,
              }
            : k
        ),
        users: prev.users.map((u) =>
          u.id === target.user_id ? { ...u, kyc_status: decision } : u
        ),
        auditLogs: [log, ...prev.auditLogs],
      }));
    },
    [currentUser, isLiveSupabase, state.kycVerifications, writeAudit]
  );

  const toggleUserSuspension = useCallback(
    (userId: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const target = state.users.find((u) => u.id === userId);
      if (!target || target.role === "admin") return;
      const nextStatus = target.status === "active" ? "suspended" : "active";

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action: nextStatus === "suspended" ? "USER_SUSPENDED" : "USER_REACTIVATED",
        entity_type: "user",
        entity_id: userId,
        amount_kobo: 0,
        fee_kobo: 0,
        reference: target.email,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "users.toggleSuspension",
            supabase
              .from("users")
              .update({ status: nextStatus })
              .eq("id", userId)
          );
        }
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, status: nextStatus } : u
        ),
        auditLogs: [log, ...prev.auditLogs],
      }));
    },
    [currentUser, isLiveSupabase, state.users, writeAudit]
  );

  const packageParticipantCounts = useMemo(() => {
    if (isLiveSupabase && Object.keys(livePackageCounts).length > 0) {
      return livePackageCounts;
    }
    const counts: Record<string, number> = {};
    for (const s of state.subscriptions) {
      if (s.status === "active") {
        counts[s.package_id] = (counts[s.package_id] || 0) + 1;
      }
    }
    return counts;
  }, [isLiveSupabase, livePackageCounts, state.subscriptions]);

  const assignSubscriptionSlot = useCallback(
    (subscriptionId: string, slotNumber: number) => {
      if (!currentUser || currentUser.role !== "admin") return;
      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "member_subscriptions.assignSlot",
            supabase
              .from("member_subscriptions")
              .update({ slot_number: slotNumber })
              .eq("id", subscriptionId)
          );
        }
      }
      setState((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === subscriptionId ? { ...s, slot_number: slotNumber } : s
        ),
      }));
    },
    [currentUser, isLiveSupabase]
  );

  const approveReferral = useCallback(
    (referredUserId: string) => {
      if (!currentUser || currentUser.role !== "admin") {
        return { ok: false, error: "Admin role required." };
      }
      const referredUser = state.users.find((u) => u.id === referredUserId);
      if (!referredUser || !referredUser.referred_by_code) {
        return { ok: false, error: "No referral code recorded for this member." };
      }
      if (referredUser.referral_status === "approved") {
        return { ok: false, error: "This referral has already been counted." };
      }

      const codeUpper = referredUser.referred_by_code.trim().toUpperCase();
      const referrer = state.users.find(
        (u) => (u.referral_code || "").trim().toUpperCase() === codeUpper
      );
      if (!referrer) {
        return {
          ok: false,
          error: `Could not find a member with referral code ${codeUpper}.`,
        };
      }

      const nextCount = (referrer.referrals_count || 0) + 1;
      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action: "ADMIN_REFERRAL_APPROVED",
        entity_type: "user",
        entity_id: referrer.id,
        amount_kobo: 0,
        fee_kobo: 0,
        reference: `${codeUpper} (${referredUser.full_name})`,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "users.approveReferral(referred)",
            supabase
              .from("users")
              .update({ referral_status: "approved" })
              .eq("id", referredUser.id)
          );
          execQuery(
            "users.approveReferral(referrer)",
            supabase
              .from("users")
              .update({ referrals_count: nextCount })
              .eq("id", referrer.id)
          );
        }
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id === referredUser.id) {
            return { ...u, referral_status: "approved" };
          }
          if (u.id === referrer.id) {
            return { ...u, referrals_count: nextCount };
          }
          return u;
        }),
        auditLogs: [log, ...prev.auditLogs],
      }));

      return { ok: true };
    },
    [currentUser, isLiveSupabase, state.users, writeAudit]
  );

  const adminCreditPayoutWallet = useCallback(
    (params: { userId: string; amountKobo: number; reason: string }) => {
      if (!currentUser || currentUser.role !== "admin") {
        return { ok: false, error: "Admin role required." };
      }
      if (params.amountKobo <= 0) {
        return { ok: false, error: "Enter a valid payout amount." };
      }
      const member = state.users.find((u) => u.id === params.userId);
      if (!member) return { ok: false, error: "Member not found." };

      const now = new Date().toISOString();
      const ref = generateTransactionRef("PAY");
      const credit: PayoutCredit = {
        id: crypto.randomUUID ? crypto.randomUUID() : `pcr-${Date.now()}`,
        reference: ref,
        user_id: params.userId,
        amount_kobo: params.amountKobo,
        reason: params.reason.trim() || "Cash Thrift / Savings Payout",
        credited_by: currentUser.id,
        created_at: now,
      };
      const nextBalance = (member.payout_wallet_kobo || 0) + params.amountKobo;

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: `${currentUser.full_name} → ${member.full_name}`,
        action: "ADMIN_PAYOUT_WALLET_CREDITED",
        entity_type: "payout",
        entity_id: credit.id,
        amount_kobo: params.amountKobo,
        fee_kobo: 0,
        reference: ref,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "payout_credits.insert",
            supabase.from("payout_credits").insert({
              id: credit.id,
              reference: credit.reference,
              user_id: credit.user_id,
              amount_kobo: credit.amount_kobo,
              reason: credit.reason,
              credited_by: currentUser.id,
            })
          );
          execQuery(
            "users.creditPayoutWallet",
            supabase
              .from("users")
              .update({ payout_wallet_kobo: nextBalance })
              .eq("id", params.userId)
          );
        }
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === params.userId ? { ...u, payout_wallet_kobo: nextBalance } : u
        ),
        payoutCredits: [credit, ...(prev.payoutCredits || [])],
        auditLogs: [log, ...prev.auditLogs],
      }));

      return { ok: true };
    },
    [currentUser, isLiveSupabase, state.users, writeAudit]
  );

  const adminProcessWithdrawal = useCallback(
    (
      requestId: string,
      decision: "paid" | "rejected",
      adminNote?: string,
      payoutProofUrl?: string | null
    ) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const req = (state.withdrawalRequests || []).find((r) => r.id === requestId);
      if (!req || req.status !== "pending") return;

      const member = state.users.find((u) => u.id === req.user_id);
      const now = new Date().toISOString();
      const refundedBalance =
        decision === "rejected" && member
          ? (member.payout_wallet_kobo || 0) + req.amount_kobo
          : null;

      const log = writeAudit({
        actor_id: currentUser.id,
        actor_name: currentUser.full_name,
        action:
          decision === "paid"
            ? "ADMIN_WITHDRAWAL_PAID"
            : "ADMIN_WITHDRAWAL_REJECTED",
        entity_type: "payout",
        entity_id: requestId,
        amount_kobo: req.amount_kobo,
        fee_kobo: 0,
        reference: req.reference,
      });

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
          execQuery(
            "withdrawal_requests.process",
            supabase
              .from("withdrawal_requests")
              .update({
                status: decision,
                admin_note: adminNote || null,
                payout_proof_url: decision === "paid" ? payoutProofUrl || null : null,
                processed_by: currentUser.id,
                processed_at: now,
              })
              .eq("id", requestId)
          );
          if (refundedBalance !== null) {
            execQuery(
              "users.refundWithdrawal",
              supabase
                .from("users")
                .update({ payout_wallet_kobo: refundedBalance })
                .eq("id", req.user_id)
            );
          }
        }
      }

      setState((prev) => ({
        ...prev,
        withdrawalRequests: (prev.withdrawalRequests || []).map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: decision,
                admin_note: adminNote || null,
                payout_proof_url:
                  decision === "paid" ? payoutProofUrl || null : null,
                processed_by: currentUser.id,
                processed_at: now,
              }
            : r
        ),
        users:
          refundedBalance !== null
            ? prev.users.map((u) =>
                u.id === req.user_id
                  ? { ...u, payout_wallet_kobo: refundedBalance }
                  : u
              )
            : prev.users,
        auditLogs: [log, ...prev.auditLogs],
      }));
    },
    [currentUser, isLiveSupabase, state.users, state.withdrawalRequests, writeAudit]
  );

  const resetDemoData = useCallback(() => {
    if (isLiveSupabase) return;
    setState(INITIAL_SEED_STATE);
    localStorage.removeItem(STORAGE_KEY);
  }, [isLiveSupabase]);

  const value = useMemo<AjoContextValue>(
    () => ({
      state,
      currentUser,
      isHydrated,
      isLiveSupabase,
      packageParticipantCounts,
      refreshData,
      login,
      signUp,
      logout,
      switchDemoRole,
      enrollInPackage,
      recordKittyPayment,
      submitKyc,
      updateWithdrawalBank,
      requestWithdrawal,
      updateVirtualAccount,
      linkCard,
      removeCard,
      setDefaultCard,
      toggleCardAutosave,
      confirmKittyPayment,
      rejectKittyPayment,
      adminLogOfflinePayment,
      reviewKyc,
      toggleUserSuspension,
      assignSubscriptionSlot,
      approveReferral,
      adminCreditPayoutWallet,
      adminProcessWithdrawal,
      resetDemoData,
    }),
    [
      state,
      currentUser,
      isHydrated,
      isLiveSupabase,
      packageParticipantCounts,
      refreshData,
      login,
      signUp,
      logout,
      switchDemoRole,
      enrollInPackage,
      recordKittyPayment,
      submitKyc,
      updateWithdrawalBank,
      requestWithdrawal,
      updateVirtualAccount,
      linkCard,
      removeCard,
      setDefaultCard,
      toggleCardAutosave,
      confirmKittyPayment,
      rejectKittyPayment,
      adminLogOfflinePayment,
      reviewKyc,
      toggleUserSuspension,
      assignSubscriptionSlot,
      approveReferral,
      adminCreditPayoutWallet,
      adminProcessWithdrawal,
      resetDemoData,
    ]
  );

  return <AjoContext.Provider value={value}>{children}</AjoContext.Provider>;
}

export function useAjo() {
  const ctx = useContext(AjoContext);
  if (!ctx) {
    throw new Error("useAjo must be used within an AjoProvider");
  }
  return ctx;
}
