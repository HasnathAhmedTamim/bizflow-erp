"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import {
  clearTokens,
  getAccessToken,
  getMe,
  getRefreshToken,
  login as apiLogin,
  type User,
} from "@/lib/api";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On first load: restore the session from stored tokens
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      let me: User | null = null;
      if (getAccessToken() || getRefreshToken()) {
        try {
          me = await getMe(); // apiFetch refreshes the access token if needed
        } catch {
          clearTokens();
        }
      }
      if (!cancelled) {
        setUser(me);
        setLoading(false);
      }
    }

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  async function login(username: string, password: string) {
    setUser(await apiLogin(username, password));
  }

  function logout() {
    clearTokens();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
