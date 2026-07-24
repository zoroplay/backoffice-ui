"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { DateRangeFilter } from "@/components/common/DateRangeFilter";
import { FilterActions } from "@/components/common/FilterActions";
import { DataTable } from "@/components/tables/DataTable";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";
import { withAuth } from "@/utils/withAuth";
import type { Range } from "react-date-range";

import {
  chartColor,
  fetchDashboardFinancial,
  fetchDashboardPlayerBalances,
  fetchDashboardProductRows,
  fetchDashboardRealtime,
  fetchDashboardStatistics,
  fetchDashboardStats,
  type DashboardChartPoint,
  type DashboardChartSeries,
  type DashboardFilter,
  type DashboardPlayerBalanceSnapshot,
  type DashboardProductRow,
  type DashboardRealtimeSnapshot,
  type DashboardStatsSnapshot,
  type DashboardFinancialSnapshot,
} from "./liveDashboard";

type Period =
  | "today"
  | "yesterday"
  | "current_week"
  | "last_week"
  | "current_month"
  | "last_month"
  | "last_30_days"
  | "date_range";

type DashboardProductTabKey = "overall" | "sport" | "agents" | "mobile";

const realtimeAccentPalette = [
  "bg-emerald-400/90",
  "bg-brand-500/90",
  "bg-orange-400/90",
  "bg-sky-400/90",
  "bg-purple-400/90",
] as const;

const periodOptions: Array<{ value: Period; label: string }> = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "current_week", label: "Current Week" },
  { value: "last_week", label: "Last Week" },
  { value: "current_month", label: "Current Month" },
  { value: "last_month", label: "Last Month" },
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "date_range", label: "Date Range" },
];

const emptyRealtime: DashboardRealtimeSnapshot = {
  onlinePlayers: 0,
  newPlayers: 0,
  totalPlayers: 0,
  todayBets: 0,
  totalBets: 0,
};

const emptyStats: DashboardStatsSnapshot = {
  realtime: {},
  openBets: {
    single: 0,
    combo: 0,
  },
  poolRow: null,
};

const emptyFinancial: DashboardFinancialSnapshot = {
  totalDeposit: 0,
  totalWithdrawal: 0,
};

const emptyBalances: DashboardPlayerBalanceSnapshot = {
  totalOnlinePlayerBalance: 0,
  totalOnlinePlayerBonus: 0,
  totalRetailBalance: 0,
  totalRetailTrustBalance: 0,
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatApiDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfIsoWeek(date: Date) {
  const next = new Date(date);
  const day = next.getDay() || 7;
  next.setDate(next.getDate() - day + 1);
  return next;
}

function createRange(startDate: Date, endDate: Date): Range {
  return {
    startDate,
    endDate,
    key: "selection",
  };
}

function filterFromPeriod(period: Period): { filter: DashboardFilter; range: Range } {
  const now = new Date();
  let startDate = now;
  let endDate = now;

  if (period === "yesterday") {
    startDate = addDays(now, -1);
    endDate = addDays(now, -1);
  } else if (period === "current_week") {
    startDate = startOfIsoWeek(now);
    endDate = addDays(startDate, 6);
  } else if (period === "last_week") {
    startDate = addDays(startOfIsoWeek(now), -7);
    endDate = addDays(startDate, 6);
  } else if (period === "current_month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  } else if (period === "last_month") {
    startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    endDate = new Date(now.getFullYear(), now.getMonth(), 0);
  } else if (period === "last_30_days") {
    startDate = addDays(now, -30);
    endDate = now;
  }

  return {
    filter: {
      period,
      from: formatApiDate(startDate),
      to: formatApiDate(endDate),
    },
    range: createRange(startDate, endDate),
  };
}

function defaultState() {
  return filterFromPeriod("today");
}

function money(formatter: Intl.NumberFormat, value: number) {
  return formatter.format(Number(value || 0));
}

function numberDisplay(value: number) {
  return Number(value || 0).toLocaleString();
}

function buildProductColumns(
  formatter: Intl.NumberFormat,
  includeWinnings: boolean
): ColumnDef<DashboardProductRow>[] {
  const base: ColumnDef<DashboardProductRow>[] = [
    {
      accessorKey: "product",
      header: () => <span className="text-xs font-semibold uppercase tracking-wide">Product</span>,
      cell: ({ row }) => <span className="font-semibold">{row.original.product}</span>,
    },
    {
      accessorKey: "turnover",
      header: () => <span className="text-xs font-semibold uppercase tracking-wide">Turnover</span>,
      cell: ({ row }) => money(formatter, row.original.turnover),
    },
  ];

  if (includeWinnings) {
    base.push({
      accessorKey: "winnings",
      header: () => <span className="text-xs font-semibold uppercase tracking-wide">Winnings</span>,
      cell: ({ row }) => money(formatter, row.original.winnings),
    });
  }

  return [
    ...base,
    {
      accessorKey: "marginDisplay",
      header: () => <span className="text-xs font-semibold uppercase tracking-wide">Margin %</span>,
      cell: ({ row }) => row.original.marginDisplay,
    },
    {
      accessorKey: "ggr",
      header: () => <span className="text-xs font-semibold uppercase tracking-wide">GGR</span>,
      cell: ({ row }) => money(formatter, row.original.ggr),
    },
    {
      accessorKey: "bonusGiven",
      header: () => <span className="text-xs font-semibold uppercase tracking-wide">Bonus Given</span>,
      cell: ({ row }) => money(formatter, row.original.bonusGiven),
    },
    {
      accessorKey: "bonusSpent",
      header: () => <span className="text-xs font-semibold uppercase tracking-wide">Bonus Spent</span>,
      cell: ({ row }) => money(formatter, row.original.bonusSpent),
    },
    {
      accessorKey: "ngr",
      header: () => <span className="text-xs font-semibold uppercase tracking-wide">NGR</span>,
      cell: ({ row }) => <span className="font-semibold">{money(formatter, row.original.ngr)}</span>,
    },
  ];
}

function exportRows(
  rows: DashboardProductRow[],
  fileName: string,
  includeWinnings: boolean
) {
  const header = includeWinnings
    ? ["Product", "Turnover", "Winnings", "Margin(%)", "GGR", "Bonus Given", "Bonus Spent", "NGR"]
    : ["Product", "Turnover", "Margin(%)", "GGR", "Bonus Given", "Bonus Spent", "NGR"];

  const body = rows.map((row) =>
    includeWinnings
      ? [
          row.product,
          row.turnover,
          row.winnings,
          row.marginDisplay,
          row.ggr,
          row.bonusGiven,
          row.bonusSpent,
          row.ngr,
        ]
      : [
          row.product,
          row.turnover,
          row.marginDisplay,
          row.ggr,
          row.bonusGiven,
          row.bonusSpent,
          row.ngr,
        ]
  );

  const csv = [header, ...body]
    .map((line) => line.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function FinancialCards({
  rows,
}: {
  rows: Array<{ label: string; value: string }>;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {rows.map((metric) => (
        <div
          key={metric.label}
          className="rounded-xl border border-gray-100 bg-gradient-to-br from-white via-white to-gray-50 p-4 shadow-sm dark:border-gray-800 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {metric.label}
          </p>
          <p className="mt-2 text-xl font-semibold text-gray-900 dark:text-gray-100">
            {metric.value}
          </p>
        </div>
      ))}
    </div>
  );
}

function DashboardPage() {
  const { theme } = useTheme();
  const [state, setState] = useState(defaultState);
  const [activeProductTab, setActiveProductTab] =
    useState<DashboardProductTabKey>("overall");
  const [loading, setLoading] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);
  const [overallRows, setOverallRows] = useState<DashboardProductRow[]>([]);
  const [sportRows, setSportRows] = useState<DashboardProductRow[]>([]);
  const [agentRows, setAgentRows] = useState<DashboardProductRow[]>([]);
  const [mobileRows, setMobileRows] = useState<DashboardProductRow[]>([]);
  const [realtime, setRealtime] = useState<DashboardRealtimeSnapshot>(emptyRealtime);
  const [stats, setStats] = useState<DashboardStatsSnapshot>(emptyStats);
  const [financial, setFinancial] = useState<DashboardFinancialSnapshot>(emptyFinancial);
  const [balances, setBalances] = useState<DashboardPlayerBalanceSnapshot>(emptyBalances);
  const [chartPoints, setChartPoints] = useState<DashboardChartPoint[]>([]);
  const [chartSeries, setChartSeries] = useState<DashboardChartSeries[]>([]);

  const normalizedTheme: "light" | "dark" = theme === "dark" ? "dark" : "light";
  const isDark = normalizedTheme === "dark";

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 0,
      }),
    []
  );

  const currentRows = useMemo(() => {
    if (activeProductTab === "sport") return sportRows;
    if (activeProductTab === "agents") return agentRows;
    if (activeProductTab === "mobile") return mobileRows;
    return overallRows;
  }, [activeProductTab, overallRows, sportRows, agentRows, mobileRows]);

  const productColumns = useMemo(
    () => buildProductColumns(currencyFormatter, activeProductTab === "overall"),
    [activeProductTab, currencyFormatter]
  );

  const summaryMetrics = useMemo(() => {
    const total = overallRows.reduce(
      (accumulator, row) => ({
        turnover: accumulator.turnover + row.turnover,
        ggr: accumulator.ggr + row.ggr,
        bonusSpent: accumulator.bonusSpent + row.bonusSpent,
        ngr: accumulator.ngr + row.ngr,
      }),
      { turnover: 0, ggr: 0, bonusSpent: 0, ngr: 0 }
    );

    return [
      { id: "turnover", label: "Total Turnover", value: money(currencyFormatter, total.turnover) },
      { id: "ggr", label: "Gross Gaming Revenue", value: money(currencyFormatter, total.ggr) },
      { id: "bonus", label: "Bonus Spent", value: money(currencyFormatter, total.bonusSpent) },
      { id: "ngr", label: "Net Gaming Revenue", value: money(currencyFormatter, total.ngr) },
    ];
  }, [currencyFormatter, overallRows]);

  const realtimeMetrics = useMemo(
    () => [
      { label: "Online Players", value: numberDisplay(realtime.onlinePlayers) },
      { label: "New Players", value: numberDisplay(realtime.newPlayers) },
      { label: "Total Players", value: numberDisplay(realtime.totalPlayers) },
      { label: "Today's Bets", value: numberDisplay(realtime.todayBets) },
      { label: "Total Bets", value: numberDisplay(realtime.totalBets) },
    ],
    [realtime]
  );

  const financialRows = useMemo(
    () => [
      { label: "Deposits", value: money(currencyFormatter, financial.totalDeposit) },
      { label: "Withdrawals", value: money(currencyFormatter, financial.totalWithdrawal) },
      {
        label: "Net Cash",
        value: money(currencyFormatter, financial.totalDeposit - financial.totalWithdrawal),
      },
    ],
    [currencyFormatter, financial]
  );

  const balanceRows = useMemo(
    () => [
      {
        label: "Sports Real Balance",
        value: money(currencyFormatter, balances.totalOnlinePlayerBalance),
      },
      {
        label: "Sports Bonus Balance",
        value: money(currencyFormatter, balances.totalOnlinePlayerBonus),
      },
      {
        label: "Network Balance",
        value: money(currencyFormatter, balances.totalRetailBalance),
      },
      {
        label: "Network Trust Balance",
        value: money(currencyFormatter, balances.totalRetailTrustBalance),
      },
    ],
    [balances, currencyFormatter]
  );

  const loadFilterData = useCallback(async (filter: DashboardFilter) => {
    setLoading(true);

    try {
      const [overall, sport, agents, mobile, nextStats] = await Promise.all([
        fetchDashboardProductRows(`/admin/dashboard/overall-gamin/${process.env.NEXT_PUBLIC_CLIENT_ID ?? ""}`, filter),
        fetchDashboardProductRows(`/admin/dashboard/sports-data/${process.env.NEXT_PUBLIC_CLIENT_ID ?? ""}`, filter),
        fetchDashboardProductRows(`/admin/dashboard/shop-data/${process.env.NEXT_PUBLIC_CLIENT_ID ?? ""}`, filter),
        fetchDashboardProductRows(`/admin/dashboard/online-data/${process.env.NEXT_PUBLIC_CLIENT_ID ?? ""}`, filter),
        fetchDashboardStats(filter),
      ]);

      setOverallRows(nextStats.poolRow ? [...overall, nextStats.poolRow] : overall);
      setSportRows(sport);
      setAgentRows(agents);
      setMobileRows(mobile);
      setStats(nextStats);
      setRealtime((current) => ({
        ...current,
        todayBets: Number(nextStats.realtime.todays_bets ?? 0),
        totalBets: Number(nextStats.realtime.total_bets ?? 0),
      }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to refresh dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRealtimePanels = useCallback(async () => {
    try {
      const [realtimeSnapshot, financialSnapshot, balanceSnapshot] =
        await Promise.all([
          fetchDashboardRealtime(),
          fetchDashboardFinancial(),
          fetchDashboardPlayerBalances(),
        ]);

      setRealtime((current) => ({ ...current, ...realtimeSnapshot }));
      setFinancial(financialSnapshot);
      setBalances(balanceSnapshot);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load dashboard panels.");
    }
  }, []);

  const loadStaticData = useCallback(async () => {
    setBootLoading(true);

    try {
      const statistics = await fetchDashboardStatistics();
      setChartPoints(statistics.chartPoints);
      setChartSeries(statistics.chartSeries);
      await loadRealtimePanels();
    } finally {
      setBootLoading(false);
    }
  }, [loadRealtimePanels]);

  useEffect(() => {
    void Promise.all([loadStaticData(), loadFilterData(state.filter)]);
  }, [loadFilterData, loadStaticData]);

  const chartAxisColor = isDark ? "#98a2b3" : "#667085";
  const chartGridColor = isDark ? "rgba(152, 162, 179, 0.2)" : "rgba(209, 213, 219, 0.6)";
  const chartTooltipBg = isDark ? "#101828" : "#ffffff";
  const chartTooltipBorder = isDark ? "#1d2939" : "#e5e7eb";

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Home · Dashboard" />

      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Operational Overview
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Live dashboard wired to the Nuxt reporting endpoints for product turnover,
              realtime activity, balances, and betting stats.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-[220px,1fr,auto] xl:items-end">
          <div>
            <p className="mb-2 text-sm font-medium text-gray-500 dark:text-gray-400">Period</p>
            <select
              value={state.filter.period}
              onChange={(event) => {
                const next = filterFromPeriod(event.target.value as Period);
                setState(next);
              }}
              className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-500 dark:text-gray-400">Date Range</p>
            <DateRangeFilter
              range={state.range}
              onChange={(range) => {
                if (!range.startDate || !range.endDate) return;
                setState({
                  filter: {
                    period: "date_range",
                    from: formatApiDate(range.startDate),
                    to: formatApiDate(range.endDate),
                  },
                  range,
                });
              }}
            />
          </div>

          <div className="w-full md:w-auto">
            <FilterActions
              onSearch={() =>
                void Promise.all([loadFilterData(state.filter), loadRealtimePanels()])
              }
              onClear={() => {
                const next = defaultState();
                setState(next);
                void Promise.all([loadFilterData(next.filter), loadRealtimePanels()]);
              }}
              isLoading={loading}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryMetrics.map((metric) => (
          <div
            key={metric.id}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950"
          >
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{metric.label}</p>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2.3fr),minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <Tabs
              value={activeProductTab}
              onValueChange={(value) => setActiveProductTab(value as DashboardProductTabKey)}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    Product Turnover Snapshot
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Uses the same product endpoints as the Nuxt dashboard tabs.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <TabsList className="hidden rounded-full border border-gray-200 bg-transparent p-1 md:flex dark:border-gray-800">
                    <TabsTrigger value="overall" className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wide data-[state=active]:bg-brand-500 data-[state=active]:text-white">
                      Overall Gaming
                    </TabsTrigger>
                    <TabsTrigger value="sport" className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wide data-[state=active]:bg-brand-500 data-[state=active]:text-white">
                      Sport
                    </TabsTrigger>
                    <TabsTrigger value="agents" className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wide data-[state=active]:bg-brand-500 data-[state=active]:text-white">
                      Agents
                    </TabsTrigger>
                    <TabsTrigger value="mobile" className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wide data-[state=active]:bg-brand-500 data-[state=active]:text-white">
                      Mobile
                    </TabsTrigger>
                  </TabsList>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={loading || !currentRows.length}
                    startIcon={<Download size={14} />}
                    onClick={() =>
                      exportRows(
                        currentRows,
                        `${activeProductTab}_dashboard.csv`,
                        activeProductTab === "overall"
                      )
                    }
                  >
                    Export
                  </Button>
                </div>
              </div>
              {(["overall", "sport", "agents", "mobile"] as DashboardProductTabKey[]).map((tab) => (
                <TabsContent key={tab} value={tab} className="px-5 pb-5 pt-4">
                  <DataTable
                    columns={productColumns}
                    data={
                      tab === "overall"
                        ? overallRows
                        : tab === "sport"
                          ? sportRows
                          : tab === "agents"
                            ? agentRows
                            : mobileRows
                    }
                  />
                </TabsContent>
              ))}
            </Tabs>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  Overall Turnover (YTD)
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Loaded from `/admin/dashboard/statistics/{'{clientId}'}` just like Nuxt.
                </p>
              </div>
              <Badge variant="light" color="info" size="sm">
                YTD
              </Badge>
            </div>
            <div className="mt-5 h-[320px] w-full min-w-0">
              {bootLoading ? (
                <div className="flex h-full items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                  Loading turnover chart...
                </div>
              ) : chartPoints.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartPoints} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid stroke={chartGridColor} strokeDasharray="4 6" />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: chartAxisColor, fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: chartAxisColor, fontSize: 12 }}
                    />
                    <Tooltip
                      cursor={{
                        fill: isDark ? "rgba(148, 163, 184, 0.08)" : "rgba(59, 130, 246, 0.08)",
                      }}
                      contentStyle={{
                        background: chartTooltipBg,
                        border: `1px solid ${chartTooltipBorder}`,
                        borderRadius: "12px",
                      }}
                    />
                    {chartSeries.map((series, index) =>
                      series.type === "bar" ? (
                        <Bar
                          key={series.key}
                          dataKey={series.key}
                          fill={chartColor(series.label, index)}
                          radius={[6, 6, 0, 0]}
                          name={series.label}
                        />
                      ) : (
                        <Area
                          key={series.key}
                          type="monotone"
                          dataKey={series.key}
                          stroke={chartColor(series.label, index)}
                          fill={`${chartColor(series.label, index)}33`}
                          strokeWidth={2}
                          name={series.label}
                        />
                      )
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                  No turnover data available.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Realtime Data</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {realtimeMetrics.map((metric, index) => {
                const accent = realtimeAccentPalette[index % realtimeAccentPalette.length];
                return (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-gray-100 bg-white/80 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950/80"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {metric.label}
                      </span>
                      <span
                        className={cn(
                          "h-2.5 w-2.5 rounded-full ring-2 ring-white/80 dark:ring-gray-950",
                          accent
                        )}
                      />
                    </div>
                    <p className="mt-3 text-xl font-semibold text-gray-900 dark:text-gray-100">
                      {metric.value}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Open Bets</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Backed by `{process.env.NEXT_PUBLIC_CLIENT_ID ?? "clientId"}/admin/stats`.
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Single Bets
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Combo Bets
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="px-4 py-4 text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {numberDisplay(stats.openBets.single)}
                    </td>
                    <td className="px-4 py-4 text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {numberDisplay(stats.openBets.combo)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Financial Performance
            </h3>
            <div className="mt-4">
              <FinancialCards rows={financialRows} />
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Player Balances
            </h3>
            <div className="mt-4">
              <FinancialCards rows={balanceRows} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default withAuth(DashboardPage);
