"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  defaultNetworkSalesFilter,
  fetchNetworkSales,
  marginPercent,
  money,
  periodOptions,
  rangeForPeriod,
  type NetworkSalesRow,
  type NetworkSalesTotals,
} from "../liveReportApi";

function emptyTotals(): NetworkSalesTotals {
  return {
    totalTickets: 0,
    totalStake: 0,
    totalWinnings: 0,
  };
}

function calcGgr(stake: number, winnings: number) {
  return stake - winnings;
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function exportRows(rows: NetworkSalesRow[]) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = ["Name", "# of Bets", "Turnover", "Winnings", "GGR", "Margin (%)", "NGR"];
  const body = rows.map((row) => {
    const ggr = calcGgr(row.totalStake, row.totalWinnings);
    return [
      row.username,
      row.noOfBets,
      money(row.totalStake),
      money(row.totalWinnings),
      money(ggr),
      marginPercent(ggr, row.totalStake),
      money(ggr),
    ];
  });

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "network_sales_report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function NetworkSalesPage() {
  const [filters, setFilters] = useState(defaultNetworkSalesFilter);
  const [rows, setRows] = useState<NetworkSalesRow[]>([]);
  const [totals, setTotals] = useState<NetworkSalesTotals>(emptyTotals);
  const [paging, setPaging] = useState(true);
  const [loading, setLoading] = useState(false);

  async function loadReport() {
    setLoading(true);
    try {
      const result = await fetchNetworkSales(filters);
      setRows(result.rows);
      setTotals(result.totals);
    } catch (error) {
      toast.error("An error occured");
      setRows([]);
      setTotals(emptyTotals());
    } finally {
      setLoading(false);
    }
  }

  function resetFilter() {
    setFilters(defaultNetworkSalesFilter());
    setRows([]);
    setTotals(emptyTotals());
    setPaging(true);
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Network Sales Report" />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void loadReport();
          }}
        >
          <div className="grid gap-3 md:grid-cols-4">
            <select
              value={filters.period}
              onChange={(event) => {
                const period = event.target.value as typeof filters.period;
                setFilters((current) => ({
                  ...current,
                  period,
                  ...rangeForPeriod(period, "legacy"),
                }));
              }}
              className={inputClassName}
            >
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <input
              value={filters.from}
              onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value, period: "date_range" }))}
              className={inputClassName}
            />

            <input
              value={filters.to}
              onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value, period: "date_range" }))}
              className={inputClassName}
            />

            <select
              value={filters.product}
              onChange={(event) => setFilters((current) => ({ ...current, product: event.target.value }))}
              className={inputClassName}
            >
              <option value="">Product Type</option>
              <option value="sports">Sports</option>
              <option value="casino">Casino</option>
              <option value="games">Games</option>
              <option value="virtual">Virtual Sport</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={paging} onChange={(event) => setPaging(event.target.checked)} />
              Enable Paging
            </label>

            <div className="flex gap-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Searching..." : "Search"}
              </Button>
              <Button type="button" variant="outline" onClick={resetFilter}>
                Clear all filters
              </Button>
            </div>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
          <button
            type="button"
            onClick={() => exportRows(rows)}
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
                {["Name", "# of Bets", "Turnover", "Winnings", "GGR", "Margin (%)", "NGR"].map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading report...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No record found
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const ggr = calcGgr(row.totalStake, row.totalWinnings);
                  return (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap px-4 py-3 text-brand-600 dark:text-brand-300">
                        <Link href={`/network/agent/${row.userId}`}>{row.username}</Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">{row.noOfBets}</td>
                      <td className="whitespace-nowrap px-4 py-3">{money(row.totalStake)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{money(row.totalWinnings)}</td>
                      <td className={`whitespace-nowrap px-4 py-3 ${ggr < 0 ? "text-red-500" : ""}`}>{money(ggr)}</td>
                      <td className={`whitespace-nowrap px-4 py-3 ${ggr < 0 ? "text-red-500" : ""}`}>
                        {marginPercent(ggr, row.totalStake)}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 ${ggr < 0 ? "text-red-500" : ""}`}>{money(ggr)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot className="border-t border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">Total</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">{totals.totalTickets.toLocaleString()}</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">{money(totals.totalStake)}</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">{money(totals.totalWinnings)}</th>
                <th className={`px-4 py-3 text-left font-semibold ${calcGgr(totals.totalStake, totals.totalWinnings) < 0 ? "text-red-500" : "text-gray-700 dark:text-gray-200"}`}>
                  {money(calcGgr(totals.totalStake, totals.totalWinnings))}
                </th>
                <th className={`px-4 py-3 text-left font-semibold ${calcGgr(totals.totalStake, totals.totalWinnings) < 0 ? "text-red-500" : "text-gray-700 dark:text-gray-200"}`}>
                  {marginPercent(calcGgr(totals.totalStake, totals.totalWinnings), totals.totalStake)}
                </th>
                <th className="px-4 py-3" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}

const inputClassName =
  "h-10 rounded-md border border-gray-300 px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default withAuth(NetworkSalesPage);
