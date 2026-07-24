"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  defaultRetailCashFilter,
  fetchRetailCashReport,
  money,
  periodOptions,
  rangeForPeriod,
  type RetailCashRow,
} from "../liveReportApi";

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function exportRows(rows: RetailCashRow[]) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = [
    "Username",
    "# of Deposits",
    "Deposit Amount",
    "# of Withdrawals",
    "Withdrawal Amount",
  ];
  const body = rows.map((row) => [
    row.username,
    row.numberOfDeposits,
    money(row.totalDeposits),
    row.numberOfWithdrawals,
    money(row.totalWithdrawals),
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "retail_cash_report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function RetailCashReportPage() {
  const [filters, setFilters] = useState(defaultRetailCashFilter);
  const [rows, setRows] = useState<RetailCashRow[]>([]);
  const [paging, setPaging] = useState(true);
  const [loading, setLoading] = useState(false);

  async function loadReport() {
    setLoading(true);
    try {
      setRows(await fetchRetailCashReport());
    } catch (error) {
      toast.error("An error occured");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  function resetFilter() {
    setFilters(defaultRetailCashFilter());
    setRows([]);
    setPaging(true);
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Retail Cash Report" />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void loadReport();
          }}
        >
          <div className="grid gap-3 md:grid-cols-3">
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
                {["Username", "# of Deposits", "Deposit Amount", "# of Withdrawals", "Withdrawal Amount"].map(
                  (header) => (
                    <th
                      key={header}
                      className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                    >
                      {header}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading report...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No record found
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap px-4 py-3">{row.username}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.numberOfDeposits}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.totalDeposits}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.numberOfWithdrawals}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.totalWithdrawals}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

const inputClassName =
  "h-10 rounded-md border border-gray-300 px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default withAuth(RetailCashReportPage);
