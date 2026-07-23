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
  LockIcon,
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
    permission: "Reporting and BI",
    subItems: [
      { name: "Gaming Activities", path: "/report/gaming_activities" },
      { name: "Network Sales", path: "/report/network_sales" },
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
    permission: "Tickets",
    subItems: [
      { name: "Quick Bet Search", path: "/tickets/bet-search" },
      { name: "Ticket On Hold", path: "/tickets/ticket-on-hold", permission: "Tickets on Hold" },
      { name: "Open Bet (Sports)", path: "/tickets/open_bet" },
      { name: "Bets History", path: "/tickets/bets-history" },
      { name: "Pending Cashout Bets", path: "/tickets/pending-cashout-bets" },
      { name: "Exposure Monitor", path: "/tickets/exposure-monitor", permission: "Exposure monitor" },
    ],
  },
  {
    icon: <UserCircleIcon />,
    name: "Player Management",
    permission: "Player Management",
    subItems: [
      { name: "Player Search", path: "/player-management/player-search" },
      { name: "Online Players Report", path: "/player-management/online-players-report" },
      { name: "Registration Report", path: "/player-management/registration-report" },
      { name: "Player Segmentation", path: "/player-management/player-segmentation", permission: "Player Segmentation" },
      { name: "Campaign Triggers", path: "/player-management/campaign-triggers", permission: "Player Segmentation" },
      { name: "Inactive Players Report", path: "/player-management/inactive-players-report" },
      { name: "Frozen Account Report", path: "/player-management/frozen-account-report" },
    ],
  },
  {
    icon: <GroupIcon />,
    name: "Network",
    permission: "Network",
    subItems: [
      { name: "Agency List", path: "/network/agency-list" },
      { name: "Pending Requests", path: "/network/pending-requests" },
      { name: "Add New Agent", path: "/network/add-new-agent" },
      { name: "Commissions", path: "/network/commissions", permission: "Commission" },
    ],
  },
  {
    icon: <DollarLineIcon />,
    name: "Banking",
    permission: "Banking",
    subItems: [
      { name: "Deposits/Withdrawals Manager", path: "/banking/deposits-withdrawals" },
      { name: "Retail Cash Sales", path: "/banking/retail-cash-sales" },
      { name: "CashFlow", path: "/banking/cashflow" },
    ],
  },
  {
    icon: <Gift />,
    name: "Bonus Management",
    permission: "Bonus Management",
    subItems: [
      { name: "Player Bonuses", path: "/bonus-management/player-bonuses" },
      { name: "Bonus Campaigns", path: "/bonus-management/bonus-campaigns" },
      { name: "Multibet Bonus", path: "/bonus-management/multibet-bonus" },
      { name: "Grant Mass Bonuses", path: "/bonus-management/grant-mass-bonuses" },
      { name: "Cashout", path: "/bonus-management/cashout", permission: "Cashout Settings" },
      { name: "CUT (X)", path: "/bonus-management/cut-x", permission: "Cut X settings" },
      { name: "Player Bonuses Report", path: "/bonus-management/player-bonuses-report" },
      { name: "Power Bonus Report", path: "/bonus-management/power-bonus-report" },
    ],
  },
  {
    icon: <ShootingStarIcon />,
    name: "Jackpots",
    subItems: [
      { name: "Weekly Jackpots", path: "/jackpots/weekly-jackpots" },
      { name: "Ticket Jackpots", path: "/jackpots/ticket-jackpots" },
      { name: "Tickets", path: "/jackpots/jackpot-tickets" },
    ],
  },
  {
    icon: <ChatIcon />,
    name: "Communications",
    permission: "Communications",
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
    permission: "Risk Management",
    subItems: [
      { name: "Betting Parameters", path: "/risk-management/betting-parameters", permission: "Network settings" },
      { name: "Liability", path: "/risk-management/liability" },
      { name: "Profitability", path: "/risk-management/profitability" },
      { name: "Manual Odds Adjustment", path: "/content-management/book-odds" },
      { name: "Event & Odds Margins", path: "/content-management/events" },
    ],
  },
  {
    icon: <SportsBallsIcon />,
    name: "Pools Management",
    subItems: [
      { name: "Fixtures", path: "/pools-management/fixtures" },
      { name: "Tickets", path: "/pools-management/tickets" },
      { name: "Coupon Tickets", path: "/pools-management/coupon-tickets" },
    ],
  },
  {
    icon: <FileIcon />,
    name: "Content Management",
    permission: "Content Management",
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
    path: "/casino",
  },
  {
    icon: <GiftBoxIcon />,
    name: "Promotions",
    path: "/promotions",
  },
  {
    icon: <UserIcon />,
    name: "User Management",
    permission: "User Management",
    subItems: [
      { name: "Users", path: "/user-management/users", permission: "User Management" },
      { name: "Roles & Permissions", path: "/user-management/roles-permissions", permission: "Roles and Permissions" },
      { name: "Activity Logs", path: "/user-management/activity-logs", permission: "Activity Logs" },
    ],
  },
];

export const othersItems: NavItem[] = [
  {
    icon: <PlugInIcon />,
    name: "Configurations",
    subItems: [
      { name: "General", path: "/configurations/general", permission: "Configurations" },
      { name: "Commission Settings", path: "/configurations/commission-settings", permission: "Configurations" },
      { name: "Commission Bonus Groups", path: "/configurations/commission-bonus-groups", permission: "Configurations" },
      { name: "Payment Methods", path: "/configurations/payment-methods", permission: "Configurations" },
      { name: "Trust Threshold", path: "/configurations/trust-threshold", permission: "Configurations" },
      { name: "Sport Priorities", path: "/configurations/sport-priorities", permission: "Configurations" },
      { name: "Market Settings", path: "/configurations/market-settings", permission: "Configurations" },
      { name: "Game Keys", path: "/configurations/game-keys", permission: "Configurations" },
      { name: "Tipster Settings", path: "/configurations/tipster-settings", permission: "Tipster Settings" },
      { name: "Exposure Monitor Settings", path: "/configurations/exposure-monitor-settings", permission: "Exposure Monitor Settings" },
    ],
  },
  {
    icon: <LockIcon />,
    name: "Change Password",
    path: "/change-password",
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
