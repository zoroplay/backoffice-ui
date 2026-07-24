"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { FilterActions } from "@/components/common/FilterActions";
import Button from "@/components/ui/button/Button";
import {
  defaultPlayerReportFilters,
  fetchCountries,
  fetchPlayerReportPage,
  fetchStates,
  type CountryOption,
  type PlayerReportFilters,
  type StateOption,
} from "../reportsApi";
import { PlayerQuickActions } from "@/app/(admin)/player-management/components/PlayerQuickActions";
import { money, type Pagination } from "@/app/(admin)/tickets/components/ticketApiHelpers";

type InactiveRow = Awaited<ReturnType<typeof fetchPlayerReportPage>>["rows"][number];

const clientTypeOptions = [
  { value: "", label: "Client Type" },
  { value: "client", label: "Client" },
  { value: "web", label: "Web" },
  { value: "mobile", label: "Mobile" },
  { value: "retail", label: "Retail" },
] as const;

const emptyPagination: Pagination = {
  total: 0,
  per_page: 10,
  from: 0,
  to: 0,
  current_page: 1,
  last_page: 1,
};

export default function InactivePlayersReportClient() {
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [states, setStates] = useState<StateOption[]>([]);
  const [filters, setFilters] = useState<PlayerReportFilters>(defaultPlayerReportFilters);
  const [rows, setRows] = useState<InactiveRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [loading, setLoading] = useState(true);
  const [loadingStates, setLoadingStates] = useState(false);

  const currentCountry = useMemo(
    () => countries.find((country) => country.id === filters.country) ?? null,
    [countries, filters.country]
  );

  const loadReport = useCallback(async (page = 1, nextFilters: PlayerReportFilters) => {
    setLoading(true);
    try {
      const result = await fetchPlayerReportPage("inactive", nextFilters, page);
      setRows(result.rows);
      setPagination(result.pagination);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load players");
      setRows([]);
      setPagination({ ...emptyPagination, current_page: page });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const initialFilters = defaultPlayerReportFilters();

    async function initialize() {
      try {
        const countryRows = await fetchCountries();
        if (!cancelled) {
          setCountries(countryRows);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to load countries");
        }
      }

      if (!cancelled) {
        void loadReport(1, initialFilters);
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [loadReport]);

  useEffect(() => {
    let cancelled = false;

    async function loadStateOptions() {
      if (!filters.country) {
        setStates([]);
        return;
      }

      setLoadingStates(true);
      try {
        const stateRows = await fetchStates(filters.country);
        if (!cancelled) {
          setStates(stateRows);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to load states");
          setStates([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingStates(false);
        }
      }
    }

    void loadStateOptions();

    return () => {
      cancelled = true;
    };
  }, [filters.country]);

  async function handleSearch() {
    await loadReport(1, filters);
  }

  async function handleClear() {
    const nextFilters = defaultPlayerReportFilters();
    setFilters(nextFilters);
    setStates([]);
    await loadReport(1, nextFilters);
  }

  function exportCsv() {
    const header = [
      "Username",
      "Full Name",
      "Phone Number",
      "Last Login Date",
      "Balance",
      "Process Status",
      "Add Note",
    ];
    const body = rows.map((row) => [
      row.username,
      row.fullName || "-",
      row.phoneNumber || "-",
      row.lastLogin || "-",
      money(row.balance),
      "-",
      "",
    ]);
    const csv = [header, ...body]
      .map((row) => row.map((value) => escapeCsv(value)).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "inactive_players_report.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Inactive Players Report" />

      <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="grid gap-4 md:grid-cols-4">
          <SelectField
            value={filters.country}
            onChange={(value) =>
              setFilters((current) => ({
                ...current,
                country: value,
                state: "",
              }))
            }
            options={[
              { value: "", label: "Country" },
              ...countries.map((country) => ({ value: country.id, label: country.name })),
            ]}
          />
          <SelectField
            value={filters.state}
            disabled={!currentCountry || loadingStates}
            onChange={(value) =>
              setFilters((current) => ({
                ...current,
                state: value,
              }))
            }
            options={[
              { value: "", label: loadingStates ? "Loading states" : "State" },
              ...states.map((state) => ({ value: state.id, label: state.name })),
            ]}
          />
          <TextField
            value={filters.username}
            placeholder="Username"
            onChange={(value) =>
              setFilters((current) => ({
                ...current,
                username: value,
              }))
            }
          />
          <SelectField
            value={filters.source}
            onChange={(value) =>
              setFilters((current) => ({
                ...current,
                source: value as PlayerReportFilters["source"],
              }))
            }
            options={clientTypeOptions.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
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
      </section>

      <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead>
              <tr>
                {[
                  "Username",
                  "Full Name",
                  "Phone Number",
                  "Last Login Date",
                  "Balance",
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
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading inactive players...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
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
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{row.phoneNumber || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{row.lastLogin || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.balance)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">-</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300" />
                    <td className="whitespace-nowrap px-4 py-3">
                      <PlayerQuickActions player={row} onRefresh={() => loadReport(pagination.current_page, filters)} hideViewAction />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.last_page > 1 ? (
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
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:disabled:bg-gray-800"
    >
      {options.map((option) => (
        <option key={`${option.label}-${option.value}`} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function escapeCsv(value: string) {
  const safeValue = value ?? "";
  if (safeValue.includes(",") || safeValue.includes("\"") || safeValue.includes("\n")) {
    return `"${safeValue.replace(/"/g, "\"\"")}"`;
  }
  return safeValue;
}
