"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { authService } from "@/services/auth.service";
import {
  clearTokens,
  getRefreshToken,
  hasTokens,
  setTokens,
} from "@/lib/auth";
import type { User } from "@/types";
import type { LoginFormValues, RegisterFormValues } from "@/schemas";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (values: LoginFormValues) => Promise<void>;
  register: (values: RegisterFormValues) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

const PUBLIC_AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const isPublicAuthRoute = PUBLIC_AUTH_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  const refreshUser = React.useCallback(async () => {
    if (!hasTokens()) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const me = await authService.getMe();
      setUser(me);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;

    async function hydrateSession() {
      if (!hasTokens()) {
        await Promise.resolve();
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const me = await authService.getMe();
        if (active) setUser(me);
      } catch {
        clearTokens();
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void hydrateSession();

    const handleUnauthorized = () => {
      setUser(null);
      queryClient.clear();
      if (!isPublicAuthRoute) {
        router.replace("/login");
      }
    };

    window.addEventListener("clientflow:unauthorized", handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener("clientflow:unauthorized", handleUnauthorized);
    };
  }, [isPublicAuthRoute, queryClient, router]);

  React.useEffect(() => {
    if (isLoading) return;
    if (!user && !isPublicAuthRoute) {
      const next =
        pathname && pathname !== "/"
          ? `?next=${encodeURIComponent(pathname)}`
          : "";
      router.replace(`/login${next}`);
    } else if (user && isPublicAuthRoute) {
      router.replace("/");
    }
  }, [isLoading, user, isPublicAuthRoute, pathname, router]);

  const login = React.useCallback(
    async (values: LoginFormValues) => {
      const res = await authService.login(values);
      setTokens(res.access, res.refresh);
      const profile = res.user ?? (await authService.getMe());
      setUser(profile);
      queryClient.clear();
      router.replace("/");
    },
    [queryClient, router]
  );

  const register = React.useCallback(
    async (values: RegisterFormValues) => {
      const res = await authService.register(values);
      setTokens(res.access, res.refresh);
      const profile = res.user ?? (await authService.getMe());
      setUser(profile);
      queryClient.clear();
      router.replace("/");
    },
    [queryClient, router]
  );

  const logout = React.useCallback(async () => {
    const refresh = getRefreshToken();
    await authService.logout(refresh);
    clearTokens();
    setUser(null);
    queryClient.clear();
    router.replace("/login");
  }, [queryClient, router]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [user, isLoading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
