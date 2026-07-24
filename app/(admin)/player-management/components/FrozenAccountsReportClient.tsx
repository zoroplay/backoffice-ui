"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { FilterActions } from "@/components/common/FilterActions";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { formatDate, money, type Pagination } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import { PlayerQuickActions } from "@/app/(admin)/player-management/components/PlayerQuickActions";
import {
  defaultFrozenAccountsFilters,
  fetchFrozenAccountsReportPage,
  type FrozenAccountsFilters,
} from "../reportsApi";

type FrozenRow = Awaited<ReturnType<typeof fetchFrozenAccountsReportPage>>["rows"][number];

const placeholderOptions = {
  period: [{ value: "", label: "Current Month" }],
  playerStatus: [{ value: "", label: "Player Status" }],
  processStatus: [{ value: "", label: "Process Status" }],
  freezeType: [{ value: "", label: "Freeze Type" }],
};

const emptyPagination: Pagination = {
  total: 0,
  per_page: 10,
  from: 0,
  to: 0,
  current_page: 1,
  last_page: 1,
};

function FrozenAccountsReportClient() {
  const [filters, setFilters] = useState<FrozenAccountsFilters>(defaultFrozenAccountsFilters);
  const [rows, setRows] = useState<FrozenRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [loading, setLoading] = useState(true);
  const [enablePaging, setEnablePaging] = useState(false);

  const loadReport = useCallback(
    async (page = 1, nextFilters: FrozenAccountsFilters) => {
      setLoading(true);
      try {
        const result = await fetchFrozenAccountsReportPage(nextFilters, page);
        setRows(result.rows);
        setPagination(result.pagination);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to load frozen accounts");
        setRows([]);
        setPagination({
          ...emptyPagination,
          current_page: page,
        });
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const initialFilters = defaultFrozenAccountsFilters();
    void loadReport(1, initialFilters);
  }, [loadReport]);

  async function handleSearch() {
    await loadReport(1, filters);
  }

  async function handleClear() {
    const nextFilters = defaultFrozenAccountsFilters();
    setFilters(nextFilters);
    await loadReport(1, nextFilters);
  }

  const csvRows = useMemo(
    () =>
      rows.map((row) => [
        row.username,
        row.fullName || "-",
        money(row.balance),
        row.statusLabel,
        formatDate(row.updatedAt),
        "-",
        "-",
        "-",
        "-",
      ]),
    [rows]
  );

  function exportCsv() {
    const header = [
      "Username",
      "Full Name",
      "Balance",
      "Player Current Status",
      "Freeze Date",
      "Freeze Type",
      "Reason",
      "Process Status",
      "Add Note",
    ];
    const csv = [header, ...csvRows]
      .map((row) => row.map((value) => escapeCsv(value)).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "frozen_accounts_report.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Frozen Accounts Report" />

      <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
          <SelectField
            value={filters.period}
            onChange={(value) => setFilters((current) => ({ ...current, period: value }))}
            options={placeholderOptions.period}
          />
          <TextField
            value={filters.from}
            placeholder="DD-MM-YYYY"
            onChange={(value) => setFilters((current) => ({ ...current, from: value }))}
          />
          <TextField
            value={filters.to}
            placeholder="DD-MM-YYYY"
            onChange={(value) => setFilters((current) => ({ ...current, to: value }))}
          />
          <SelectField
            value={filters.playerStatus}
            onChange={(value) => setFilters((current) => ({ ...current, playerStatus: value }))}
            options={placeholderOptions.playerStatus}
          />
          <SelectField
            value={filters.processStatus}
            onChange={(value) => setFilters((current) => ({ ...current, processStatus: value }))}
            options={placeholderOptions.processStatus}
          />
          <SelectField
            value={filters.freezeType}
            onChange={(value) => setFilters((current) => ({ ...current, freezeType: value }))}
            options={placeholderOptions.freezeType}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input
              type="checkbox"
              checked={enablePaging}
              onChange={(event) => setEnablePaging(event.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            Enable Paging
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <FilterActions onSearch={() => void handleSearch()} onClear={() => void handleClear()} isLoading={loading} />
            <Button
              variant="outline"
              size="sm"
              disabled={!rows.length}
              startIcon={<Download className="h-4 w-4" />}
              onClick={exportCsv}
            >
              Export CSV
            </Button>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead>
              <tr>
                {[
                  "Username",
                  "Full Name",
                  "Balance",
                  "Player Current Status",
                  "Freeze Date",
                  "Freeze Type",
                  "Reason",
                  "Process Status",
                  "Add Note",
                  "",
                ].map((header) => (
                  <th
                    key={header || "actions"}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading frozen accounts...
                  </td>
                </tr>
              ) : !rows.length ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No data
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      <Link
                        href={`/player-management/player-info/${encodeURIComponent(row.id)}`}
                        className="font-medium text-brand-500 hover:underline"
                      >
                        {row.username}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{row.fullName || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.balance)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge label={row.statusLabel} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{formatDate(row.updatedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">-</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">-</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">-</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">-</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <PlayerQuickActions player={row} onRefresh={() => loadReport(pagination.current_page, filters)} hideViewAction />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {enablePaging || pagination.last_page > 1 ? (
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Showing {pagination.from} to {pagination.to} of {pagination.total} entries
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.current_page <= 1 || loading}
                onClick={() => void loadReport(pagination.current_page - 1, filters)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.current_page >= (pagination.last_page || 1) || loading}
                onClick={() => void loadReport(pagination.current_page + 1, filters)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function TextField({
  value,
  placeholder,
  onChange,
}: {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
    />
  );
}

function SelectField({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
    >
      {options.map((option) => (
        <option key={`${option.label}-${option.value}`} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function StatusBadge({ label }: { label: string }) {
  const normalized = label.trim().toLowerCase();
  const color =
    normalized === "active"
      ? "success"
      : normalized === "pending"
      ? "warning"
      : normalized === "frozen"
      ? "info"
      : normalized === "terminated"
      ? "error"
      : normalized === "inactive"
      ? "neutral"
      : "neutral";

  return (
    <Badge color={color} variant="light" size="sm">
      {label}
    </Badge>
  );
}

function escapeCsv(value: string) {
  const safeValue = value ?? "";
  if (safeValue.includes(",") || safeValue.includes("\"") || safeValue.includes("\n")) {
    return `"${safeValue.replace(/"/g, "\"\"")}"`;
  }
  return safeValue;
}

export default FrozenAccountsReportClient;
