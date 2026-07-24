"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { DateRangeFilter, defaultDateRange } from "@/components/common/DateRangeFilter";
import { FilterActions } from "@/components/common/FilterActions";
import { useTheme } from "@/context/ThemeContext";
import { dashboardApi } from "@/lib/api";
import { withAuth } from "@/utils/withAuth";
import type { Range } from "react-date-range";
import { LoadingState } from "@/components/common/LoadingState";
import { DashboardSummaryCards } from "@/components/dashboard/DashboardSummaryCards";
import { DashboardProductTabs } from "@/components/dashboard/DashboardProductTabs";
import { DashboardChart } from "@/components/dashboard/DashboardChart";
import { DashboardSidebarCards } from "@/components/dashboard/DashboardSidebarCards";
import { useTheme } from "@/context/ThemeContext";
import { dashboardApi } from "@/lib/api";
import { withAuth } from "@/utils/withAuth";
import type { Range } from "react-date-range";
import { LoadingState } from "@/components/common/LoadingState";

type DashboardProductTabKey = "overall" | "sport" | "agents" | "mobile";

type DashboardProductRow = {
  product: string;
  turnover: number;
  margin: number;
  ggr: number;
  bonusGiven: number;
  bonusSpent: number;
  ngr: number;
};

type DashboardFinancialRow = {
  label: string;
  value: string;
};

type RealtimeData = {
  onlinePlayers: number;
  newPlayers: number;
  totalPlayers: number;
};

type StatisticsChartPoint = {
  month: string;
  games: number;
  casino: number;
  sport: number;
  virtual: number;
};

const monthOrder = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const productLabelMap: Record<DashboardProductTabKey, string> = {
  overall: "Overall Gaming",
  sport: "Sport",
  agents: "Agents",
  mobile: "Mobile",
};

function Dashboard() {
  const { theme } = useTheme();
  const [dateRange, setDateRange] = useState<Range>(defaultDateRange);
  const [activeProductTab, setActiveProductTab] =
    useState<DashboardProductTabKey>("overall");

  const [overallRows, setOverallRows] = useState<DashboardProductRow[]>([]);
  const [sportRows, setSportRows] = useState<DashboardProductRow[]>([]);
  const [agentRows, setAgentRows] = useState<DashboardProductRow[]>([]);
  const [mobileRows, setMobileRows] = useState<DashboardProductRow[]>([]);

  const [realtimeData, setRealtimeData] = useState<RealtimeData>({
    onlinePlayers: 0,
    newPlayers: 0,
    totalPlayers: 0,
  });
  const [chartData, setChartData] = useState<StatisticsChartPoint[]>(
    monthOrder.map((month) => ({
      month: month.slice(0, 3),
      games: 0,
      casino: 0,
      sport: 0,
      virtual: 0,
    }))
  );
  const [financialCards, setFinancialCards] = useState<DashboardFinancialRow[]>([]);
  const [balanceCards, setBalanceCards] = useState<DashboardFinancialRow[]>([]);

  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isLoadingTabs, setIsLoadingTabs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalizedTheme: "light" | "dark" = theme === "dark" ? "dark" : "light";
  const isDark = normalizedTheme === "dark";

  const chartAxisColor = isDark ? "#98a2b3" : "#667085";
  const chartGridColor = isDark ? "rgba(152, 162, 179, 0.2)" : "rgba(209, 213, 219, 0.6)";
  const chartTooltipBg = isDark ? "#101828" : "#ffffff";
  const chartTooltipBorder = isDark ? "#1d2939" : "#e5e7eb";

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
      }),
    []
  );

  const percentFormatter = (value: number) => `${value.toFixed(1)}%`;

  const toNumber = (value: unknown): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const parseMargin = (value: unknown): number => {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const parsed = Number(value.replace("%", "").trim());
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  };

  const fmtDate = (date?: Date): string => {
    if (!date) return "";
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const mapProductRows = useCallback((response: unknown): DashboardProductRow[] => {
    const root = (response as { data?: unknown })?.data ?? response;
    const list =
      ((root as { data?: unknown })?.data as unknown[]) ||
      (Array.isArray(root) ? root : []);

    if (!Array.isArray(list)) return [];
    return list.map((row) => {
      const rec = (row as Record<string, unknown>) ?? {};
      return {
        product: String(rec.product ?? "-"),
        turnover: toNumber(rec.turnover),
        margin: parseMargin(rec.margin),
        ggr: toNumber(rec.ggr),
        bonusGiven: toNumber(rec.bonusGiven),
        bonusSpent: toNumber(rec.bonusSpent),
        ngr: toNumber(rec.ngr),
      };
    });
  }, []);

  const mapStatistics = useCallback((response: unknown): StatisticsChartPoint[] => {
    const root = (response as { data?: unknown })?.data ?? response;
    const rows =
      ((root as { data?: unknown })?.data as unknown[]) ||
      (Array.isArray(root) ? root : []);

    const points = monthOrder.map((month) => ({
      month: month.slice(0, 3),
      games: 0,
      casino: 0,
      sport: 0,
      virtual: 0,
    }));

    if (!Array.isArray(rows)) return points;

    rows.forEach((item) => {
      const rec = (item as Record<string, unknown>) ?? {};
      const product = String(rec.product ?? "").toLowerCase();
      const monthlyData = (rec.monthlyData as unknown[]) ?? [];

      monthlyData.forEach((entry) => {
        const e = (entry as Record<string, unknown>) ?? {};
        const month = String(e.month ?? "");
        const monthIndex = monthOrder.findIndex(
          (label) => label.toLowerCase() === month.toLowerCase()
        );
        if (monthIndex < 0) return;
        const turnover = toNumber(e.turnover);

        if (product.includes("game")) points[monthIndex].games = turnover;
        if (product.includes("casino")) points[monthIndex].casino = turnover;
        if (product.includes("sport")) points[monthIndex].sport = turnover;
        if (product.includes("virtual")) points[monthIndex].virtual = turnover;
      });
    });

    return points;
  }, []);

  const loadTabData = useCallback(
    async (range: Range) => {
      setIsLoadingTabs(true);
      setError(null);
      try {
        const params = {
          from: fmtDate(range.startDate),
          to: fmtDate(range.endDate),
        };

        const [overallRes, sportsRes, shopRes, onlineRes] = await Promise.all([
          dashboardApi.getOverallGaming(params),
          dashboardApi.getSportsData(params),
          dashboardApi.getShopData(params),
          dashboardApi.getOnlineData(params),
        ]);

        setOverallRows(mapProductRows(overallRes));
        setSportRows(mapProductRows(sportsRes));
        setAgentRows(mapProductRows(shopRes));
        setMobileRows(mapProductRows(onlineRes));
      } catch (err) {
        const message =
          (err as { message?: string })?.message ?? "Failed to fetch dashboard data";
        setError(message);
        setOverallRows([]);
        setSportRows([]);
        setAgentRows([]);
        setMobileRows([]);
      } finally {
        setIsLoadingTabs(false);
      }
    },
    [mapProductRows]
  );

  const loadStaticDashboardData = useCallback(async () => {
    try {
      const [realtimeRes, balanceRes, statsRes, financialRes] = await Promise.all([
        dashboardApi.getRealtimeData(),
        dashboardApi.getPlayerBalance(),
        dashboardApi.getStatistics(),
        dashboardApi.getFinancialPerformance(),
      ]);

      const realtimeRoot = (realtimeRes as Record<string, unknown>) ?? {};
      const realtimePayload =
        ((realtimeRoot.data as Record<string, unknown>) ??
          (realtimeRoot.result as Record<string, unknown>) ??
          realtimeRoot) as Record<string, unknown>;

      setRealtimeData({
        onlinePlayers: toNumber(realtimePayload.onlinePlayers),
        newPlayers: toNumber(realtimePayload.newPlayers),
        totalPlayers: toNumber(realtimePayload.totalPlayers),
      });

      const balanceRoot =
        ((balanceRes as { data?: unknown })?.data as Record<string, unknown>) ??
        (balanceRes as Record<string, unknown>) ??
        {};
      setBalanceCards([
        {
          label: "Total Online Player Balance",
          value: currencyFormatter.format(toNumber(balanceRoot.totalOnlinePlayerBalance)),
        },
        {
          label: "Total Online Player Bonus",
          value: currencyFormatter.format(toNumber(balanceRoot.totalOnlinePlayerBonus)),
        },
        {
          label: "Total Retail Balance",
          value: currencyFormatter.format(toNumber(balanceRoot.totalRetailBalance)),
        },
        {
          label: "Total Retail Trust Balance",
          value: currencyFormatter.format(toNumber(balanceRoot.totalRetailTrustBalance)),
        },
      ]);

      const finRoot =
        ((financialRes as { data?: unknown })?.data as Record<string, unknown>) ??
        (financialRes as Record<string, unknown>) ??
        {};
      setFinancialCards([
        {
          label: "Total Deposits",
          value: currencyFormatter.format(toNumber(finRoot.totalDeposit)),
        },
        {
          label: "Total Withdrawals",
          value: currencyFormatter.format(toNumber(finRoot.totalWithdrawal)),
        },
      ]);

      setChartData(mapStatistics(statsRes));
    } catch (err) {
      const message =
        (err as { message?: string })?.message ??
        "Failed to fetch dashboard summary data";
      setError(message);
      setRealtimeData({
        onlinePlayers: 0,
        newPlayers: 0,
        totalPlayers: 0,
      });
      setFinancialCards([]);
      setBalanceCards([]);
    }
  }, [currencyFormatter, mapStatistics]);

  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      setIsLoadingDashboard(true);
      await Promise.all([loadTabData(defaultDateRange), loadStaticDashboardData()]);
      if (!cancelled) setIsLoadingDashboard(false);
    };
    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [loadStaticDashboardData, loadTabData]);

  const handleClearFilters = () => {
    setDateRange(defaultDateRange);
    void loadTabData(defaultDateRange);
  };

  const handleApplyFilters = () => {
    void loadTabData(dateRange);
  };

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Home · Dashboard" />

      {/* <div>
        <button
          onClick={demo}
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          Run Demo
        </button>
      </div> */}

      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Operational Overview
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Track turnover, player activity, and product performance in real-time.
            </p>
          </div>
        </div>

        <div className="mt-6 flex w-full flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase text-gray-500 dark:text-gray-400">
              Date Range
            </p>
            <DateRangeFilter range={dateRange} onChange={setDateRange} />
          </div>
          <div className="w-full md:w-auto">
            <FilterActions
              onSearch={handleApplyFilters}
              onClear={handleClearFilters}
              isLoading={isLoadingTabs}
            />
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      ) : null}

      {isLoadingDashboard ? <LoadingState className="py-8" /> : null}

      <DashboardSummaryCards metrics={summaryCards} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2.3fr),minmax(0,1fr)]">
        <div className="space-y-6 min-w-0">
          <DashboardProductTabs
            activeTab={activeProductTab}
            onTabChange={setActiveProductTab}
            productTabs={productTabs}
            columns={productColumns}
            isLoading={isLoadingTabs}
          />

          <DashboardChart
            data={chartData}
            isDark={isDark}
            chartAxisColor={chartAxisColor}
            chartGridColor={chartGridColor}
            chartTooltipBg={chartTooltipBg}
            chartTooltipBorder={chartTooltipBorder}
          />
        </div>

        <DashboardSidebarCards
          realtimeData={realtimeData}
          financialCards={financialCards}
          balanceCards={balanceCards}
        />
      </div>
    </div>
  );
}

export default withAuth(Dashboard);
