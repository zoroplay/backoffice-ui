"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { POSTREQUEST } from "@/utils/base_request";
import { withAuth } from "@/utils/withAuth";

import {
  BankingMetrics,
  BankingPageShell,
  BankingSection,
} from "../../components/BankingPageShell";

type AnyRecord = Record<string, any>;

const cashflowTabs = [
  { label: "CashBooks", href: "/banking/cashflow/cash-books" },
  { label: "Cash In", href: "/banking/cashflow/cash-in" },
  { label: "Cash Out", href: "/banking/cashflow/cash-out" },
  { label: "Expenses", href: "/banking/cashflow/expenses" },
  { label: "Deductions", href: "/banking/cashflow/deductions" },
  { label: "Standings", href: "/banking/cashflow/standings" },
  { label: "Settings", href: "/banking/cashflow/settings" },
] as const;

const periodOptions = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "current_week", label: "Current Week" },
  { value: "last_week", label: "Last Week" },
  { value: "current_month", label: "Current Month" },
  { value: "last_month", label: "Last Month" },
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "date_range", label: "Date Range" },
] as const;

function clientId() {
  return process.env.NEXT_PUBLIC_CLIENT_ID ?? "";
}

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function successFrom(value: unknown) {
  return asRecord(value).success !== false;
}

function messageFrom(value: unknown, fallback: string) {
  const body = asRecord(value);
  return String(body.message || body.description || body.error || fallback);
}

function recordsFrom(value: unknown) {
  const body = asRecord(value);
  if (Array.isArray(body.data)) return body.data.map(asRecord);
  if (Array.isArray(asRecord(body.data).data)) return asRecord(body.data).data.map(asRecord);
  if (Array.isArray(body.results)) return body.results.map(asRecord);
  if (Array.isArray(value)) return value.map(asRecord);
  return [];
}

function dayString(date: Date) {
  return new Intl.DateTimeFormat("en-GB").format(date).replace(/\//g, "-");
}

function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function setHours(date: Date, hours: number, minutes: number, seconds: number) {
  const next = new Date(date);
  next.setHours(hours, minutes, seconds, 0);
  return next;
}

function formatDateTime(date: Date) {
  const [day, month, year] = dayString(date).split("-");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
}

function rangeForPeriod(period: string) {
  const now = new Date();
  switch (period) {
    case "today":
      return {
        from: formatDateTime(setHours(now, 0, 0, 0)),
        to: formatDateTime(setHours(now, 23, 59, 59)),
      };
    case "yesterday": {
      const yesterday = addDays(now, -1);
      return {
        from: formatDateTime(setHours(yesterday, 0, 0, 0)),
        to: formatDateTime(setHours(yesterday, 23, 59, 59)),
      };
    }
    case "current_week": {
      const start = addDays(now, 1 - (now.getDay() || 7));
      const end = addDays(start, 6);
      return {
        from: formatDateTime(setHours(start, 0, 0, 0)),
        to: formatDateTime(setHours(end, 23, 59, 59)),
      };
    }
    case "last_week": {
      const currentWeekStart = addDays(now, 1 - (now.getDay() || 7));
      const start = addDays(currentWeekStart, -7);
      const end = addDays(start, 6);
      return {
        from: formatDateTime(setHours(start, 0, 0, 0)),
        to: formatDateTime(setHours(end, 23, 59, 59)),
      };
    }
    case "current_month": {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return {
        from: formatDateTime(setHours(start, 0, 0, 0)),
        to: formatDateTime(setHours(end, 23, 59, 59)),
      };
    }
    case "last_month": {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        from: formatDateTime(setHours(start, 0, 0, 0)),
        to: formatDateTime(setHours(end, 23, 59, 59)),
      };
    }
    case "last_30_days":
      return {
        from: formatDateTime(setHours(addDays(now, -30), 0, 0, 0)),
        to: formatDateTime(setHours(now, 23, 59, 59)),
      };
    default:
      return {
        from: formatDateTime(setHours(now, 0, 0, 0)),
        to: formatDateTime(setHours(now, 23, 59, 59)),
      };
  }
}

function StandingsPage() {
  const initialRange = rangeForPeriod("today");
  const [rows, setRows] = useState<AnyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterData, setFilterData] = useState({
    period: "today",
    from: initialRange.from,
    to: initialRange.to,
  });

  const metrics = useMemo(
    () => [
      { label: "Branches", value: String(rows.length), detail: "Live agent rows" },
      { label: "Period", value: periodOptions.find((item) => item.value === filterData.period)?.label ?? "Today", detail: "Displayed range" },
      { label: "From", value: filterData.from.split(" ")[0] || "-", detail: "Start date" },
      { label: "To", value: filterData.to.split(" ")[0] || "-", detail: "End date" },
    ],
    [filterData.from, filterData.period, filterData.to, rows.length]
  );

  useEffect(() => {
    async function loadRows() {
      setLoading(true);
      try {
        const response = await POSTREQUEST<unknown>(`/admin/retail/${clientId()}/agents`, {});
        if (!response.ok || !successFrom(response.data)) {
          throw new Error(response.error || messageFrom(response.data, "Unable to fetch branches"));
        }
        setRows(recordsFrom(response.data));
      } finally {
        setLoading(false);
      }
    }

    void loadRows();
  }, []);

  return (
    <BankingPageShell
      title="Standings"
      description="Use the live retail branch list behind the Nuxt standings sheet and preserve its request-style branch rows."
    >
      <CashflowNav activeHref="/banking/cashflow/standings" />
      <BankingMetrics metrics={metrics} />

      <BankingSection title="Standings Sheet">
        <form className="mb-6 grid gap-4 md:grid-cols-4">
          <label className="space-y-2 text-sm">
            <span className="font-medium text-gray-700 dark:text-gray-200">Period</span>
            <select
              value={filterData.period}
              onChange={(event) => {
                const nextPeriod = event.target.value;
                const nextRange = rangeForPeriod(nextPeriod);
                setFilterData({
                  period: nextPeriod,
                  from: nextRange.from,
                  to: nextRange.to,
                });
              }}
              className={inputClassName}
            >
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-sm">
            <span className="font-medium text-gray-700 dark:text-gray-200">From</span>
            <input
              value={filterData.from}
              onChange={(event) =>
                setFilterData((current) => ({ ...current, from: event.target.value }))
              }
              className={inputClassName}
            />
          </label>

          <label className="space-y-2 text-sm">
            <span className="font-medium text-gray-700 dark:text-gray-200">To</span>
            <input
              value={filterData.to}
              onChange={(event) =>
                setFilterData((current) => ({ ...current, to: event.target.value }))
              }
              className={inputClassName}
            />
          </label>

          <div className="flex items-end">
            <button
              type="button"
              className="h-10 w-full rounded-md bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
            >
              Apply
            </button>
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {["Branch", "Opening", "Cash", "Shortage", "Outstanding", "To", "Form"].map((column) => (
                  <th
                    key={column}
                    className={`px-4 py-3 font-semibold text-gray-700 dark:text-gray-200 ${
                      column === "Branch" ? "text-left" : "text-center"
                    }`}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No record found
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr key={String(row.id ?? index)}>
                    <td className="px-4 py-3">{String(row.name ?? row.username ?? "Unnamed branch")}</td>
                    <td className="px-4 py-3">
                      <input readOnly value={String(row.avaialable_balance ?? row.available_balance ?? "")} className={cellInputClassName} />
                    </td>
                    <td className="px-4 py-3">
                      <input className={cellInputClassName} />
                    </td>
                    <td className="px-4 py-3">
                      <input readOnly className={cellInputClassName} />
                    </td>
                    <td className="px-4 py-3">
                      <input readOnly value="0" className={cellInputClassName} />
                    </td>
                    <td className="px-4 py-3">
                      <input className={cellInputClassName} />
                    </td>
                    <td className="px-4 py-3">
                      <input className={cellInputClassName} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={7} className="px-4 py-4 text-right">
                  <button
                    type="button"
                    className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                  >
                    Request
                  </button>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </BankingSection>
    </BankingPageShell>
  );
}

function CashflowNav({ activeHref }: { activeHref: string }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-2 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex flex-wrap gap-2">
        {cashflowTabs.map((tab) => {
          const selected = tab.href === activeHref;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                selected
                  ? "bg-brand-500 text-white"
                  : "border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const inputClassName =
  "h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const cellInputClassName =
  "h-10 w-full rounded-md border border-gray-300 bg-white px-2 text-center text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

export default withAuth(StandingsPage);
