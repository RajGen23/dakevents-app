// API client + AuthContext for DakEvents.
import { BACKEND_URL } from "@/src/features";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storage } from "@/src/utils/storage";

const API_BASE = `${BACKEND_URL}/api`;
// NOTE: SecureStore keys may only contain [A-Za-z0-9._-]. A leading "@"
// makes every native read/write throw, so the token silently never persists.
const TOKEN_KEY = "dak.token";

// In-memory token cache: survives even if secure storage writes fail and
// avoids an async storage read on every request.
let memoryToken: string | null = null;

export type User = {
  user_id: string;
  email: string;
  name: string;
  picture?: string | null;
  role: "user" | "vendor" | "admin" | "superadmin";
  active_mode?: "user" | "vendor";
  can_vendor?: boolean;
  language?: "fr" | "en";
};

type AuthState = {
  loading: boolean;
  user: User | null;
  token: string | null;
};

type Ctx = AuthState & {
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string, name: string) => Promise<void>;
  signInGoogle: (sessionId: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  switchMode: (mode: "user" | "vendor") => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Visitors can browse without an account. When they try to do something that
// needs one, the root layout (registered here) takes them to the login screen.
let onLoginRequired: (() => void) | null = null;
export function setLoginRequiredHandler(fn: (() => void) | null) {
  onLoginRequired = fn;
}

export async function apiFetch<T = any>(
  path: string,
  opts: RequestInit = {},
  tokenOverride?: string | null,
): Promise<T> {
  const token =
    tokenOverride ?? memoryToken ?? (await storage.secureGet<string>(TOKEN_KEY, ""));
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const method = (opts.method || "GET").toUpperCase();
  if (!token && method !== "GET" && !path.startsWith("/auth/")) {
    onLoginRequired?.();
    throw new ApiError("Connectez-vous ou créez un compte pour continuer.", 401);
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  } catch {
    throw new ApiError(
      "Impossible de joindre le serveur. Vérifiez votre connexion internet et réessayez.",
      0,
    );
  }
  if (!res.ok) {
    let detail =
      res.status === 404
        ? "Service introuvable (404). Veuillez mettre à jour l'application ou réessayer plus tard."
        : res.status >= 500
          ? "Le serveur rencontre un problème. Veuillez réessayer dans un instant."
          : `Erreur ${res.status}`;
    try {
      const j = await res.json();
      if (typeof j.detail === "string" && res.status !== 404) detail = j.detail;
    } catch {}
    throw new ApiError(detail, res.status);
  }
  try {
    return await res.json();
  } catch {
    throw new ApiError("Réponse inattendue du serveur. Veuillez réessayer.", res.status);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ loading: true, user: null, token: null });

  const loadFromStorage = useCallback(async () => {
    // Web-only: if we just came back from Emergent Google auth,
    // the URL contains #session_id=... (or ?session_id=...). Process it
    // FIRST before checking any stored token to avoid race conditions.
    if (typeof window !== "undefined" && window.location) {
      const raw = (window.location.hash || window.location.search || "").replace(/^[#?]/, "");
      const parsed = new URLSearchParams(raw);
      const sid = parsed.get("session_id");
      if (sid) {
        try {
          const r = await apiFetch<{ token: string; user: User }>(
            "/auth/google",
            { method: "POST", body: JSON.stringify({ session_id: sid }) },
            null,
          );
          memoryToken = r.token;
          await storage.secureSet(TOKEN_KEY, r.token);
          // Strip the session_id from the URL so a page refresh doesn't retry it.
          try {
            window.history.replaceState(null, "", window.location.pathname);
          } catch {}
          setState({ loading: false, user: r.user, token: r.token });
          return;
        } catch {
          // Fall through to the stored-token path if the session_id is stale.
        }
      }
    }

    const token = await storage.secureGet<string>(TOKEN_KEY, "");
    if (!token) {
      memoryToken = null;
      setState({ loading: false, user: null, token: null });
      return;
    }
    try {
      const data = await apiFetch<{ user: User }>("/auth/me", {}, token);
      memoryToken = token;
      setState({ loading: false, user: data.user, token });
    } catch (e) {
      // Only drop the saved session when the server rejects it; a network
      // failure should not log the user out permanently.
      if (e instanceof ApiError && e.status === 401) await storage.secureRemove(TOKEN_KEY);
      memoryToken = null;
      setState({ loading: false, user: null, token: null });
    }
  }, []);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const saveSession = async (token: string, user: User) => {
    memoryToken = token;
    await storage.secureSet(TOKEN_KEY, token);
    setState({ loading: false, user, token });
  };

  const signInEmail = async (email: string, password: string) => {
    const r = await apiFetch<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }, null);
    await saveSession(r.token, r.user);
  };

  const signUpEmail = async (email: string, password: string, name: string) => {
    const r = await apiFetch<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    }, null);
    await saveSession(r.token, r.user);
  };

  const signInGoogle = async (sessionId: string) => {
    const r = await apiFetch<{ token: string; user: User }>("/auth/google", {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId }),
    }, null);
    await saveSession(r.token, r.user);
  };

  const signOut = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {}
    await storage.secureRemove(TOKEN_KEY);
    memoryToken = null;
    setState({ loading: false, user: null, token: null });
  };

  const deleteAccount = async () => {
    await apiFetch("/auth/account", { method: "DELETE" });
    await storage.secureRemove(TOKEN_KEY);
    memoryToken = null;
    setState({ loading: false, user: null, token: null });
  };

  const refresh = loadFromStorage;

  const switchMode = async (mode: "user" | "vendor") => {
    const r = await apiFetch<{ user: User }>(
      "/auth/mode",
      { method: "POST", body: JSON.stringify({ mode }) },
    );
    setState((prev) => ({ ...prev, user: r.user }));
  };

  const value = useMemo(
    () => ({ ...state, signInEmail, signUpEmail, signInGoogle, signOut, refresh, switchMode, deleteAccount }),
    [state, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Ctx {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth must be inside AuthProvider");
  return c;
}
