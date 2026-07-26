"use client";

import React from "react";
import {
  CalenderIcon,
  ChatIcon,
  DollarLineIcon,
  FileIcon,
  GiftBoxIcon,
  GridIcon,
  GroupIcon,
  PencilIcon,
  PlugInIcon,
  ShootingStarIcon,
  SportsBallsIcon,
  TableIcon,
  UserCircleIcon,
  UserIcon,
  CasinoSlotIcon,
} from "../icons/index";
import { Gift } from "lucide-react";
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
    icon: <CalenderIcon />,
    name: "Reporting & BI",
    permission: PermissionName.REPORTING_AND_BI,
    subItems: [
      { name: "Gaming Activities", path: "/report/gaming_activities" },
      { name: "Online Sales", path: "/report/online_sales" },
      { name: "Net Cash Report", path: "/report/net_cash_report" },
      { name: "Retail Cash Report", path: "/report/retail_cash_report" },
      { name: "Money Transactions", path: "/report/money_transactions" },
      { name: "Tax Report", path: "/report/tax_report" },
    ],
  },
  {
    icon: <TableIcon />,
    name: "Tickets",
    permission: PermissionName.TICKETS,
    subItems: [
      { name: "Quick Bet Search", path: "/tickets/bet-search" },
      { name: "Bets History", path: "/tickets/bets-history" },
      { name: "Exposure Monitor", path: "/tickets/exposure-monitor", permission: PermissionName.EXPOSURE_MONITOR },
    ],
  },
  {
    icon: <UserCircleIcon />,
    name: "Player Management",
    permission: PermissionName.PLAYER_MANAGEMENT,
    subItems: [
      { name: "Player Search", path: "/player-management/player-search" },
      { name: "Online Players Report", path: "/player-management/online-players-report" },
      { name: "Registration Report", path: "/player-management/registration-report" },
      { name: "Player Segmentation", path: "/player-management/player-segmentation", permission: PermissionName.PLAYER_SEGMENTATION },
      { name: "Campaign Triggers", path: "/player-management/campaign-triggers", permission: PermissionName.PLAYER_SEGMENTATION },
      { name: "Inactive Players Report", path: "/player-management/inactive-players-report" },
      { name: "Frozen Account Report", path: "/player-management/frozen-account-report" },
    ],
  },
  {
    icon: <GroupIcon />,
    name: "Network",
    permission: PermissionName.NETWORK,
    subItems: [
      { name: "Agency List", path: "/network/agency-list" },
      { name: "Pending Requests", path: "/network/pending-requests" },
      { name: "Add New Agent", path: "/network/add-new-agent" },
      { name: "Commissions", path: "/network/commissions", permission: PermissionName.COMMISSION },
    ],
  },
  {
    icon: <DollarLineIcon />,
    name: "Banking",
    permission: PermissionName.BANKING,
    subItems: [
      { name: "Deposits/Withdrawals Manager", path: "/banking/deposits-withdrawals" },
      { name: "Retail Cash Sales", path: "/banking/retail-cash-sales" },
      { name: "CashFlow", path: "/banking/cashflow" },
    ],
  },
  {
    icon: <Gift />,
    name: "Bonus Management",
    permission: PermissionName.BONUS_MANAGEMENT,
    subItems: [
      { name: "Player Bonuses", path: "/bonus-management/player-bonuses" },
      { name: "Bonus Campaigns", path: "/bonus-management/bonus-campaigns" },
      { name: "Multibet Bonus", path: "/bonus-management/multibet-bonus" },
      { name: "Grant Mass Bonuses", path: "/bonus-management/grant-mass-bonuses" },
      { name: "Cashout", path: "/bonus-management/cashout", permission: PermissionName.CASHOUT_SETTINGS },
      { name: "CUT (X)", path: "/bonus-management/cut-x", permission: PermissionName.CUT_X_SETTINGS },
      { name: "Player Bonuses Report", path: "/bonus-management/player-bonuses-report" },
      { name: "Power Bonus Report", path: "/bonus-management/power-bonus-report" },
    ],
  },
  {
    icon: <ShootingStarIcon />,
    name: "Jackpots",
    permission: PermissionName.JACKPOT,
    subItems: [
      { name: "Weekly Jackpots", path: "/jackpots/weekly-jackpots" },
      { name: "Ticket Jackpots", path: "/jackpots/ticket-jackpots" },
      { name: "Tickets", path: "/jackpots/jackpot-tickets" },
    ],
  },
  {
    icon: <ChatIcon />,
    name: "Communications",
    permission: PermissionName.COMMUNICATIONS,
    subItems: [
      { name: "Player Messages", path: "/communications/player-messages" },
      { name: "Network Messsages", path: "/communications/network-messages" },
      { name: "Mass Inbox Messages", path: "/communications/mass-inbox-messages" },
      { name: "SMS settings", path: "/communications/sms-settings" },
    ],
  },
  {
    icon: <PencilIcon />,
    name: "Risk Management",
    permission: PermissionName.RISK_MANAGEMENT,
    subItems: [
      { name: "Betting Parameters", path: "/risk-management/betting-parameters", permission: PermissionName.NETWORK_SETTINGS },
      { name: "Liability", path: "/risk-management/liability" },
      { name: "Profitability", path: "/risk-management/profitability" },
      { name: "Manual Odds Adjustment", path: "/content-management/book-odds" },
      { name: "Event & Odds Margins", path: "/content-management/events" },
    ],
  },
  {
    icon: <SportsBallsIcon />,
    name: "Pools Management",
    permission: PermissionName.POOLS_MANAGEMENT,
    subItems: [
      { name: "Fixtures", path: "/pools-management/fixtures" },
      { name: "Tickets", path: "/pools-management/sales-overview" },
      { name: "Coupon Tickets", path: "/pools-management/coupon-sales" },
    ],
  },
  {
    icon: <FileIcon />,
    name: "Content Management",
    permission: PermissionName.CONTENT_MANAGEMENT,
    subItems: [
      { name: "Site Menu", path: "/content-management/site-menu" },
      { name: "Sports Menu", path: "/content-management/sports-menu" },
      { name: "Pages", path: "/content-management/pages" },
      { name: "Banners", path: "/content-management/banners" },
      { name: "Messaging", path: "/content-management/messaging" },
      { name: "Markets Manager", path: "/content-management/markets-manager" },
      { name: "Top Bets", path: "/content-management/top-bets" },
    ],
  },
  {
    icon: <CasinoSlotIcon />,
    name: "Casino",
    permission: PermissionName.CASINO,
    path: "/casino",
  },
  {
    icon: <GiftBoxIcon />,
    name: "Promotions",
    permission: PermissionName.PROMOTIONS,
    path: "/promotions",
  },
  {
    icon: <UserIcon />,
    name: "User Management",
    permission: PermissionName.USER_MANAGEMENT,
    subItems: [
      { name: "Users", path: "/user-management/users", permission: PermissionName.USER_MANAGEMENT },
      { name: "Roles & Permissions", path: "/user-management/roles-permissions", permission: PermissionName.ROLES_AND_PERMISSIONS },
      { name: "Activity Logs", path: "/user-management/activity-logs", permission: PermissionName.ACTIVITY_LOGS },
      { name: "Change Password", path: "/change-password" },
    ],
  },
];

export const othersItems: NavItem[] = [
  {
    icon: <PlugInIcon />,
    name: "Configurations",
    subItems: [
      { name: "General", path: "/configurations/general", permission: PermissionName.CONFIGURATIONS },
      { name: "Commission Settings", path: "/configurations/commission-settings", permission: PermissionName.CONFIGURATIONS },
      { name: "Commission Bonus Groups", path: "/configurations/commission-bonus-groups", permission: PermissionName.CONFIGURATIONS },
      { name: "Payment Methods", path: "/configurations/payment-methods", permission: PermissionName.CONFIGURATIONS },
      { name: "Priority Settings", path: "/configurations/sport-priorities", permission: PermissionName.CONFIGURATIONS },
      { name: "Market Settings", path: "/configurations/market-settings", permission: PermissionName.CONFIGURATIONS },
      { name: "Game Keys", path: "/configurations/game-keys", permission: PermissionName.CONFIGURATIONS },
      { name: "Tipster Settings", path: "/configurations/tipster-settings", permission: PermissionName.TIPSTER_SETTINGS },
      { name: "Exposure Monitor Settings", path: "/configurations/exposure-monitor-settings", permission: PermissionName.EXPOSURE_MONITOR_SETTINGS },
      { name: "Trust Threshold", path: "/configurations/trust-threshold", permission: PermissionName.CONFIGURATIONS },
    ],
  },
];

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

const routePermissionRules = buildRoutePermissionRules([...navItems, ...othersItems]);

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
  for (const item of [...navItems, ...othersItems]) {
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
