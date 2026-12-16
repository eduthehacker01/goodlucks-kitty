/**
 * Lightweight, zero-dependency Firebase Authentication & Cloud Firestore client
 * using Google's official Identity Toolkit v1 & Firestore v1 REST APIs.
 * Enforces Firestore Security Rules using the signed-in user's Firebase ID token.
 */

const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "";
const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";

export function isFirebaseConfigured(): boolean {
  return Boolean(
    API_KEY &&
      PROJECT_ID &&
      !API_KEY.includes("your-firebase") &&
      !PROJECT_ID.includes("your-project")
  );
}

const AUTH_BASE = "https://identitytoolkit.googleapis.com/v1";
const FS_BASE = () =>
  `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

export interface FirebaseAuthSession {
  uid: string;
  email: string;
  idToken: string;
  refreshToken: string;
}

export async function firebaseSignUp(
  email: string,
  password: string
): Promise<FirebaseAuthSession> {
  const res = await fetch(`${AUTH_BASE}/accounts:signUp?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Firebase sign up failed.");
  }
  return {
    uid: data.localId,
    email: data.email,
    idToken: data.idToken,
    refreshToken: data.refreshToken,
  };
}

export async function firebaseSignIn(
  email: string,
  password: string
): Promise<FirebaseAuthSession> {
  const res = await fetch(
    `${AUTH_BASE}/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Invalid email or password.");
  }
  return {
    uid: data.localId,
    email: data.email,
    idToken: data.idToken,
    refreshToken: data.refreshToken,
  };
}

export async function firebaseSendPasswordReset(email: string): Promise<void> {
  const res = await fetch(`${AUTH_BASE}/accounts:sendOobCode?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestType: "PASSWORD_RESET", email }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Could not send password reset email.");
  }
}

export async function firebaseRefreshToken(
  refreshToken: string
): Promise<{ idToken: string; refreshToken: string; uid: string }> {
  const res = await fetch(
    `https://securetoken.googleapis.com/v1/token?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Session expired.");
  }
  return {
    idToken: data.id_token,
    refreshToken: data.refresh_token,
    uid: data.user_id,
  };
}

// ==================== FIRESTORE VALUE CONVERTERS ====================
type FsValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { arrayValue: { values?: FsValue[] } }
  | { mapValue: { fields?: Record<string, FsValue> } };

function toFsValue(val: unknown): FsValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    return Number.isInteger(val)
      ? { integerValue: String(val) }
      : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map(toFsValue) } };
  }
  if (typeof val === "object") {
    const fields: Record<string, FsValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = toFsValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFsValue(v: FsValue | undefined): unknown {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(fromFsValue);
  if ("mapValue" in v) {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) {
      out[k] = fromFsValue(val);
    }
    return out;
  }
  return null;
}

function fromFsDoc<T>(doc: { name?: string; fields?: Record<string, FsValue> }): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = fromFsValue(v);
  }
  if (!out.id && doc.name) {
    out.id = doc.name.split("/").pop();
  }
  return out as T;
}

function toFsFields(obj: Record<string, unknown>): Record<string, FsValue> {
  const fields: Record<string, FsValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) fields[k] = toFsValue(v);
  }
  return fields;
}

// ==================== FIRESTORE CRUD HELPERS ====================
export async function fsGetDoc<T>(
  collectionName: string,
  docId: string,
  idToken: string
): Promise<T | null> {
  const res = await fetch(`${FS_BASE()}/${collectionName}/${docId}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) return null;
  const doc = await res.json();
  return fromFsDoc<T>(doc);
}

export async function fsSetDoc(
  collectionName: string,
  docId: string,
  data: object,
  idToken: string
): Promise<void> {
  await fetch(`${FS_BASE()}/${collectionName}/${docId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: toFsFields(data as Record<string, unknown>),
    }),
  });
}

export async function fsPatchDoc(
  collectionName: string,
  docId: string,
  partial: Record<string, unknown>,
  idToken: string
): Promise<void> {
  const keys = Object.keys(partial);
  const mask = keys
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join("&");
  await fetch(`${FS_BASE()}/${collectionName}/${docId}?${mask}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields: toFsFields(partial) }),
  });
}

export async function fsDeleteDoc(
  collectionName: string,
  docId: string,
  idToken: string
): Promise<void> {
  await fetch(`${FS_BASE()}/${collectionName}/${docId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${idToken}` },
  });
}

export async function fsListCollection<T>(
  collectionName: string,
  idToken: string
): Promise<T[]> {
  const res = await fetch(`${FS_BASE()}/${collectionName}?pageSize=500`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.documents || []).map((d: { name?: string; fields?: Record<string, FsValue> }) =>
    fromFsDoc<T>(d)
  );
}

export async function fsQueryByField<T>(
  collectionName: string,
  field: string,
  value: string,
  idToken: string
): Promise<T[]> {
  const res = await fetch(`${FS_BASE()}:runQuery`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collectionName }],
        where: {
          fieldFilter: {
            field: { fieldPath: field },
            op: "EQUAL",
            value: { stringValue: value },
          },
        },
      },
    }),
  });
  if (!res.ok) return [];
  const rows = await res.json();
  return (rows || [])
    .filter((r: { document?: unknown }) => Boolean(r.document))
    .map((r: { document: { name?: string; fields?: Record<string, FsValue> } }) =>
      fromFsDoc<T>(r.document)
    );
}
