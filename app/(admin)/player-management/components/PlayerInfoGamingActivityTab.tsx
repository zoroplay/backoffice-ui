"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";
import { formatDate, money } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import {
  defaultPlayerGamingActivityFilters,
  fetchPlayerGamingActivity,
  type PlayerGamingActivityFilters,
  type PlayerGamingActivityRow,
  type PlayerGamingActivityTotals,
} from "@/app/(admin)/player-management/playerInfoApi";

function periodRange(period: PlayerGamingActivityFilters["period"]) {
  const now = new Date();
  const format = (date: Date) => date.toISOString().slice(0, 10);
  const start = new Date(now);
  const end = new Date(now);

  if (period === "yesterday") {
    start.setDate(now.getDate() - 1);
    end.setDate(now.getDate() - 1);
  } else if (period === "7d") {
    start.setDate(now.getDate() - 7);
  } else if (period === "30d") {
    start.setDate(now.getDate() - 30);
  } else if (period === "ytd") {
    start.setMonth(0, 1);
  }

  return { from: format(start), to: format(end) };
}

function calcMargin(turnover: number, payout: number) {
  if (!turnover) return "0%";
  const margin = ((turnover - payout) / turnover) * 100;
  return `${margin.toFixed(2)}%`;
}

function groupLabel(row: PlayerGamingActivityRow, groupBy: PlayerGamingActivityFilters["group_by"]) {
  if (groupBy === "day") return formatDate(row.groupValue);
  if (groupBy === "month") return row.groupValue;
  if (groupBy === "year") return row.groupValue;
  return row.groupValue || "-";
}

export function PlayerInfoGamingActivityTab({
  playerId,
  username,
}: {
  playerId: string;
  username: string;
}) {
  const [filters, setFilters] = useState<PlayerGamingActivityFilters>(
    defaultPlayerGamingActivityFilters(username)
  );
  const [rows, setRows] = useState<PlayerGamingActivityRow[]>([]);
  const [totals, setTotals] = useState<PlayerGamingActivityTotals>({
    totalTickets: 0,
    totalStake: 0,
    totalWinnings: 0,
  });
  const [loading, setLoading] = useState(false);

  const displayGroup = useMemo(() => filters.group_by, [filters.group_by]);

  async function loadResults(nextFilters = filters) {
    setLoading(true);
    try {
      const result = await fetchPlayerGamingActivity(playerId, nextFilters, 1);
      setRows(result.rows);
      setTotals(result.totals);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load gaming activity");
      setRows([]);
      setTotals({ totalTickets: 0, totalStake: 0, totalWinnings: 0 });
    } finally {
      setLoading(false);
    }
  }

  const totalGgr = totals.totalStake - totals.totalWinnings;

  return (
    <div className="space-y-4">
      <form
        className="space-y-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950"
        onSubmit={(event) => {
          event.preventDefault();
          void loadResults(filters);
        }}
      >
        <div className="grid gap-3 md:grid-cols-4">
          <select
            value={filters.period}
            onChange={(event) => {
              const period = event.target.value as PlayerGamingActivityFilters["period"];
              const range = periodRange(period);
              setFilters((current) => ({ ...current, period, ...range }));
            }}
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="ytd">Year to Date</option>
            <option value="date_range">Date Range</option>
          </select>
          <input
            type="date"
            value={filters.from}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                period: "date_range",
                from: event.target.value,
              }))
            }
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <input
            type="date"
            value={filters.to}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                period: "date_range",
                to: event.target.value,
              }))
            }
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <select
            value={filters.bet_type}
            onChange={(event) =>
              setFilters((current) => ({ ...current, bet_type: event.target.value }))
            }
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="all">Bet Type (All)</option>
            <option value="single">Single</option>
            <option value="multi">Multi</option>
            <option value="system">System</option>
            <option value="pool">Pool</option>
            <option value="flex">Flex</option>
            <option value="cut_one">Cut One</option>
          </select>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <select
            value={filters.product_type}
            onChange={(event) =>
              setFilters((current) => ({ ...current, product_type: event.target.value }))
            }
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="sports">Sports</option>
            <option value="casino">Casino</option>
            <option value="virtual">Virtual</option>
            <option value="pool">Pool</option>
          </select>
          <select
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({ ...current, status: event.target.value }))
            }
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="all">Status (All)</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="settled">Settled</option>
            <option value="won">Won</option>
            <option value="lost">Lost</option>
            <option value="cancelled">Cancelled</option>
            <option value="voided">Voided</option>
            <option value="cashout">Cashout</option>
          </select>
          <select
            value={filters.source}
            onChange={(event) =>
              setFilters((current) => ({ ...current, source: event.target.value }))
            }
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="all">Source (All)</option>
            <option value="mobile">Mobile</option>
            <option value="web">Web</option>
            <option value="retail">Retail</option>
          </select>
          <select
            value={filters.group_by}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                group_by: event.target.value as PlayerGamingActivityFilters["group_by"],
              }))
            }
            className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="day">Group By Day</option>
            <option value="month">Group By Month</option>
            <option value="year">Group By Year</option>
          </select>
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const reset = defaultPlayerGamingActivityFilters(username);
              setFilters(reset);
              setRows([]);
              setTotals({ totalTickets: 0, totalStake: 0, totalWinnings: 0 });
            }}
          >
            Clear all filters
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Loading..." : "Search"}
          </Button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              {["Group", "# of Bets", "Turnover", "Winnings", "GGR", "Margin (%)"].map((header) => (
                <th key={header} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                  No record found
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={`${row.groupValue}-${index}`}>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {groupLabel(row, displayGroup)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {row.totalTickets}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(row.turnover)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(row.payout)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 ${
                      row.ggr < 0 ? "text-red-600 dark:text-red-300" : "text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {money(row.ggr)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 ${
                      row.ggr < 0 ? "text-red-600 dark:text-red-300" : "text-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {calcMargin(row.turnover, row.payout)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {rows.length ? (
            <tfoot className="border-t border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
              <tr>
                <th className="px-4 py-3 text-left">Total</th>
                <th className="px-4 py-3 text-left">{totals.totalTickets}</th>
                <th className="px-4 py-3 text-left">{money(totals.totalStake)}</th>
                <th className="px-4 py-3 text-left">{money(totals.totalWinnings)}</th>
                <th
                  className={`px-4 py-3 text-left ${
                    totalGgr < 0 ? "text-red-600 dark:text-red-300" : ""
                  }`}
                >
                  {money(totalGgr)}
                </th>
                <th
                  className={`px-4 py-3 text-left ${
                    totalGgr < 0 ? "text-red-600 dark:text-red-300" : ""
                  }`}
                >
                  {calcMargin(totals.totalStake, totals.totalWinnings)}
                </th>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
    </div>
  );
}
