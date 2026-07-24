"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  defaultNetCashFilter,
  emptyPagination,
  fetchNetCashReport,
  marginPercent,
  money,
  periodOptions,
  rangeForPeriod,
  type NetCashOverview,
  type NetCashRow,
  type Pagination,
} from "../liveReportApi";

const groupOptions = [
  { value: "shop", label: "Shop" },
  { value: "day", label: "Day" },
  { value: "month", label: "Month" },
  { value: "payment_method", label: "Payment Method" },
  { value: "state", label: "State" },
  { value: "client_type", label: "Client Type" },
];

function emptyOverview(): NetCashOverview {
  return {
    no_of_deposits: 0,
    total_deposit: 0,
    avg_deposit: 0,
    no_of_withdrawals: 0,
    total_withdrawal: 0,
    avg_withdrawal: 0,
    net_cash: 0,
  };
}

function displayMonth(value: string) {
  if (!value) return "-";
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 12) {
    return new Date(2026, parsed - 1, 1).toLocaleString("en", { month: "short" });
  }
  return value;
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function exportOverview(overview: NetCashOverview, rows: NetCashRow[]) {
  if (overview.total_deposit === 0 && rows.length === 0) {
    toast.error("No record found");
    return;
  }

  const header = [
    "# of Deposits",
    "Deposit Amount",
    "Average Deposit Amount",
    "# of Withdrawals",
    "Withdrawal Amount",
    "Average Withdrawal Amount",
    "Net Cash",
    "Net Cash to Deposit Ratio(%)",
  ];
  const body = [[
    overview.no_of_deposits,
    money(overview.total_deposit),
    money(overview.avg_deposit),
    overview.no_of_withdrawals,
    money(overview.total_withdrawal),
    money(overview.avg_withdrawal),
    money(overview.net_cash),
    marginPercent(overview.net_cash, overview.total_deposit),
  ]];

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "net_cash_overview.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function exportRows(rows: NetCashRow[], groupBy: string) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = [
    "Group",
    "# of Deposits",
    "Deposit Amount",
    "Average Deposit Amount",
    "# of Withdrawals",
    "Withdrawal Amount",
    "Average Withdrawal Amount",
    "Net Cash",
    "Net Cash to Deposit Ratio(%)",
  ];
  const body = rows.map((row) => [
    groupBy === "month" ? displayMonth(row.label) : row.label,
    row.no_of_deposits,
    money(row.total_deposit),
    money(row.avg_deposit),
    row.no_of_withdrawals,
    money(row.total_withdrawal),
    money(row.avg_withdrawal),
    money(row.net_cash),
    marginPercent(row.net_cash, row.total_deposit),
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "net_cash_report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function NetCashReportPage() {
  const [filters, setFilters] = useState(defaultNetCashFilter);
  const [rows, setRows] = useState<NetCashRow[]>([]);
  const [overview, setOverview] = useState<NetCashOverview>(emptyOverview);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [paging, setPaging] = useState(true);
  const [loading, setLoading] = useState(false);
  const [groupBy, setGroupBy] = useState(filters.group_by);

  async function loadReport(page: number) {
    setLoading(true);
    try {
      const result = await fetchNetCashReport(page, filters);
      setRows(result.rows);
      setOverview(result.overview);
      setPagination(result.pagination);
      setGroupBy(filters.group_by);
    } catch (error) {
      toast.error("An error occured");
      setRows([]);
      setOverview(emptyOverview());
      setPagination({ ...emptyPagination, current_page: page });
    } finally {
      setLoading(false);
    }
  }

  function resetFilter() {
    const next = defaultNetCashFilter();
    setFilters(next);
    setRows([]);
    setOverview(emptyOverview());
    setPagination(emptyPagination);
    setGroupBy(next.group_by);
    setPaging(true);
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Net Cash Report" />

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
              value={filters.payment_method}
              onChange={(event) => setFilters((current) => ({ ...current, payment_method: event.target.value }))}
              className={inputClassName}
            >
              <option value="">Payment Method</option>
              <option value="paystack">Paystack</option>
              <option value="internal_transfr">Internal transfer</option>
              <option value="bank_transfer">Bank transfer</option>
            </select>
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
          </div>

          <div className="grid gap-3 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
            <div className="flex flex-wrap gap-4">
              {groupOptions.map((option) => (
                <label key={option.value} className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="radio"
                    checked={filters.group_by === option.value}
                    onChange={() => setFilters((current) => ({ ...current, group_by: option.value }))}
                  />
                  {option.label}
                </label>
              ))}
            </div>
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
        title="Total Net Cash"
        actions={
          <button
            type="button"
            onClick={() => exportOverview(overview, rows)}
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
                "# of Deposits",
                "Deposit Amount",
                "Average Deposit Amount",
                "# of Withdrawals",
                "Withdrawal Amount",
                "Average Withdrawal Amount",
                "Net Cash",
                "Net Cash to Deposit Ratio (%)",
              ].map((header) => (
                <th key={header} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  Loading report...
                </td>
              </tr>
            ) : overview.total_deposit === 0 && rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  No record found
                </td>
              </tr>
            ) : (
              <tr>
                <td className="whitespace-nowrap px-4 py-3">{overview.no_of_deposits}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(overview.total_deposit)}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(overview.avg_deposit)}</td>
                <td className="whitespace-nowrap px-4 py-3">{overview.no_of_withdrawals}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(overview.total_withdrawal)}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(overview.avg_withdrawal)}</td>
                <td className="whitespace-nowrap px-4 py-3">{money(overview.net_cash)}</td>
                <td className="whitespace-nowrap px-4 py-3">{marginPercent(overview.net_cash, overview.total_deposit)}</td>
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
            onClick={() => exportRows(rows, groupBy)}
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
                "Group",
                "# of Deposits",
                "Deposit Amount",
                "Average Deposit Amount",
                "# of Withdrawals",
                "Withdrawal Amount",
                "Average Withdrawal Amount",
                "Net Cash",
                "Net Cash to Deposit Ratio (%)",
              ].map((header) => (
                <th key={header} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  Loading report...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  No record found
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-4 py-3">{groupBy === "month" ? displayMonth(row.label) : row.label}</td>
                  <td className="whitespace-nowrap px-4 py-3">{row.no_of_deposits}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.total_deposit)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.avg_deposit)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{row.no_of_withdrawals}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.total_withdrawal)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.avg_withdrawal)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(row.net_cash)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{marginPercent(row.net_cash, row.total_deposit)}</td>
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

export default withAuth(NetCashReportPage);
