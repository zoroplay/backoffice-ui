"use client";

import { AbilityProvider } from "@casl/react";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ACCESS_ACTION,
  buildAbilityForSession,
  type AppAbility,
} from "@/utils/ability";
import {
  clearSession,
  getStoredSession,
  hasRole,
  type AuthSession,
} from "@/utils/session";

type AuthContextValue = {
  ability: AppAbility;
  session: AuthSession | null;
  isReady: boolean;
  isAuthenticated: boolean;
  isAuthorized: boolean;
  refreshSession: () => void;
  signOut: () => void;
  can: (permission: string) => boolean;
  canAny: (permissions: string[]) => boolean;
  hasRole: (roleName: string) => boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  children,
  requireAuth = false,
}: {
  children: React.ReactNode;
  requireAuth?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isReady, setIsReady] = useState(false);

  const refreshSession = useCallback(() => {
    setSession(getStoredSession());
    setIsReady(true);
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setSession(null);
    router.replace("/");
  }, [router]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession, pathname]);

  useEffect(() => {
    if (isReady && requireAuth && !session?.token) {
      router.replace(`/?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [isReady, pathname, requireAuth, router, session?.token]);

  const value = useMemo<AuthContextValue>(() => {
    const ability = buildAbilityForSession(session);
    const isAuthorized =
      Boolean(session?.token) && session?.rbacStatus === "ready";

    return {
      ability,
      session,
      isReady,
      isAuthenticated: Boolean(session?.token),
      isAuthorized,
      refreshSession,
      signOut,
      can: (permission: string) => {
        if (!permission) return true;
        if (!isAuthorized) return false;

        return ability.can(ACCESS_ACTION, permission);
      },
      canAny: (permissions: string[]) => {
        if (!permissions.length) return true;
        if (!isAuthorized) return false;

        return permissions.some((permission) =>
          ability.can(ACCESS_ACTION, permission)
        );
      },
      hasRole: (roleName: string) => hasRole(session, roleName),
    };
  }, [isReady, refreshSession, session, signOut]);

  if (requireAuth && (!isReady || !session?.token)) {
    return (
      <AuthContext.Provider value={value}>
        <AbilityProvider value={value.ability}>
          <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500 dark:bg-gray-900 dark:text-gray-400">
            Checking session...
          </div>
        </AbilityProvider>
      </AuthContext.Provider>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      <AbilityProvider value={value.ability}>{children}</AbilityProvider>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    return {
      ability: buildAbilityForSession(null),
      session: null,
      isReady: true,
      isAuthenticated: false,
      isAuthorized: false,
      refreshSession: () => {},
      signOut: () => {},
      can: () => false,
      canAny: () => false,
      hasRole: () => false,
    };
  }

  return context;
}
