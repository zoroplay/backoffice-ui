"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Calendar, Search, X } from "lucide-react";

import { POSTREQUEST } from "@/utils/base_request";
import type { Agency } from "@/app/(admin)/network/agency-list/columns";

type Period =
  | "today"
  | "yesterday"
  | "current_week"
  | "last_week"
  | "current_month"
  | "last_month"
  | "last_30_days"
  | "date_range";

type GroupBy =
  | "bet_type"
  | "sports"
  | "tournaments"
  | "markets"
  | "user_id"
  | "product_type"
  | "day"
  | "month"
  | "client_type"
  | "event_type";

type FilterState = {
  period: Period;
  username: string;
  from: string;
  to: string;
  bet_type: string;
  event_type: string;
  display_type: "real" | "bonus";
  sport: string;
  league: string;
  market: string;
  state: string;
  product_type: string;
  client_type: string;
  group_by: GroupBy;
  clientID: string;
  userId: string;
};

type AgentGamingActivityRow = {
  id: string;
  username: string;
  period: string;
  source: string;
  eventType: string;
  betType: string;
  product: string;
  sport: string;
  tournament: string;
  marketName: string;
  totalTickets: number;
  turnover: number;
  payout: number;
  ggr: number;
  totalDeposit: number | null;
  bonus: number;
};

type Totals = {
  totalTickets: number;
  totalStake: number;
  totalWinnings: number;
  totalDeposit: number;
};

const periodOptions: { value: Period; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "current_week", label: "Current Week" },
  { value: "last_week", label: "Last Week" },
  { value: "current_month", label: "Current Month" },
  { value: "last_month", label: "Last Month" },
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "date_range", label: "Date Range" },
];

const groupOptions: { value: GroupBy; label: string }[] = [
  { value: "bet_type", label: "Bet Type" },
  { value: "sports", label: "Sport" },
  { value: "tournaments", label: "League" },
  { value: "markets", label: "Market" },
  { value: "user_id", label: "Player" },
  { value: "product_type", label: "Product" },
  { value: "day", label: "Day" },
  { value: "month", label: "Month" },
  { value: "client_type", label: "Client Type" },
  { value: "event_type", label: "Pre-Match/Live" },
];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatLegacyDateTime(date: Date) {
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function startOfIsoWeek(date: Date) {
  const copy = startOfDay(date);
  const day = copy.getDay() || 7;
  copy.setDate(copy.getDate() - day + 1);
  return copy;
}

function endOfIsoWeek(date: Date) {
  const copy = startOfIsoWeek(date);
  copy.setDate(copy.getDate() + 6);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
}

function addMonths(date: Date, months: number) {
  const copy = new Date(date);
  copy.setMonth(copy.getMonth() + months);
  return copy;
}

function rangeForPeriod(period: Period) {
  const today = new Date();
  switch (period) {
    case "yesterday":
      return {
        from: formatLegacyDateTime(startOfDay(addDays(today, -1))),
        to: formatLegacyDateTime(endOfDay(addDays(today, -1))),
      };
    case "current_week":
      return {
        from: formatLegacyDateTime(startOfIsoWeek(today)),
        to: formatLegacyDateTime(endOfIsoWeek(today)),
      };
    case "last_week": {
      const lastWeek = addDays(today, -7);
      return {
        from: formatLegacyDateTime(startOfIsoWeek(lastWeek)),
        to: formatLegacyDateTime(endOfIsoWeek(lastWeek)),
      };
    }
    case "current_month":
      return {
        from: formatLegacyDateTime(startOfMonth(today)),
        to: formatLegacyDateTime(endOfMonth(today)),
      };
    case "last_month": {
      const lastMonth = addMonths(today, -1);
      return {
        from: formatLegacyDateTime(startOfMonth(lastMonth)),
        to: formatLegacyDateTime(endOfMonth(lastMonth)),
      };
    }
    case "last_30_days":
      return {
        from: formatLegacyDateTime(startOfDay(addDays(today, -30))),
        to: formatLegacyDateTime(endOfDay(today)),
      };
    case "today":
    case "date_range":
    default:
      return {
        from: formatLegacyDateTime(startOfDay(today)),
        to: formatLegacyDateTime(endOfDay(today)),
      };
  }
}

function defaultFilters(agentId: string): FilterState {
  return {
    period: "today",
    username: "",
    ...rangeForPeriod("today"),
    bet_type: "",
    event_type: "",
    display_type: "real",
    sport: "",
    league: "",
    market: "",
    state: "",
    product_type: "sports",
    client_type: "",
    group_by: "day",
    clientID: process.env.NEXT_PUBLIC_CLIENT_ID ?? "",
    userId: agentId,
  };
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, any>)
    : {};
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function money(value: number) {
  return `NGN ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function calcMargin(turnover: number, winnings: number) {
  if (!winnings || !turnover) return "100%";
  return `${(((turnover - winnings) / turnover) * 100).toFixed(2)}%`;
}

function calcGgr(turnover: number, winnings: number) {
  return winnings ? turnover - winnings : turnover;
}

function calcNgr(row: AgentGamingActivityRow) {
  return row.turnover - row.payout - row.bonus;
}

function displayMonth(value: string) {
  const date = new Date(`${value}-01`);
  if (Number.isNaN(date.getTime())) return value || "-";
  return date.toLocaleString("en", { month: "short", year: "numeric" });
}

function formatGroupDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || "-";
  return date.toLocaleDateString("en", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function groupLabel(row: AgentGamingActivityRow, groupBy: GroupBy) {
  switch (groupBy) {
    case "day":
      return formatGroupDate(row.period);
    case "month":
      return displayMonth(row.period);
    case "client_type":
      return row.source;
    case "bet_type":
      return row.betType;
    case "product_type":
      return row.product;
    case "sports":
      return row.sport;
    case "tournaments":
      return row.tournament;
    case "markets":
      return row.marketName;
    case "event_type":
      return row.eventType;
    case "user_id":
      return row.username;
    default:
      return row.period || "-";
  }
}

function mapRow(itemValue: unknown, index: number): AgentGamingActivityRow {
  const item = asRecord(itemValue);
  const turnover = toNumber(item.turnover ?? item.totalStake);
  const payout = toNumber(item.payout ?? item.totalWinnings ?? item.winnings);

  return {
    id: String(
      item.id ??
        item.user_id ??
        item.username ??
        item.period ??
        `agent-gaming-${index}`
    ),
    username: String(item.user?.username ?? item.username ?? "-"),
    period: String(item.period ?? item.date ?? "-"),
    source: String(item.source ?? item.channel ?? item.client_type ?? "-"),
    eventType: String(item.eventType ?? item.event_type ?? "-"),
    betType: String(item.betType ?? item.bet_type ?? "-"),
    product: String(item.product ?? item.product_type ?? "-"),
    sport: String(item.sport ?? item.sports ?? "-"),
    tournament: String(item.tournament ?? item.league ?? item.tournaments ?? "-"),
    marketName: String(item.market_name ?? item.marketName ?? item.market ?? "-"),
    totalTickets: toNumber(item.totalTickets ?? item.total ?? item.noOfBets),
    turnover,
    payout,
    ggr: toNumber(item.ggr, calcGgr(turnover, payout)),
    totalDeposit:
      item.total_deposit === undefined && item.totalDeposit === undefined
        ? null
        : toNumber(item.total_deposit ?? item.totalDeposit),
    bonus: toNumber(item.bonus),
  };
}

function compactPayload(filters: FilterState) {
  const payload: Record<string, unknown> = {
    period: filters.period,
    username: filters.username,
    from: filters.from,
    to: filters.to,
    bet_type: filters.bet_type,
    betType: filters.bet_type,
    event_type: filters.event_type,
    eventType: filters.event_type,
    display_type: filters.display_type,
    displayType: filters.display_type,
    sport: filters.sport,
    league: filters.league,
    market: filters.market,
    state: filters.state,
    product_type: filters.product_type,
    productType: filters.product_type,
    client_type: filters.client_type,
    source: filters.client_type,
    group_by: filters.group_by,
    groupBy: filters.group_by,
    clientID: filters.clientID,
    userId: filters.userId,
  };

  Object.keys(payload).forEach((key) => {
    const value = payload[key];
    if (value === "" || value === null || value === undefined) {
      delete payload[key];
    }
  });

  return payload;
}

function GamingActivityTab({
  agentId,
  agent,
}: {
  agentId: string;
  agent: Agency;
}) {
  const [filters, setFilters] = useState<FilterState>(defaultFilters(agentId));
  const [activeGroupBy, setActiveGroupBy] = useState<GroupBy>("day");
  const [paging, setPaging] = useState(true);
  const [rows, setRows] = useState<AgentGamingActivityRow[]>([]);
  const [totals, setTotals] = useState<Totals>({
    totalTickets: 0,
    totalStake: 0,
    totalWinnings: 0,
    totalDeposit: 0,
  });
  const [loading, setLoading] = useState(false);

  async function search(page = 1) {
    setLoading(true);
    const response = await POSTREQUEST<any>(
      `/api/admin/agent-management/agent/${encodeURIComponent(agentId)}/gaming-activity?page=${page}`,
      compactPayload(filters)
    );
    setLoading(false);

    const body = asRecord(response.data);
    const data = asRecord(body.data ?? body);
    if (!response.ok || body.success === false || data.success === false) {
      toast.error(response.error || body.message || data.message || "An error occured");
      return;
    }

    const betsSource = Array.isArray(data.bets)
      ? data.bets
      : Array.isArray(body.bets)
        ? body.bets
        : Array.isArray(data.activity)
          ? data.activity
          : [];
    const mappedRows = betsSource.map(mapRow);

    setRows(mappedRows);
    setTotals({
      totalTickets: toNumber(
        data.totalTickets,
        mappedRows.reduce((sum, row) => sum + row.totalTickets, 0)
      ),
      totalStake: toNumber(
        data.totalStake,
        mappedRows.reduce((sum, row) => sum + row.turnover, 0)
      ),
      totalWinnings: toNumber(
        data.totalWinnings,
        mappedRows.reduce((sum, row) => sum + row.payout, 0)
      ),
      totalDeposit: toNumber(
        data.totalDeposit,
        mappedRows.reduce((sum, row) => sum + (row.totalDeposit ?? 0), 0)
      ),
    });
    setActiveGroupBy(filters.group_by);
  }

  function resetFilter() {
    const defaults = defaultFilters(agentId);
    setFilters(defaults);
    setActiveGroupBy(defaults.group_by);
    setPaging(true);
    setRows([]);
    setTotals({
      totalTickets: 0,
      totalStake: 0,
      totalWinnings: 0,
      totalDeposit: 0,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
        <span>Agent gaming activity for</span>
        <span className="font-medium text-gray-700 dark:text-gray-200">
          {agent.username || agent.name || agentId}
        </span>
      </div>

      <form
        className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950"
        onSubmit={(event) => {
          event.preventDefault();
          void search(1);
        }}
      >
        <div className="grid gap-3 md:grid-cols-4">
          <SelectField
            value={filters.period}
            onChange={(value) =>
              setFilters((current) => ({
                ...current,
                period: value as Period,
                ...rangeForPeriod(value as Period),
              }))
            }
            options={periodOptions}
          />
          <DateInput
            value={filters.from}
            onChange={(value) =>
              setFilters((current) => ({ ...current, from: value, period: "date_range" }))
            }
          />
          <DateInput
            value={filters.to}
            onChange={(value) =>
              setFilters((current) => ({ ...current, to: value, period: "date_range" }))
            }
          />
          <SelectField
            value={filters.product_type}
            onChange={(value) =>
              setFilters((current) => ({ ...current, product_type: value }))
            }
            options={[
              { value: "", label: "Product Type" },
              { value: "sports", label: "Sports" },
              { value: "casino", label: "Casino" },
              { value: "games", label: "Games" },
              { value: "virtual", label: "Virtual Sport" },
            ]}
          />
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <SelectField
            value={filters.event_type}
            onChange={(value) =>
              setFilters((current) => ({ ...current, event_type: value }))
            }
            options={[
              { value: "", label: "Pre Match/Live" },
              { value: "pre_match", label: "Pre-Match" },
              { value: "live", label: "Live" },
            ]}
          />
          <SelectField
            value={filters.state}
            onChange={(value) => setFilters((current) => ({ ...current, state: value }))}
            options={[{ value: "", label: "State" }]}
          />
          <SelectField
            value={filters.bet_type}
            onChange={(value) =>
              setFilters((current) => ({ ...current, bet_type: value }))
            }
            options={[
              { value: "", label: "Bet Type" },
              { value: "single", label: "Single Bet" },
              { value: "multiple", label: "Combo Bet" },
            ]}
          />
          <SelectField
            value={filters.client_type}
            onChange={(value) =>
              setFilters((current) => ({ ...current, client_type: value }))
            }
            options={[
              { value: "", label: "Client Type" },
              { value: "website", label: "Website" },
              { value: "mobile", label: "Mobile" },
              { value: "cashier", label: "Cashier" },
            ]}
          />
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <input
            value={filters.username}
            onChange={(event) =>
              setFilters((current) => ({ ...current, username: event.target.value }))
            }
            placeholder="Username"
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <SelectField
            value={filters.sport}
            onChange={(value) => setFilters((current) => ({ ...current, sport: value }))}
            options={[{ value: "", label: "Sport" }]}
          />
          <SelectField
            value={filters.league}
            onChange={(value) => setFilters((current) => ({ ...current, league: value }))}
            options={[{ value: "", label: "League" }]}
          />
          <SelectField
            value={filters.market}
            onChange={(value) => setFilters((current) => ({ ...current, market: value }))}
            options={[{ value: "", label: "Market Type" }]}
          />
        </div>

        <div className="space-y-3 rounded-md border border-gray-200 p-3 dark:border-gray-800">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Group By
          </div>
          <div className="flex flex-wrap gap-3">
            {groupOptions.map((option) => (
              <label
                key={option.value}
                className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"
              >
                <input
                  type="radio"
                  checked={filters.group_by === option.value}
                  onChange={() =>
                    setFilters((current) => ({ ...current, group_by: option.value }))
                  }
                  className="h-4 w-4 border-gray-300 text-brand-500"
                />
                {option.label}
              </label>
            ))}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={paging}
              onChange={(event) => setPaging(event.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-brand-500"
            />
            Enable Paging
          </label>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-info-500 px-4 text-sm font-medium text-white hover:bg-info-600 disabled:opacity-60"
          >
            <Search size={16} />
            {loading ? "Searching" : "Search"}
          </button>
          <button
            type="button"
            onClick={resetFilter}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gray-300 px-4 text-sm font-medium dark:border-gray-700"
          >
            <X size={16} />
            Clear all filters
          </button>
        </div>
      </form>

      {activeGroupBy === "user_id" ? (
        <PlayerResults rows={rows} totals={totals} loading={loading} />
      ) : (
        <GroupedResults
          rows={rows}
          totals={totals}
          groupBy={activeGroupBy}
          loading={loading}
        />
      )}
    </div>
  );
}

function GroupedResults({
  rows,
  totals,
  groupBy,
  loading,
}: {
  rows: AgentGamingActivityRow[];
  totals: Totals;
  groupBy: GroupBy;
  loading: boolean;
}) {
  const totalGgr = calcGgr(totals.totalStake, totals.totalWinnings);

  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
        <span className="rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 dark:border-gray-800 dark:text-gray-300">
          Excel export
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              {["Group", "# of Bets", "Turnover", "Winnings", "GGR", "Margin (%)"].map(
                (head) => (
                  <th
                    key={head}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                  >
                    {head}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900 dark:text-white">
                  {groupLabel(row, groupBy)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                  {row.totalTickets.toLocaleString()}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                  {money(row.turnover)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                  {money(row.payout)}
                </td>
                <td
                  className={`whitespace-nowrap px-4 py-3 ${row.ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                >
                  {money(row.ggr)}
                </td>
                <td
                  className={`whitespace-nowrap px-4 py-3 ${row.ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                >
                  {calcMargin(row.turnover, row.payout)}
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">
                  {loading ? "Loading report" : "No record found"}
                </td>
              </tr>
            ) : null}
          </tbody>
          {rows.length ? (
            <tfoot className="bg-gray-50 font-semibold dark:bg-gray-900">
              <tr>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">Total</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {totals.totalTickets.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {money(totals.totalStake)}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {money(totals.totalWinnings)}
                </td>
                <td
                  className={`px-4 py-3 ${totalGgr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                >
                  {money(totalGgr)}
                </td>
                <td
                  className={`px-4 py-3 ${totalGgr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                >
                  {calcMargin(totals.totalStake, totals.totalWinnings)}
                </td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </section>
  );
}

function PlayerResults({
  rows,
  totals,
  loading,
}: {
  rows: AgentGamingActivityRow[];
  totals: Totals;
  loading: boolean;
}) {
  const totalGgr = calcGgr(totals.totalStake, totals.totalWinnings);

  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
        <span className="rounded-md border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 dark:border-gray-800 dark:text-gray-300">
          Excel export
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              {[
                "Username",
                "Total Deposit",
                "# of Bets",
                "Turnover",
                "Winnings",
                "GGR",
                "Margin (%)",
                "NGR",
                "Bonus Spent",
              ].map((head) => (
                <th
                  key={head}
                  className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {rows.map((row) => {
              const ngr = calcNgr(row);
              return (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900 dark:text-white">
                    {row.username}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {row.totalDeposit === null ? "-" : money(row.totalDeposit)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {row.totalTickets.toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(row.turnover)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(row.payout)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 ${row.ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                  >
                    {money(row.ggr)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 ${row.ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                  >
                    {calcMargin(row.turnover, row.payout)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 ${ngr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                  >
                    {money(ngr)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(row.bonus)}
                  </td>
                </tr>
              );
            })}
            {!rows.length ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-500">
                  {loading ? "Loading report" : "No record found"}
                </td>
              </tr>
            ) : null}
          </tbody>
          {rows.length ? (
            <tfoot className="bg-gray-50 font-semibold dark:bg-gray-900">
              <tr>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">Total</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {money(totals.totalDeposit)}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {totals.totalTickets.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {money(totals.totalStake)}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {money(totals.totalWinnings)}
                </td>
                <td
                  className={`px-4 py-3 ${totalGgr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                >
                  {money(totalGgr)}
                </td>
                <td
                  className={`px-4 py-3 ${totalGgr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                >
                  {calcMargin(totals.totalStake, totals.totalWinnings)}
                </td>
                <td className="px-4 py-3" />
                <td className="px-4 py-3" />
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </section>
  );
}

function SelectField({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
    >
      {options.map((option) => (
        <option key={`${option.value}-${option.label}`} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}


// Helper: convert any date string (DD-MM-YYYY or YYYY-MM-DD with optional time) to YYYY-MM-DD
function toInputDate(value: string): string {
  if (!value) return "";
  const datePart = value.split(" ")[0];
  const parts = datePart.split("-");
  if (parts.length !== 3) return "";
  if (parts[0].length === 4) return datePart; // already YYYY-MM-DD
  return `${parts[2]}-${parts[1]}-${parts[0]}`; // DD-MM-YYYY → YYYY-MM-DD
}

function DateInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="relative block">
      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
      <input
        type="date"
        value={toInputDate(value)}
        onChange={(event) => {
          const ymd = event.target.value; // YYYY-MM-DD
          if (!ymd) { onChange(""); return; }
          // Preserve existing time part or use start-of-day default
          const existingTime = value.includes(" ") ? value.split(" ")[1] : "00:00:00";
          // Detect state format from existing value
          const existingDate = value.split(" ")[0];
          const existingParts = existingDate.split("-");
          if (existingParts.length === 3 && existingParts[0].length === 4) {
            // State stores YYYY-MM-DD (possibly with time)
            onChange(value.includes(" ") ? `${ymd} ${existingTime}` : ymd);
          } else {
            // State stores DD-MM-YYYY HH:mm:ss
            const [y, m, d] = ymd.split("-");
            onChange(`${d}-${m}-${y} ${existingTime}`);
          }
        }}
        className="h-10 w-full rounded-md border border-gray-300 pl-9 pr-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}

export default GamingActivityTab;
