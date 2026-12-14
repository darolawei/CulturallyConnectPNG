import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiJson } from "./api";
import { useToast } from "@/hooks/use-toast";

export type UserRole = "visitor" | "contributor" | "reviewer" | "admin";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

type SignupInput = {
  name: string;
  email: string;
  password: string;
  role: Extract<UserRole, "visitor" | "contributor">;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  login: (role: UserRole, email: string, password: string) => Promise<AuthUser>;
  signup: (input: SignupInput) => Promise<AuthUser>;
  enterAsGuest: () => Promise<AuthUser>;
  logout: () => Promise<void>;
  canSubmit: boolean;
  canReview: boolean;
  canManage: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function getRoleHome(role: UserRole) {
  if (role === "reviewer") return "/review";
  if (role === "admin") return "/admin";
  return "/map";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    try {
      window.localStorage.removeItem("ccpng.session");
      window.localStorage.removeItem("ccpng.users");
    } catch {
      // Session restoration does not depend on browser storage.
    }
    const controller = new AbortController();
    apiJson<{ user: AuthUser | null }>("/api/auth/session", { signal: controller.signal })
      .then((session) => {
        if (!controller.signal.aborted) setUser(session.user);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    async function authenticate(path: string, credentials: object = {}) {
      const session = await apiJson<{ user: AuthUser }>(path, {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      queryClient.clear();
      setUser(session.user);
      return session.user;
    }

    return {
      user,
      loading,
      login: (role, email, password) => authenticate("/api/auth/login", { role, email, password }),
      signup: (input) => authenticate("/api/auth/signup", input),
      enterAsGuest: () => authenticate("/api/auth/guest"),
      logout: async () => {
        try {
          await apiJson("/api/auth/logout", { method: "POST", body: "{}" });
          queryClient.clear();
          setUser(null);
        } catch {
          toast({ title: "Sign-out failed", description: "Please reconnect and try again.", variant: "destructive" });
        }
      },
      canSubmit: user?.role === "contributor",
      canReview: user?.role === "reviewer" || user?.role === "admin",
      canManage: user?.role === "admin",
    };
  }, [user, loading, queryClient, toast]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export function RequireAuth({ children, roles }: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();
  const allowed = user && (!roles || roles.includes(user.role));

  useEffect(() => {
    if (!loading && !allowed) setLocation(user ? getRoleHome(user.role) : "/", { replace: true });
  }, [allowed, loading, setLocation, user]);

  if (loading) return <p role="status" className="p-6">Restoring your session…</p>;
  return allowed ? <>{children}</> : null;
}
