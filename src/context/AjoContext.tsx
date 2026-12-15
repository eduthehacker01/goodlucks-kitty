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
import type {
  AuditLog,
  KittyPayment,
  KycVerification,
  LinkedCard,
  MemberSubscription,
  PaymentMethod,
  PaymentStatus,
  UserProfile,
} from "@/types/database";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const STORAGE_KEY = "goodlucks_kitty_state_v2";
const SESSION_KEY = "goodlucks_kitty_user_id_v2";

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

  // Auth actions
  login: (email: string, password?: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (params: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    location?: string;
    initialPackageId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchDemoRole: (role: "member" | "admin") => void;

  // Goodluck's Kitty Member Actions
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
  }) => KittyPayment | null;
  submitKyc: (input: SubmitKycInput) => void;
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

  // Goodluck's Kitty Admin Actions
  confirmKittyPayment: (paymentId: string) => void;
  adminLogOfflinePayment: (params: {
    userId: string;
    subscriptionId: string;
    unitsCovered: number;
    amountKobo: number;
    notes?: string;
  }) => { ok: boolean; error?: string };
  reviewKyc: (kycId: string, decision: "verified" | "rejected", reason?: string) => void;
  toggleUserSuspension: (userId: string) => void;
  resetDemoData: () => void;
}

const AjoContext = createContext<AjoContextValue | null>(null);

export function AjoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AjoState>(INITIAL_SEED_STATE);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const isLiveSupabase = isSupabaseConfigured();

  useEffect(() => {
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
      if (savedUser) {
        setCurrentUserId(savedUser);
      }
    } catch {
      // ignore corrupted storage
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    if (currentUserId) {
      localStorage.setItem(SESSION_KEY, currentUserId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [currentUserId, isHydrated]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) || null,
    [state.users, currentUserId]
  );

  const appendAudit = useCallback(
    (
      prev: AjoState,
      entry: Omit<AuditLog, "id" | "created_at">
    ): AuditLog[] => [
      {
        ...entry,
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        created_at: new Date().toISOString(),
      },
      ...prev.auditLogs,
    ],
    []
  );

  const login = useCallback(
    async (email: string, password?: string) => {
      const normalized = email.trim().toLowerCase();

      if (isLiveSupabase && password) {
        const supabase = createClient();
        if (supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: normalized,
            password,
          });
          if (error) return { ok: false, error: error.message };
          if (data.user) {
            setCurrentUserId(data.user.id);
            return { ok: true };
          }
        }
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
          error:
            "This account is suspended. Please contact Goodluck's Kitty on 09075752917.",
        };
      }
      setCurrentUserId(found.id);
      return { ok: true };
    },
    [isLiveSupabase, state.users]
  );

  const signUp = useCallback(
    async (params: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      location?: string;
      initialPackageId?: string;
    }) => {
      const normalized = params.email.trim().toLowerCase();
      if (!normalized || !params.fullName.trim()) {
        return { ok: false, error: "Full name and email are required." };
      }

      if (isLiveSupabase) {
        const supabase = createClient();
        if (supabase) {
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
          if (data.user) setCurrentUserId(data.user.id);
        }
      }

      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: "An account with this email already exists." };
      }

      const now = new Date().toISOString();
      const newUserId = `usr-${Date.now()}`;
      const refCode = `GLK-${params.fullName.trim().slice(0, 3).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;

      const newUser: UserProfile = {
        id: newUserId,
        email: normalized,
        full_name: params.fullName.trim(),
        phone: params.phone.trim() || "09075752917",
        location: params.location?.trim() || "Umuahia, Abia State",
        referral_code: refCode,
        referrals_count: 0,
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

      setState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        subscriptions: [...initialSubs, ...prev.subscriptions],
        auditLogs: appendAudit(prev, {
          actor_id: newUserId,
          actor_name: newUser.full_name,
          action: "USER_REGISTERED",
          entity_type: "user",
          entity_id: newUserId,
          amount_kobo: 0,
          fee_kobo: 0,
          reference: refCode,
        }),
      }));

      setCurrentUserId(newUserId);
      return { ok: true };
    },
    [appendAudit, isLiveSupabase, state.users]
  );

  const logout = useCallback(async () => {
    if (isLiveSupabase) {
      const supabase = createClient();
      await supabase?.auth.signOut();
    }
    setCurrentUserId(null);
  }, [isLiveSupabase]);

  const switchDemoRole = useCallback((role: "member" | "admin") => {
    setCurrentUserId(role === "admin" ? "usr-admin-01" : "usr-mem-01");
  }, []);

  const enrollInPackage = useCallback(
    (packageId: string) => {
      if (!currentUser) return { ok: false, error: "Please log in first." };
      const pkg = KITTY_PACKAGES.find((p) => p.id === packageId);
      if (!pkg) return { ok: false, error: "Package not found." };

      const already = state.subscriptions.find(
        (s) =>
          s.user_id === currentUser.id &&
          s.package_id === packageId &&
          s.status === "active"
      );
      if (already) {
        return {
          ok: false,
          error: `You are already actively saving on the ${pkg.name} package.`,
        };
      }

      const now = new Date().toISOString();
      const newSub: MemberSubscription = {
        id: `sub-${Date.now()}`,
        user_id: currentUser.id,
        package_id: packageId,
        status: "active",
        start_date: now.split("T")[0],
        units_paid: 0,
        total_paid_kobo: 0,
        created_at: now,
      };

      setState((prev) => ({
        ...prev,
        subscriptions: [newSub, ...prev.subscriptions],
        auditLogs: appendAudit(prev, {
          actor_id: currentUser.id,
          actor_name: currentUser.full_name,
          action: "PACKAGE_ENROLLED",
          entity_type: "kitty_payment",
          entity_id: newSub.id,
          amount_kobo: 0,
          fee_kobo: 0,
          reference: pkg.name.toUpperCase(),
        }),
      }));

      return { ok: true, subscription: newSub };
    },
    [appendAudit, currentUser, state.subscriptions]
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
    }): KittyPayment | null => {
      if (!currentUser) return null;
      const now = new Date().toISOString();
      const paymentStatus: PaymentStatus = params.status || "success";
      const pkg = KITTY_PACKAGES.find((p) => p.id === params.packageId);

      const newPayment: KittyPayment = {
        id: `kp-${Date.now()}`,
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
      };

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
        auditLogs: appendAudit(prev, {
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
        }),
      }));

      return newPayment;
    },
    [appendAudit, currentUser]
  );

  const confirmKittyPayment = useCallback(
    (paymentId: string) => {
      if (!currentUser || currentUser.role !== "admin") return;

      setState((prev) => {
        const payment = prev.kittyPayments.find((p) => p.id === paymentId);
        if (!payment || payment.status === "success") return prev;
        const pkg = KITTY_PACKAGES.find((p) => p.id === payment.package_id);

        return {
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
          auditLogs: appendAudit(prev, {
            actor_id: currentUser.id,
            actor_name: currentUser.full_name,
            action: "ADMIN_PAYMENT_CONFIRMED",
            entity_type: "kitty_payment",
            entity_id: paymentId,
            amount_kobo: payment.amount_kobo,
            fee_kobo: 0,
            reference: payment.transaction_ref,
          }),
        };
      });
    },
    [appendAudit, currentUser]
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
        id: `kp-${Date.now()}`,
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
        auditLogs: appendAudit(prev, {
          actor_id: currentUser.id,
          actor_name: `${currentUser.full_name} (for ${member?.full_name || "Member"})`,
          action: "ADMIN_OFFLINE_PAYMENT_RECORDED",
          entity_type: "kitty_payment",
          entity_id: newPayment.id,
          amount_kobo: params.amountKobo,
          fee_kobo: 0,
          reference: ref,
        }),
      }));

      return { ok: true };
    },
    [appendAudit, currentUser, state.subscriptions, state.users]
  );

  const submitKyc = useCallback(
    (input: SubmitKycInput) => {
      if (!currentUser) return;
      const newKyc: KycVerification = {
        id: `kyc-${Date.now()}`,
        user_id: currentUser.id,
        ...input,
        status: "pending",
        created_at: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                full_name: input.full_name,
                phone: input.phone,
                bank_name: input.bank_name,
                bank_code: input.bank_code,
                nuban_account_number: input.nuban_account_number,
                account_name: input.account_name,
                kyc_status: "pending",
              }
            : u
        ),
        kycVerifications: [
          newKyc,
          ...prev.kycVerifications.filter((k) => k.user_id !== currentUser.id),
        ],
        auditLogs: appendAudit(prev, {
          actor_id: currentUser.id,
          actor_name: input.full_name,
          action: "KYC_SUBMITTED",
          entity_type: "kyc",
          entity_id: newKyc.id,
          amount_kobo: 0,
          fee_kobo: 0,
          reference: `KYC-${input.nuban_account_number.slice(-4)}`,
        }),
      }));
    },
    [appendAudit, currentUser]
  );

  const updateVirtualAccount = useCallback(
    (userId: string, accountNumber: string, bankName: string) => {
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
    []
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
        id: `card-${Date.now()}`,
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

      setState((prev) => ({
        ...prev,
        linkedCards: [
          newCard,
          ...prev.linkedCards.map((c) =>
            c.user_id === currentUser.id ? { ...c, is_default: false } : c
          ),
        ],
        auditLogs: appendAudit(prev, {
          actor_id: currentUser.id,
          actor_name: currentUser.full_name,
          action: "CARD_LINKED",
          entity_type: "user",
          entity_id: newCard.id,
          amount_kobo: 0,
          fee_kobo: 0,
          reference: `${input.brand.toUpperCase()}-${input.last4}`,
        }),
      }));

      return newCard;
    },
    [appendAudit, currentUser]
  );

  const removeCard = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      setState((prev) => {
        const remaining = prev.linkedCards.filter((c) => c.id !== cardId);
        const userCards = remaining.filter((c) => c.user_id === currentUser.id);
        const hasDefault = userCards.some((c) => c.is_default);
        const nextCards =
          !hasDefault && userCards.length > 0
            ? remaining.map((c) =>
                c.id === userCards[0].id ? { ...c, is_default: true } : c
              )
            : remaining;
        return {
          ...prev,
          linkedCards: nextCards,
        };
      });
    },
    [currentUser]
  );

  const setDefaultCard = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      setState((prev) => ({
        ...prev,
        linkedCards: prev.linkedCards.map((c) =>
          c.user_id === currentUser.id
            ? { ...c, is_default: c.id === cardId }
            : c
        ),
      }));
    },
    [currentUser]
  );

  const toggleCardAutosave = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      setState((prev) => ({
        ...prev,
        linkedCards: prev.linkedCards.map((c) =>
          c.id === cardId
            ? { ...c, autosave_enabled: !c.autosave_enabled }
            : c
        ),
      }));
    },
    [currentUser]
  );

  const reviewKyc = useCallback(
    (kycId: string, decision: "verified" | "rejected", reason?: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.kycVerifications.find((k) => k.id === kycId);
        if (!target) return prev;
        return {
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
          auditLogs: appendAudit(prev, {
            actor_id: currentUser.id,
            actor_name: currentUser.full_name,
            action: decision === "verified" ? "KYC_VERIFIED" : "KYC_REJECTED",
            entity_type: "kyc",
            entity_id: kycId,
            amount_kobo: 0,
            fee_kobo: 0,
            reference: `KYC-${target.nuban_account_number.slice(-4)}`,
          }),
        };
      });
    },
    [appendAudit, currentUser]
  );

  const toggleUserSuspension = useCallback(
    (userId: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        if (!target || target.role === "admin") return prev;
        const nextStatus = target.status === "active" ? "suspended" : "active";
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === userId ? { ...u, status: nextStatus } : u
          ),
          auditLogs: appendAudit(prev, {
            actor_id: currentUser.id,
            actor_name: currentUser.full_name,
            action:
              nextStatus === "suspended" ? "USER_SUSPENDED" : "USER_REACTIVATED",
            entity_type: "user",
            entity_id: userId,
            amount_kobo: 0,
            fee_kobo: 0,
            reference: target.email,
          }),
        };
      });
    },
    [appendAudit, currentUser]
  );

  const resetDemoData = useCallback(() => {
    setState(INITIAL_SEED_STATE);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo<AjoContextValue>(
    () => ({
      state,
      currentUser,
      isHydrated,
      isLiveSupabase,
      login,
      signUp,
      logout,
      switchDemoRole,
      enrollInPackage,
      recordKittyPayment,
      submitKyc,
      updateVirtualAccount,
      linkCard,
      removeCard,
      setDefaultCard,
      toggleCardAutosave,
      confirmKittyPayment,
      adminLogOfflinePayment,
      reviewKyc,
      toggleUserSuspension,
      resetDemoData,
    }),
    [
      state,
      currentUser,
      isHydrated,
      isLiveSupabase,
      login,
      signUp,
      logout,
      switchDemoRole,
      enrollInPackage,
      recordKittyPayment,
      submitKyc,
      updateVirtualAccount,
      linkCard,
      removeCard,
      setDefaultCard,
      toggleCardAutosave,
      confirmKittyPayment,
      adminLogOfflinePayment,
      reviewKyc,
      toggleUserSuspension,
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
