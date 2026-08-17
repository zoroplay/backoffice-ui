"use client";

import type { ReactNode } from "react";
import { useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { getFirstAccessibleRoute, getRequiredPermissionForRoute } from "./navigation";

export default function RoutePermissionGate({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { can, isReady } = useAuth();

  const requiredPermission = useMemo(
    () => getRequiredPermissionForRoute(pathname),
    [pathname]
  );

  const fallbackPath = useMemo(() => {
    const dashboardPath = "/dashboard";

    if (pathname === dashboardPath) {
      return getFirstAccessibleRoute((permission) => {
        if (!permission) return true;
        return can(permission);
      });
    }

    return dashboardPath;
  }, [can, pathname]);

  const hasAccess = true; // !requiredPermission || can(requiredPermission); // Bypassed for UI building

  const isDenied =
    isReady &&
    Boolean(requiredPermission) &&
    !hasAccess;

  useEffect(() => {
    if (!isDenied || !requiredPermission) return;

    toast.error(`You do not have access to ${requiredPermission}.`);
    if (fallbackPath && fallbackPath !== pathname) {
      router.replace(fallbackPath);
    }
  }, [fallbackPath, isDenied, pathname, requiredPermission, router]);

  if (isDenied) {
    if (fallbackPath && fallbackPath !== pathname) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center rounded-2xl border border-gray-200 bg-white text-sm text-gray-500 shadow-theme-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
          Redirecting to an allowed page...
        </div>
      );
    }

    return (
      <div className="flex min-h-[60vh] items-center justify-center rounded-2xl border border-gray-200 bg-white text-sm text-gray-500 shadow-theme-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
        You do not have access to this page.
      </div>
    );
  }

  return <>{children}</>;
}
