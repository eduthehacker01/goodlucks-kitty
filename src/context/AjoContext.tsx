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
import {
  firebaseRefreshToken,
  firebaseSignIn,
  firebaseSignUp,
  fsDeleteDoc,
  fsGetDoc,
  fsListCollection,
  fsPatchDoc,
  fsQueryByField,
  fsSetDoc,
  isFirebaseConfigured,
  type FirebaseAuthSession,
} from "@/lib/firebase/client";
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

const STORAGE_KEY = "goodlucks_kitty_state_v2";
const SESSION_KEY = "goodlucks_kitty_user_id_v2";
const FB_SESSION_KEY = "goodlucks_kitty_fb_session_v1";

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
  isLiveFirebase: boolean;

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

const EMPTY_STATE: AjoState = {
  users: [],
  subscriptions: [],
  kittyPayments: [],
  linkedCards: [],
  kycVerifications: [],
  circles: [],
  circleMembers: [],
  contributions: [],
  payouts: [],
  auditLogs: [],
};

const AjoContext = createContext<AjoContextValue | null>(null);

export function AjoProvider({ children }: { children: React.ReactNode }) {
  const isLiveFirebase = isFirebaseConfigured();
  const [state, setState] = useState<AjoState>(
    isLiveFirebase ? EMPTY_STATE : INITIAL_SEED_STATE
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [fbSession, setFbSession] = useState<FirebaseAuthSession | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const loadFirebaseData = useCallback(async (session: FirebaseAuthSession) => {
    const profile = await fsGetDoc<UserProfile>("users", session.uid, session.idToken);
    if (!profile) {
      setState(EMPTY_STATE);
      return;
    }

    if (profile.role === "admin") {
      const [users, subscriptions, kittyPayments, linkedCards, kycVerifications, auditLogs] =
        await Promise.all([
          fsListCollection<UserProfile>("users", session.idToken),
          fsListCollection<MemberSubscription>("subscriptions", session.idToken),
          fsListCollection<KittyPayment>("kitty_payments", session.idToken),
          fsListCollection<LinkedCard>("linked_cards", session.idToken),
          fsListCollection<KycVerification>("kyc_verifications", session.idToken),
          fsListCollection<AuditLog>("audit_logs", session.idToken),
        ]);
      setState({
        ...EMPTY_STATE,
        users,
        subscriptions,
        kittyPayments,
        linkedCards,
        kycVerifications,
        auditLogs: auditLogs.sort((a, b) => b.created_at.localeCompare(a.created_at)),
      });
    } else {
      const [subscriptions, kittyPayments, linkedCards] = await Promise.all([
        fsQueryByField<MemberSubscription>("subscriptions", "user_id", session.uid, session.idToken),
        fsQueryByField<KittyPayment>("kitty_payments", "user_id", session.uid, session.idToken),
        fsQueryByField<LinkedCard>("linked_cards", "user_id", session.uid, session.idToken),
      ]);
      setState({
        ...EMPTY_STATE,
        users: [profile],
        subscriptions,
        kittyPayments,
        linkedCards,
      });
    }
  }, []);

  // Hydrate Firebase session or local Demo storage
  useEffect(() => {
    if (isLiveFirebase) {
      const restore = async () => {
        try {
          const raw = localStorage.getItem(FB_SESSION_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as FirebaseAuthSession;
            const refreshed = await firebaseRefreshToken(parsed.refreshToken);
            const nextSession: FirebaseAuthSession = {
              uid: refreshed.uid,
              email: parsed.email,
              idToken: refreshed.idToken,
              refreshToken: refreshed.refreshToken,
            };
            localStorage.setItem(FB_SESSION_KEY, JSON.stringify(nextSession));
            setFbSession(nextSession);
            setCurrentUserId(nextSession.uid);
            await loadFirebaseData(nextSession);
          }
        } catch {
          localStorage.removeItem(FB_SESSION_KEY);
        } finally {
          setIsHydrated(true);
        }
      };
      void restore();
      return;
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
  }, [isLiveFirebase, loadFirebaseData]);

  useEffect(() => {
    if (isLiveFirebase || !isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state, isHydrated, isLiveFirebase]);

  useEffect(() => {
    if (isLiveFirebase || !isHydrated) return;
    if (currentUserId) localStorage.setItem(SESSION_KEY, currentUserId);
    else localStorage.removeItem(SESSION_KEY);
  }, [currentUserId, isHydrated, isLiveFirebase]);

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) || null,
    [state.users, currentUserId]
  );

  const writeAudit = useCallback(
    (entry: Omit<AuditLog, "id" | "created_at">) => {
      const log: AuditLog = {
        ...entry,
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        created_at: new Date().toISOString(),
      };
      if (isLiveFirebase && fbSession) {
        void fsSetDoc("audit_logs", log.id, log, fbSession.idToken);
      }
      return log;
    },
    [fbSession, isLiveFirebase]
  );

  const login = useCallback(
    async (email: string, password?: string) => {
      const normalized = email.trim().toLowerCase();

      if (isLiveFirebase) {
        try {
          const session = await firebaseSignIn(normalized, password || "");
          localStorage.setItem(FB_SESSION_KEY, JSON.stringify(session));
          setFbSession(session);
          setCurrentUserId(session.uid);
          await loadFirebaseData(session);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : "Invalid email or password.",
          };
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
          error: "This account is suspended. Contact Goodluck's Kitty on 09075752917.",
        };
      }
      setCurrentUserId(found.id);
      return { ok: true };
    },
    [isLiveFirebase, loadFirebaseData, state.users]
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

      const now = new Date().toISOString();
      const refCode = `GLK-${params.fullName.trim().slice(0, 3).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`;

      if (isLiveFirebase) {
        try {
          const session = await firebaseSignUp(normalized, params.password);
          const newUser: UserProfile = {
            id: session.uid,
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

          await fsSetDoc("users", session.uid, newUser, session.idToken);

          if (
            params.initialPackageId &&
            KITTY_PACKAGES.some((p) => p.id === params.initialPackageId)
          ) {
            const subId = `sub-${Date.now()}`;
            const sub: MemberSubscription = {
              id: subId,
              user_id: session.uid,
              package_id: params.initialPackageId,
              status: "active",
              start_date: now.split("T")[0],
              units_paid: 0,
              total_paid_kobo: 0,
              created_at: now,
            };
            await fsSetDoc("subscriptions", subId, sub, session.idToken);
          }

          localStorage.setItem(FB_SESSION_KEY, JSON.stringify(session));
          setFbSession(session);
          setCurrentUserId(session.uid);
          await loadFirebaseData(session);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : "Sign up failed.",
          };
        }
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
    [isLiveFirebase, loadFirebaseData, state.users, writeAudit]
  );

  const logout = useCallback(async () => {
    if (isLiveFirebase) {
      localStorage.removeItem(FB_SESSION_KEY);
      setFbSession(null);
      setState(EMPTY_STATE);
    }
    setCurrentUserId(null);
  }, [isLiveFirebase]);

  const switchDemoRole = useCallback(
    (role: "member" | "admin") => {
      if (isLiveFirebase) return;
      setCurrentUserId(role === "admin" ? "usr-admin-01" : "usr-mem-01");
    },
    [isLiveFirebase]
  );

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
        id: `sub-${Date.now()}`,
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

      if (isLiveFirebase && fbSession) {
        void fsSetDoc("subscriptions", newSub.id, newSub, fbSession.idToken);
      }

      setState((prev) => ({
        ...prev,
        subscriptions: [newSub, ...prev.subscriptions],
        auditLogs: [log, ...prev.auditLogs],
      }));

      return { ok: true, subscription: newSub };
    },
    [currentUser, fbSession, isLiveFirebase, state.subscriptions, writeAudit]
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

      if (isLiveFirebase && fbSession) {
        void fsSetDoc("kitty_payments", newPayment.id, newPayment, fbSession.idToken);
        if (paymentStatus === "success") {
          const sub = state.subscriptions.find(
            (s) => s.id === params.subscriptionId
          );
          if (sub) {
            const nextUnits = sub.units_paid + params.unitsCovered;
            const nextPaid = sub.total_paid_kobo + params.amountKobo;
            const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
            void fsPatchDoc(
              "subscriptions",
              sub.id,
              {
                units_paid: nextUnits,
                total_paid_kobo: nextPaid,
                status: isDone ? "completed" : sub.status,
              },
              fbSession.idToken
            );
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
    [currentUser, fbSession, isLiveFirebase, state.subscriptions, writeAudit]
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

      if (isLiveFirebase && fbSession) {
        void fsSetDoc("kyc_verifications", newKyc.id, newKyc, fbSession.idToken);
        void fsPatchDoc(
          "users",
          currentUser.id,
          { ...input, kyc_status: "pending" },
          fbSession.idToken
        );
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
    [currentUser, fbSession, isLiveFirebase, writeAudit]
  );

  const updateVirtualAccount = useCallback(
    (userId: string, accountNumber: string, bankName: string) => {
      if (isLiveFirebase && fbSession) {
        void fsPatchDoc(
          "users",
          userId,
          {
            virtual_account_number: accountNumber,
            virtual_account_bank: bankName,
          },
          fbSession.idToken
        );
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
    [fbSession, isLiveFirebase]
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

      if (isLiveFirebase && fbSession) {
        state.linkedCards
          .filter((c) => c.user_id === currentUser.id && c.is_default)
          .forEach((c) =>
            void fsPatchDoc("linked_cards", c.id, { is_default: false }, fbSession.idToken)
          );
        void fsSetDoc("linked_cards", newCard.id, newCard, fbSession.idToken);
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
    [currentUser, fbSession, isLiveFirebase, state.linkedCards, writeAudit]
  );

  const removeCard = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      if (isLiveFirebase && fbSession) {
        void fsDeleteDoc("linked_cards", cardId, fbSession.idToken);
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
    [currentUser, fbSession, isLiveFirebase]
  );

  const setDefaultCard = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      if (isLiveFirebase && fbSession) {
        state.linkedCards
          .filter((c) => c.user_id === currentUser.id)
          .forEach((c) =>
            void fsPatchDoc(
              "linked_cards",
              c.id,
              { is_default: c.id === cardId },
              fbSession.idToken
            )
          );
      }
      setState((prev) => ({
        ...prev,
        linkedCards: prev.linkedCards.map((c) =>
          c.user_id === currentUser.id ? { ...c, is_default: c.id === cardId } : c
        ),
      }));
    },
    [currentUser, fbSession, isLiveFirebase, state.linkedCards]
  );

  const toggleCardAutosave = useCallback(
    (cardId: string) => {
      if (!currentUser) return;
      const target = state.linkedCards.find((c) => c.id === cardId);
      if (!target) return;
      if (isLiveFirebase && fbSession) {
        void fsPatchDoc(
          "linked_cards",
          cardId,
          { autosave_enabled: !target.autosave_enabled },
          fbSession.idToken
        );
      }
      setState((prev) => ({
        ...prev,
        linkedCards: prev.linkedCards.map((c) =>
          c.id === cardId ? { ...c, autosave_enabled: !c.autosave_enabled } : c
        ),
      }));
    },
    [currentUser, fbSession, isLiveFirebase, state.linkedCards]
  );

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

      if (isLiveFirebase && fbSession) {
        void fsPatchDoc(
          "kitty_payments",
          paymentId,
          { status: "success", confirmed_by: currentUser.id },
          fbSession.idToken
        );
        const sub = state.subscriptions.find(
          (s) => s.id === payment.subscription_id
        );
        if (sub) {
          const nextUnits = sub.units_paid + payment.units_covered;
          const nextPaid = sub.total_paid_kobo + payment.amount_kobo;
          const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
          void fsPatchDoc(
            "subscriptions",
            sub.id,
            {
              units_paid: nextUnits,
              total_paid_kobo: nextPaid,
              status: isDone ? "completed" : sub.status,
            },
            fbSession.idToken
          );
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
    [currentUser, fbSession, isLiveFirebase, state.kittyPayments, state.subscriptions, writeAudit]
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

      if (isLiveFirebase && fbSession) {
        void fsSetDoc("kitty_payments", newPayment.id, newPayment, fbSession.idToken);
        const nextUnits = sub.units_paid + params.unitsCovered;
        const nextPaid = sub.total_paid_kobo + params.amountKobo;
        const isDone = pkg ? nextPaid >= pkg.totalTargetKobo : false;
        void fsPatchDoc(
          "subscriptions",
          sub.id,
          {
            units_paid: nextUnits,
            total_paid_kobo: nextPaid,
            status: isDone ? "completed" : sub.status,
          },
          fbSession.idToken
        );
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
    [currentUser, fbSession, isLiveFirebase, state.subscriptions, state.users, writeAudit]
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

      if (isLiveFirebase && fbSession) {
        void fsPatchDoc(
          "kyc_verifications",
          kycId,
          {
            status: decision,
            rejection_reason: decision === "rejected" ? reason || "Document mismatch" : null,
            reviewed_by: currentUser.id,
            reviewed_at: now,
          },
          fbSession.idToken
        );
        void fsPatchDoc("users", target.user_id, { kyc_status: decision }, fbSession.idToken);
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
    [currentUser, fbSession, isLiveFirebase, state.kycVerifications, writeAudit]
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

      if (isLiveFirebase && fbSession) {
        void fsPatchDoc("users", userId, { status: nextStatus }, fbSession.idToken);
      }

      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, status: nextStatus } : u
        ),
        auditLogs: [log, ...prev.auditLogs],
      }));
    },
    [currentUser, fbSession, isLiveFirebase, state.users, writeAudit]
  );

  const resetDemoData = useCallback(() => {
    if (isLiveFirebase) return;
    setState(INITIAL_SEED_STATE);
    localStorage.removeItem(STORAGE_KEY);
  }, [isLiveFirebase]);

  const value = useMemo<AjoContextValue>(
    () => ({
      state,
      currentUser,
      isHydrated,
      isLiveFirebase,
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
      isLiveFirebase,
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
