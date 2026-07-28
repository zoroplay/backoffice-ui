"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { withAuth } from "@/utils/withAuth";

import {
  fetchGamingActivityByGame,
  type CasinoReportRow,
  type GamingActivityFilters,
} from "../api";

type Totals = {
  totalTickets: number;
  totalStake: number;
  totalWinnings: number;
};

function calcGGR(game: CasinoReportRow): number {
  if (game.ggr !== undefined && game.ggr !== null && game.ggr !== "")
    return parseFloat(String(game.ggr));
  const turnover = parseFloat(String(game.turnover ?? game.stake ?? 0));
  const payout = parseFloat(String(game.payout ?? game.winnings ?? game.won ?? 0));
  return turnover - payout;
}

function formatNumber(value: number | string | undefined): string {
  const num = parseFloat(String(value ?? 0));
  return isNaN(num) ? "0.00" : num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

const PERIODS = ["today", "yesterday", "7d", "30d", "ytd", "date_range"] as const;
type Period = (typeof PERIODS)[number];

function periodLabel(p: Period) {
  const map: Record<Period, string> = {
    today: "Today", yesterday: "Yesterday", "7d": "Last 7 Days",
    "30d": "Last 30 Days", ytd: "Year to Date", date_range: "Date Range",
  };
  return map[p];
}

function getDateRange(period: Period): { from: string; to: string } {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split("T")[0];
  if (period === "today") return { from: fmt(now), to: fmt(now) };
  if (period === "yesterday") {
    const y = new Date(now); y.setDate(y.getDate() - 1);
    return { from: fmt(y), to: fmt(y) };
  }
  if (period === "7d") {
    const s = new Date(now); s.setDate(s.getDate() - 7);
    return { from: fmt(s), to: fmt(now) };
  }
  if (period === "30d") {
    const s = new Date(now); s.setDate(s.getDate() - 30);
    return { from: fmt(s), to: fmt(now) };
  }
  if (period === "ytd") {
    return { from: `${now.getFullYear()}-01-01`, to: fmt(now) };
  }
  return { from: fmt(now), to: fmt(now) };
}

function CasinoManagementPage() {
  const [period, setPeriod] = useState<Period>("today");
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());
  const [provider, setProvider] = useState("");
  const [games, setGames] = useState<CasinoReportRow[]>([]);
  const [apiTotals, setApiTotals] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const totals: Totals = {
    totalTickets: apiTotals?.totalTickets !== undefined
      ? Number(apiTotals.totalTickets)
      : games.reduce((acc, g) => acc + parseInt(String(g.totalTickets ?? g.tickets_count ?? g.tickets ?? 0)), 0),
    totalStake: apiTotals?.turnover !== undefined
      ? parseFloat(String(apiTotals.turnover))
      : games.reduce((acc, g) => acc + parseFloat(String(g.turnover ?? g.stake ?? 0)), 0),
    totalWinnings: apiTotals?.payout !== undefined
      ? parseFloat(String(apiTotals.payout))
      : games.reduce((acc, g) => acc + parseFloat(String(g.payout ?? g.winnings ?? g.won ?? 0)), 0),
  };

  const applyPeriod = useCallback((p: Period) => {
    setPeriod(p);
    if (p !== "date_range") {
      const range = getDateRange(p);
      setFrom(range.from);
      setTo(range.to);
    }
  }, []);

  const search = useCallback(async () => {
    setLoading(true);
    setHasSearched(true);
    try {
      const filters: GamingActivityFilters = { from, to };
      if (provider) filters.provider = provider;
      const result = await fetchGamingActivityByGame(filters);
      setGames(result.games);
      setApiTotals(result.totals);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load casino management data.");
      setGames([]);
      setApiTotals(null);
    } finally {
      setLoading(false);
    }
  }, [from, to, provider]);

  const reset = useCallback(() => {
    setPeriod("today");
    setProvider("");
    const range = getDateRange("today");
    setFrom(range.from);
    setTo(range.to);
    setGames([]);
    setApiTotals(null);
    setHasSearched(false);
  }, []);

  useEffect(() => {
    void search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Casino Management" />

      {/* Filter Bar */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[160px]">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Period</label>
            <select
              value={period}
              onChange={(e) => applyPeriod(e.target.value as Period)}
              className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {PERIODS.map((p) => (
                <option key={p} value={p}>{periodLabel(p)}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">From</label>
            <input
              type="date"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setPeriod("date_range"); }}
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">To</label>
            <input
              type="date"
              value={to}
              onChange={(e) => { setTo(e.target.value); setPeriod("date_range"); }}
              className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>

          <div className="min-w-[160px]">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Provider</label>
            <input
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder="All providers"
              className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={search}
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
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {["Game Name", "No. of Tickets", "Stake", "Won", "GGR"].map((h) => (
                  <th key={h} className={`px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 ${h === "Game Name" ? "text-left" : "text-right"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-2">
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Loading casino management data…
                    </span>
                  </td>
                </tr>
              ) : games.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    {hasSearched ? "No records found for the selected filters." : "Select a period and click Search to load data."}
                  </td>
                </tr>
              ) : (
                games.map((game, index) => {
                  const ggr = calcGGR(game);
                  return (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-900/50">
                      <td className="px-4 py-3 text-gray-900 dark:text-white">
                        {String(game.gameName ?? game.game_name ?? "-")}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                        {String(game.totalTickets ?? game.tickets_count ?? game.tickets ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                        {formatNumber(game.turnover ?? game.stake)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                        {formatNumber(game.payout ?? game.winnings ?? game.won)}
                      </td>
                      <td className={`px-4 py-3 text-right font-medium ${ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>
                        {formatNumber(ggr)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {games.length > 0 && !loading && (
              <tfoot className="border-t-2 border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">Total</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white">{totals.totalTickets}</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white">{formatNumber(totals.totalStake)}</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white">{formatNumber(totals.totalWinnings)}</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 dark:text-white"></th>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}

export default withAuth(CasinoManagementPage);
