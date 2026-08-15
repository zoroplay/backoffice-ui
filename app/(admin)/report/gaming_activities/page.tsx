"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Calendar, Download, Search, X } from "lucide-react";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { GETREQUEST } from "@/utils/base_request";
import {
  bettingApiUrl,
  clientId as runtimeClientId,
} from "@/utils/runtimeConfig";
import { withAuth } from "@/utils/withAuth";

type Period = "today" | "yesterday" | "7d" | "30d" | "ytd" | "date_range";
type BetType = "all" | "single" | "multi" | "system" | "pool" | "flex" | "cut_one";
type ProductType = "sports" | "casino" | "virtual" | "pool";
type StatusType =
  | "all"
  | "open"
  | "pending"
  | "settled"
  | "won"
  | "lost"
  | "cancelled"
  | "voided"
  | "cashout";
type SourceType = "all" | "mobile" | "web" | "retail";
type GroupBy = "day" | "month" | "year";

type FilterState = {
  period: Period;
  username: string;
  from: string;
  to: string;
  bet_type: BetType;
  product_type: ProductType;
  source: SourceType;
  status: StatusType;
  group_by: GroupBy;
};

type GamingActivityRow = {
  id: string;
  period: string;
  source: string;
  betType: string;
  product: string;
  totalTickets: number;
  turnover: number;
  payout: number;
  ggr: number;
};

type Totals = {
  totalTickets: number;
  turnover: number;
  payout: number;
};

const periodOptions: { value: Period; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "ytd", label: "Year to Date" },
  { value: "date_range", label: "Date Range" },
];

const groupOptions: { value: GroupBy; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

function externalUrl(base: string, path: string) {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function bettingBase() {
  return bettingApiUrl();
}

function clientId() {
  return runtimeClientId();
}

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

function defaultFilters(): FilterState {
  const today = new Date();
  return {
    period: "today",
    username: "",
    from: formatLegacyDateTime(startOfDay(today)),
    to: formatLegacyDateTime(endOfDay(today)),
    bet_type: "all",
    product_type: "sports",
    source: "all",
    status: "all",
    group_by: "day",
  };
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function startOfYear(date: Date) {
  return new Date(date.getFullYear(), 0, 1, 0, 0, 0);
}

function rangeForPeriod(period: Period) {
  const today = new Date();
  switch (period) {
    case "yesterday":
      return {
        from: formatLegacyDateTime(startOfDay(addDays(today, -1))),
        to: formatLegacyDateTime(endOfDay(addDays(today, -1))),
      };
    case "7d":
      return {
        from: formatLegacyDateTime(startOfDay(addDays(today, -7))),
        to: formatLegacyDateTime(endOfDay(today)),
      };
    case "30d":
      return {
        from: formatLegacyDateTime(startOfDay(addDays(today, -30))),
        to: formatLegacyDateTime(endOfDay(today)),
      };
    case "ytd":
      return {
        from: formatLegacyDateTime(startOfYear(today)),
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

function toApiDate(value: string) {
  const match = value.match(
    /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}):(\d{2}))?$/
  );
  if (match) {
    const [, day, month, year] = match;
    return `${year}-${month}-${day}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function money(value: number) {
  return `NGN ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function calcGgr(turnover: number, winnings: number) {
  return winnings ? turnover - winnings : turnover;
}

function calcMargin(turnover: number, winnings: number) {
  if (!winnings || !turnover) return "100%";
  return `${(((turnover - winnings) / turnover) * 100).toFixed(2)}%`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function mapRow(itemValue: unknown, index: number): GamingActivityRow {
  const item = asRecord(itemValue);
  const turnover = toNumber(item.turnover);
  const payout = toNumber(item.payout);

  return {
    id: String(
      item.id ??
        item.period ??
        item.source ??
        item.betType ??
        item.product ??
        `gaming-activity-${index}`
    ),
    period: String(item.period ?? "-"),
    source: String(item.source ?? "-"),
    betType: String(item.betType ?? item.bet_type ?? "-"),
    product: String(item.product ?? item.product_type ?? "-"),
    totalTickets: toNumber(item.totalTickets),
    turnover,
    payout,
    ggr: toNumber(item.ggr, calcGgr(turnover, payout)),
  };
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

function groupLabel(row: GamingActivityRow, groupBy: GroupBy) {
  switch (groupBy) {
    case "month":
      return displayMonth(row.period);
    case "year":
      return row.period || "-";
    case "day":
    default:
      return formatGroupDate(row.period);
  }
}

function buildQuery(filters: FilterState) {
  const query = new URLSearchParams();
  const payload: Record<string, string> = {
    username: filters.username,
    from: toApiDate(filters.from),
    to: toApiDate(filters.to),
    bet_type: filters.bet_type,
    product_type: filters.product_type,
    source: filters.source,
    status: filters.status,
    group_by: filters.group_by,
  };

  Object.entries(payload).forEach(([key, value]) => {
    if (!value || value === "all") return;
    query.set(key, value);
  });

  return query.toString();
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function exportRows(rows: GamingActivityRow[], activeGroupBy: GroupBy) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = ["Group", "# of Bets", "Turnover", "Winnings", "GGR", "Margin (%)"];
  const body = rows.map((row) => [
    groupLabel(row, activeGroupBy),
    row.totalTickets,
    money(row.turnover),
    money(row.payout),
    money(row.ggr),
    calcMargin(row.turnover, row.payout),
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "gaming_activity_report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function GamingActivitiesPage() {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [activeGroupBy, setActiveGroupBy] = useState<GroupBy>("day");
  const [rows, setRows] = useState<GamingActivityRow[]>([]);
  const [totals, setTotals] = useState<Totals>({
    totalTickets: 0,
    turnover: 0,
    payout: 0,
  });
  const [loading, setLoading] = useState(false);

  function updatePeriod(period: Period) {
    setFilters((current) => ({
      ...current,
      period,
      ...rangeForPeriod(period),
    }));
  }

  async function search() {
    const base = bettingBase();
    const id = clientId();

    if (!base || !id) {
      toast.error("Betting API or client ID is not configured");
      return;
    }

    setLoading(true);
    const response = await GETREQUEST<unknown>(
      externalUrl(base, `${id}/admin/game-activity?${buildQuery(filters)}`)
    );
    setLoading(false);

    const body = asRecord(response.data);
    const data = asRecord(body.data ?? body);
    if (!response.ok || body.success === false || data.success === false) {
      toast.error(response.error || body.message || data.message || "An error occured");
      return;
    }

    const activity = Array.isArray(data.activity)
      ? data.activity
      : Array.isArray(body.activity)
        ? body.activity
        : [];
    const summary = asRecord(data.totals ?? body.totals);

    setRows(activity.map(mapRow));
    setTotals({
      totalTickets: toNumber(summary.totalTickets),
      turnover: toNumber(summary.turnover),
      payout: toNumber(summary.payout),
    });
    setActiveGroupBy(filters.group_by);
  }

  function resetFilter() {
    const defaults = defaultFilters();
    setFilters(defaults);
    setActiveGroupBy(defaults.group_by);
    setRows([]);
    setTotals({
      totalTickets: 0,
      turnover: 0,
      payout: 0,
    });
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Gaming Activity" />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void search();
          }}
        >
          <div className="grid gap-3 md:grid-cols-4">
            <SelectField
              value={filters.period}
              onChange={(value) => updatePeriod(value as Period)}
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
              value={filters.bet_type}
              onChange={(value) =>
                setFilters((current) => ({ ...current, bet_type: value as BetType }))
              }
              options={[
                { value: "all", label: "Bet Type (All)" },
                { value: "single", label: "Single" },
                { value: "multi", label: "Multi" },
                { value: "system", label: "System" },
                { value: "pool", label: "Pool" },
                { value: "flex", label: "Flex" },
                { value: "cut_one", label: "Cut One" },
              ]}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <SelectField
              value={filters.product_type}
              onChange={(value) =>
                setFilters((current) => ({ ...current, product_type: value as ProductType }))
              }
              options={[
                { value: "sports", label: "Sports" },
                { value: "casino", label: "Casino" },
                { value: "virtual", label: "Virtual" },
                { value: "pool", label: "Pool" },
              ]}
            />
            <SelectField
              value={filters.status}
              onChange={(value) =>
                setFilters((current) => ({ ...current, status: value as StatusType }))
              }
              options={[
                { value: "all", label: "Status (All)" },
                { value: "open", label: "Open" },
                { value: "pending", label: "Pending" },
                { value: "settled", label: "Settled" },
                { value: "won", label: "Won" },
                { value: "lost", label: "Lost" },
                { value: "cancelled", label: "Cancelled" },
                { value: "voided", label: "Voided" },
                { value: "cashout", label: "Cashout" },
              ]}
            />
            <SelectField
              value={filters.source}
              onChange={(value) =>
                setFilters((current) => ({ ...current, source: value as SourceType }))
              }
              options={[
                { value: "all", label: "Source (All)" },
                { value: "mobile", label: "Mobile" },
                { value: "web", label: "Web" },
                { value: "retail", label: "Retail" },
              ]}
            />
            <input
              value={filters.username}
              onChange={(event) =>
                setFilters((current) => ({ ...current, username: event.target.value }))
              }
              placeholder="Username"
              className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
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

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetFilter}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gray-300 px-4 text-sm font-medium dark:border-gray-700"
            >
              <X size={16} />
              Clear all filters
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-info-500 px-4 text-sm font-medium text-white hover:bg-info-600 disabled:opacity-60"
            >
              <Search size={16} />
              {loading ? "Searching" : "Search"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
          <button
            type="button"
            onClick={() => exportRows(rows, activeGroupBy)}
            className="inline-flex items-center gap-2 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900"
          >
            <Download size={14} />
            Excel export
          </button>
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
              {rows.map((row) => {
                const ggr = row.ggr;
                const negative = ggr < 0;

                return (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900 dark:text-white">
                      {groupLabel(row, activeGroupBy)}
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
                      className={`whitespace-nowrap px-4 py-3 ${negative ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                    >
                      {money(ggr)}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 ${negative ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                    >
                      {calcMargin(row.turnover, row.payout)}
                    </td>
                  </tr>
                );
              })}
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
                    {money(totals.turnover)}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(totals.payout)}
                  </td>
                  <td
                    className={`px-4 py-3 ${calcGgr(totals.turnover, totals.payout) < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                  >
                    {money(calcGgr(totals.turnover, totals.payout))}
                  </td>
                  <td
                    className={`px-4 py-3 ${calcGgr(totals.turnover, totals.payout) < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}
                  >
                    {calcMargin(totals.turnover, totals.payout)}
                  </td>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </section>
    </div>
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
        <option key={option.value} value={option.value}>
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

export default withAuth(GamingActivitiesPage);
