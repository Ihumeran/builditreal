import { createContext, useContext, useEffect, type ReactNode } from "react";
import { ClerkProvider, useAuth, useClerk, useUser } from "@clerk/clerk-react";
import { setClerkTokenGetter } from "./clerk-token";

export type AppAuth = {
  /** True when VITE_CLERK_PUBLISHABLE_KEY is configured on this host. */
  configured: boolean;
  isLoaded: boolean;
  isSignedIn: boolean;
  /** Clerk user id (JWT `sub`, text) — the app-wide identity key. */
  userId: string | null;
  email: string | null;
  /** Clerk session JWT from the "supabase" template (for Supabase RLS). */
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
};

const STUB_AUTH: AppAuth = {
  configured: false,
  isLoaded: true,
  isSignedIn: false,
  userId: null,
  email: null,
  getToken: async () => null,
  signOut: async () => {},
};

const AuthContext = createContext<AppAuth>(STUB_AUTH);

export function useAppAuth(): AppAuth {
  return useContext(AuthContext);
}

/** The publishable key from the built env (never a secret). Empty = unconfigured. */
export function clerkPublishableKey(): string | undefined {
  const key = import.meta.env["VITE_CLERK_PUBLISHABLE_KEY"] as string | undefined;
  return typeof key === "string" && key.trim().length > 0 ? key : undefined;
}

/**
 * TanStack server-function calls are same-origin fetches that do not go
 * through the Supabase client, so the Clerk bearer token is attached
 * here for those requests only. Supabase API requests get their token
 * from the supabase client's fetch wrapper instead.
 */
function installServerFnAuthFetch(): void {
  const w = window as unknown as { __birAuthFetch?: boolean; fetch: typeof fetch };
  if (w.__birAuthFetch) return;
  w.__birAuthFetch = true;
  const original = w.fetch.bind(window);
  w.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const parsed = new URL(url, window.location.href);
      if (parsed.origin === window.location.origin && parsed.pathname.includes("_serverFn")) {
        const { getClerkToken } = await import("./clerk-token");
        const token = await getClerkToken();
        if (token) {
          const headers = new Headers(
            init?.headers ?? (input instanceof Request ? input.headers : undefined),
          );
          if (!headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
          return original(input, { ...init, headers });
        }
      }
    } catch {
      // Fall through to the untouched request below.
    }
    return original(input, init);
  };
}

function ClerkAuthBridge({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const { user } = useUser();
  const clerk = useClerk();

  useEffect(() => {
    setClerkTokenGetter(() => auth.getToken({ template: "supabase" }));
    installServerFnAuthFetch();
    return () => setClerkTokenGetter(null);
  }, [auth]);

  const value: AppAuth = {
    configured: true,
    isLoaded: auth.isLoaded,
    isSignedIn: auth.isSignedIn ?? false,
    userId: auth.userId ?? null,
    email: user?.primaryEmailAddress?.emailAddress ?? null,
    getToken: () => auth.getToken({ template: "supabase" }),
    signOut: async () => {
      await clerk.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Single auth entry point for the app. Renders real Clerk when a
 * publishable key is configured; otherwise provides a signed-out stub
 * so public pages keep working and /auth explains the configuration.
 */
export function AppAuthProvider({ children }: { children: ReactNode }) {
  const publishableKey = clerkPublishableKey();
  if (!publishableKey) {
    return <AuthContext.Provider value={STUB_AUTH}>{children}</AuthContext.Provider>;
  }
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ClerkAuthBridge>{children}</ClerkAuthBridge>
    </ClerkProvider>
  );
}
