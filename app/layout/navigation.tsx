"use client";

import React from "react";
import {
  CalenderIcon,
  GridIcon,
  GroupIcon,
  TableIcon,
  UserIcon,
} from "../icons/index";
import { Building2, Settings } from "lucide-react";
import { PermissionName } from "@/utils/rbac";

export type NavSubItem = {
  name: string;
  path: string;
  pro?: boolean;
  new?: boolean;
  permission?: string;
};

export type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  permission?: string;
  subItems?: NavSubItem[];
};

const topLevelPathFrom = (path: string) => {
  const [segment] = path.split("/").filter(Boolean);
  return segment ? `/${segment}` : "/";
};

const normalizePath = (path: string) => {
  if (!path) return "/";
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
};

export const navItems: NavItem[] = [
  {
    icon: <GridIcon />,
    name: "Dashboard",
    path: "/dashboard",
  },
  {
    icon: <Building2 size={20} />,
    name: "Clients",
    path: "/clients",
  },
  {
    icon: <CalenderIcon />,
    name: "Reporting & BI",
    permission: PermissionName.REPORTING_AND_BI,
    subItems: [
      { name: "Gaming Activities", path: "/report/gaming_activities" },
      { name: "Online Sales", path: "/report/online_sales" },
      { name: "Net Cash Report", path: "/report/net_cash_report" },
      { name: "Money Transactions", path: "/report/money_transactions" },
    ],
  },
  {
    icon: <TableIcon />,
    name: "Tickets",
    permission: PermissionName.TICKETS,
    subItems: [
      { name: "Exposure Monitor", path: "/tickets/exposure-monitor", permission: PermissionName.EXPOSURE_MONITOR },
    ],
  },
  {
    icon: <GroupIcon />,
    name: "Operator Network",
    permission: PermissionName.NETWORK,
    subItems: [
      { name: "Fund Account", path: "/network/fund-account" },
    ],
  },
  {
    icon: <UserIcon />,
    name: "User Management",
    permission: PermissionName.USER_MANAGEMENT,
    subItems: [
      { name: "Users", path: "/user-management/users", permission: PermissionName.USER_MANAGEMENT },
      { name: "Create Client", path: "/user-management/create-client", permission: PermissionName.USER_MANAGEMENT },
    ],
  },
  {
    icon: <Settings size={20} />,
    name: "Settings",
    path: "/settings",
  },
];

// The following modules were removed for the Global BO branch:
// - Banking
// - Bonus Management
// - Communications
// - Risk Management
// - Pools Management
// - Content Management
// - Casino
// - Promotions
// - Player Management
// - Lucky Balls
// - Jackpots
// - Virtual Sport


type RoutePermissionRule = {
  pathPrefix: string;
  permission: string;
};

const buildRoutePermissionRules = (items: NavItem[]) => {
  const rules: RoutePermissionRule[] = [];

  items.forEach((item) => {
    if (item.permission && item.path) {
      rules.push({ pathPrefix: normalizePath(item.path), permission: item.permission });
    }

    if (item.permission) {
      const sectionSeed = item.path ?? item.subItems?.[0]?.path;
      if (sectionSeed) {
        rules.push({
          pathPrefix: topLevelPathFrom(sectionSeed),
          permission: item.permission,
        });
      }
    }

    item.subItems?.forEach((subItem) => {
      const permission = subItem.permission ?? item.permission;
      if (!permission) return;

      rules.push({
        pathPrefix: normalizePath(subItem.path),
        permission,
      });
    });
  });

  return rules.sort((left, right) => right.pathPrefix.length - left.pathPrefix.length);
};

const routePermissionRules = buildRoutePermissionRules(navItems);

export function getRequiredPermissionForRoute(pathname: string) {
  const normalizedPath = normalizePath(pathname);
  const matchingRule = routePermissionRules.find(({ pathPrefix }) => {
    return (
      normalizedPath === pathPrefix || normalizedPath.startsWith(`${pathPrefix}/`)
    );
  });

  return matchingRule?.permission ?? null;
}

export function getFirstAccessibleRoute(
  canAccess: (permission?: string) => boolean
) {
  for (const item of navItems) {
    if (item.path && canAccess(item.permission)) {
      return item.path;
    }

    if (!item.subItems || !canAccess(item.permission)) {
      continue;
    }

    const firstAllowedSubItem = item.subItems.find((subItem) =>
      canAccess(subItem.permission ?? item.permission)
    );

    if (firstAllowedSubItem) {
      return firstAllowedSubItem.path;
    }
  }

  return null;
}
