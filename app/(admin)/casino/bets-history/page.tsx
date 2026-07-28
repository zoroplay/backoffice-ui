"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { withAuth } from "@/utils/withAuth";

import {
  fetchCasinoBetsHistory,
  type CasinoReportRow,
  type CasinoReportFilters,
} from "../api";

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function formatNumber(value: number | string | undefined): string {
  const num = parseFloat(String(value ?? 0));
  return isNaN(num) ? "0.00" : num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

type BetRow = {
  game_code: string;
  username: string;
  game_name: string;
  provider: string;
  stake: string;
  winnings: string;
  ggr: string;
  ggrPct: string;
  date_played: string;
};

function mapRow(r: CasinoReportRow): BetRow {
  const stake = parseFloat(String(r.stake ?? r.turnover ?? 0));
  const winnings = parseFloat(String(r.winnings ?? r.payout ?? r.won ?? 0));
  const ggr = r.ggr !== undefined ? parseFloat(String(r.ggr)) : stake - winnings;
  const ggrPct = stake > 0 ? ((ggr / stake) * 100).toFixed(1) + "%" : "0.0%";
  return {
    game_code: String(r.game_code ?? "-"),
    username: String(r.username ?? "-"),
    game_name: String(r.game_name ?? r.gameName ?? "-"),
    provider: String(r.provider ?? "-"),
    stake: formatNumber(stake),
    winnings: formatNumber(winnings),
    ggr: formatNumber(ggr),
    ggrPct,
    date_played: String(r.date_played ?? r.created_at ?? "-"),
  };
}

function CasinoBetsHistoryPage() {
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());
  const [username, setUsername] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<BetRow[]>([]);
  const [total, setTotal] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const search = useCallback(async (targetPage = 1) => {
    setLoading(true);
    setHasSearched(true);
    try {
      const filters: CasinoReportFilters = { from, to, page: targetPage };
      if (username) filters.username = username;
      if (categorySlug) filters.category_slug = categorySlug;
      const result = await fetchCasinoBetsHistory(filters);
      setRows(result.rows.map(mapRow));
      setTotal(result.total);
      setLastPage(result.lastPage);
      setPage(targetPage);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load bets history.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [from, to, username, categorySlug]);

  const reset = useCallback(() => {
    setFrom(todayStr());
    setTo(todayStr());
    setUsername("");
    setCategorySlug("");
    setRows([]);
    setTotal(0);
    setLastPage(1);
    setPage(1);
    setHasSearched(false);
  }, []);

  useEffect(() => {
    void search(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns = [
    { label: "Game Code", key: "game_code" },
    { label: "Username", key: "username" },
    { label: "Game Name", key: "game_name" },
    { label: "Provider", key: "provider" },
    { label: "Stake", key: "stake", right: true },
    { label: "Winnings", key: "winnings", right: true },
    { label: "GGR", key: "ggr", right: true },
    { label: "GGR %", key: "ggrPct", right: true },
    { label: "Date Played", key: "date_played" },
  ];

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Casino Bets History" />

      {/* Filter Bar */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">From</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">To</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>

          <div className="min-w-[180px]">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="All players"
              className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>

          <div className="min-w-[180px]">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
            <input
              type="text"
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              placeholder="Category slug"
              className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => search(1)}
              disabled={loading}
              className="h-10 rounded-md bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-50"
            >
              {loading ? "Loading…" : "Search"}
            </button>
            <button
              onClick={reset}
              className="h-10 rounded-md border border-gray-300 px-4 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
          {hasSearched && !loading && (
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {total > 0 ? `${total.toLocaleString()} records` : ""}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 ${col.right ? "text-right" : "text-left"}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-2">
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Loading casino bets history…
                    </span>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    {hasSearched
                      ? "No records found for the selected filters."
                      : "Use the filters above and click Search to load data."}
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-900/50">
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 text-gray-700 dark:text-gray-300 ${col.right ? "text-right" : ""}`}
                      >
                        {row[col.key as keyof BetRow]}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {lastPage > 1 && !loading && (
          <div className="flex items-center justify-between border-t border-gray-200 px-5 py-3 dark:border-gray-800">
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Page {page} of {lastPage}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => search(page - 1)}
                className="h-8 rounded-md border border-gray-300 px-3 text-sm text-gray-700 transition hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
              >
                Previous
              </button>
              <button
                disabled={page >= lastPage}
                onClick={() => search(page + 1)}
                className="h-8 rounded-md border border-gray-300 px-3 text-sm text-gray-700 transition hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default withAuth(CasinoBetsHistoryPage);
