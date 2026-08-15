"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  defaultTaxFilter,
  displayDate,
  emptyPagination,
  fetchTaxReport,
  money,
  periodOptions,
  rangeForPeriod,
  type Pagination,
  type TaxRow,
  type TaxSummary,
} from "../liveReportApi";

function emptySummary(): TaxSummary {
  return {
    totalStake: 0,
    stakeAfterTax: 0,
    taxOnStake: 0,
    taxOnWinnings: 0,
  };
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function exportSummaryRow(
  filters: ReturnType<typeof defaultTaxFilter>,
  summary: TaxSummary,
  hasSummary: boolean,
) {
  if (!hasSummary) {
    toast.error("No record found");
    return;
  }

  const header = [
    "Period",
    "Return Before Tax",
    "Return After Tax",
    "Tax On Stake",
    "Tax On Winnings",
  ];
  const body = [[
    `${filters.from} - ${filters.to}`,
    money(summary.totalStake),
    money(summary.stakeAfterTax),
    money(summary.taxOnStake),
    money(summary.taxOnWinnings),
  ]];

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tax_report_summary.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function exportResultRows(rows: TaxRow[]) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = [
    "Customer",
    "Betslip ID",
    "Punter Amt",
    "Stake Amt",
    "Excise Amt",
    "Odds",
    "Type",
    "Date",
    "Pot. Winnings",
    "WTH Tax",
  ];
  const body = rows.map((row) => [
    row.username,
    row.betslipId,
    money(row.stake),
    money(row.stakeAfterTax),
    money(row.taxOnStake),
    row.totalOdd,
    "Normal",
    displayDate(row.created, true),
    money(row.possibleWin),
    money(row.taxOnWinning),
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tax_report_results.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function TaxReportPage() {
  const [filters, setFilters] = useState(defaultTaxFilter);
  const [summary, setSummary] = useState<TaxSummary>(emptySummary);
  const [rows, setRows] = useState<TaxRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ ...emptyPagination, per_page: 100 });
  const [paging, setPaging] = useState(true);
  const [loading, setLoading] = useState(false);

  async function loadReport(page: number) {
    setLoading(true);
    try {
      const result = await fetchTaxReport(page, filters);
      setSummary(result.summary);
      setRows(result.rows);
      setPagination(result.pagination);
    } catch (error) {
      setSummary(emptySummary());
      setRows([]);
      setPagination({ ...emptyPagination, per_page: 100, current_page: page });
    } finally {
      setLoading(false);
    }
  }

  function resetFilter() {
    setFilters(defaultTaxFilter());
    setSummary(emptySummary());
    setRows([]);
    setPagination({ ...emptyPagination, per_page: 100 });
    setPaging(true);
  }

  const hasSummary =
    summary.totalStake !== 0 ||
    summary.stakeAfterTax !== 0 ||
    summary.taxOnStake !== 0 ||
    summary.taxOnWinnings !== 0;

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Tax Report" />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void loadReport(1);
          }}
        >
          <div className="grid gap-3 md:grid-cols-5">
            <select
              value={filters.period}
              onChange={(event) => {
                const period = event.target.value as typeof filters.period;
                setFilters((current) => ({
                  ...current,
                  period,
                  ...rangeForPeriod(period, "api"),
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

            <input type="date"
              value={filters.from}
              onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value, period: "date_range" }))}
              className={inputClassName}
            />

            <input type="date"
              value={filters.to}
              onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value, period: "date_range" }))}
              className={inputClassName}
            />

            <select
              value={filters.client_type}
              onChange={(event) => setFilters((current) => ({ ...current, client_type: event.target.value }))}
              className={inputClassName}
            >
              <option value="">Client Type</option>
              <option value="website">Website</option>
              <option value="mobile">Mobile</option>
              <option value="cashier">Cashier</option>
            </select>

            <select className={inputClassName}>
              <option value="">State</option>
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

      <ReportTableCard
        title="Summary"
        actions={
          <button
            type="button"
            onClick={() => exportSummaryRow(filters, summary, hasSummary)}
            className="inline-flex items-center gap-2 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900"
          >
            <Download size={14} />
            Excel export
          </button>
        }
      >
        <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              {[
                "Period",
                "Return Before Tax",
                "Return After Tax",
                "Tax On Stake",
                "Tax On Winnings",
              ].map((header) => (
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
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  Loading report...
                </td>
              </tr>
            ) : !hasSummary && rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  No record found
                </td>
              </tr>
            ) : (
              <tr>
                <td className="whitespace-nowrap px-4 py-3">{filters.from} - {filters.to}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(summary.totalStake)}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(summary.stakeAfterTax)}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(summary.taxOnStake)}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(summary.taxOnWinnings)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </ReportTableCard>

      <ReportTableCard
        title="Results"
        actions={
          <button
            type="button"
            onClick={() => exportResultRows(rows)}
            className="inline-flex items-center gap-2 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900"
          >
            <Download size={14} />
            Excel export
          </button>
        }
      >
        <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              {[
                "Customer",
                "Betslip ID",
                "Punter Amt",
                "Stake Amt",
                "Excise Amt",
                "Odds",
                "Type",
                "Date",
                "Pot. Winnings",
                "WTH Tax",
              ].map((header) => (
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
                <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  Loading report...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  No record found
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-4 py-3">{row.username}</td>
                  <td className="whitespace-nowrap px-4 py-3">{row.betslipId}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.stake)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.stakeAfterTax)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.taxOnStake)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{row.totalOdd}</td>
                  <td className="whitespace-nowrap px-4 py-3">Normal</td>
                  <td className="whitespace-nowrap px-4 py-3">{displayDate(row.created, true)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.possibleWin)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.taxOnWinning)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {rows.length > 0 ? (
          <PaginationControls pagination={pagination} loading={loading} onPage={(page) => void loadReport(page)} />
        ) : null}
      </ReportTableCard>
    </div>
  );
}

function ReportTableCard({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
        {actions}
      </div>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

function PaginationControls({
  pagination,
  loading,
  onPage,
}: {
  pagination: Pagination;
  loading: boolean;
  onPage: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-4 py-3 dark:border-gray-800">
      <button
        type="button"
        disabled={pagination.current_page <= 1 || loading}
        onClick={() => onPage(pagination.current_page - 1)}
        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-gray-700"
      >
        Prev
      </button>
      <span className="text-sm text-gray-600 dark:text-gray-300">
        Page {pagination.current_page} of {pagination.last_page}
      </span>
      <button
        type="button"
        disabled={pagination.current_page >= pagination.last_page || loading}
        onClick={() => onPage(pagination.current_page + 1)}
        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-gray-700"
      >
        Next
      </button>
    </div>
  );
}

const inputClassName =
  "h-10 rounded-md border border-gray-300 px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default withAuth(TaxReportPage);
