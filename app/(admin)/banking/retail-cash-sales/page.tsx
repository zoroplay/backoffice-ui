"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import { money } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  BankingMetrics,
  BankingPageShell,
  BankingSection,
} from "../components/BankingPageShell";
import {
  defaultRetailCashFilter,
  fetchCashierTransactions,
  fetchRetailCashTransactions,
  type CashbookRow,
  type RetailCashFilter,
} from "../liveBankingReports";
import { periodOptions, rangeForPeriod, type Period } from "../../report/liveReportApi";

const inputClassName =
  "h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

function RetailCashSalesPage() {
  const [filters, setFilters] = useState<RetailCashFilter>(defaultRetailCashFilter);
  const [rows, setRows] = useState<CashbookRow[]>([]);
  const [cashiersByAgent, setCashiersByAgent] = useState<Record<string, CashbookRow[]>>({});
  const [expandedAgentId, setExpandedAgentId] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingAgentId, setLoadingAgentId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const onlineSales = rows.reduce((sum, row) => sum + row.onlineSales, 0);
    const onlineWithdrawals = rows.reduce((sum, row) => sum + row.onlineWithdrawal, 0);
    const availableBalance = rows.reduce((sum, row) => sum + row.availableBalance, 0);

    return [
      {
        label: "Branches",
        value: String(rows.length),
        detail: hasSearched ? "Visible agent rows" : "Search to load agents",
      },
      {
        label: "Online Sales",
        value: money(onlineSales),
        detail: "Summed from the current branch rows",
      },
      {
        label: "Online Withdrawals",
        value: money(onlineWithdrawals),
        detail: "Summed from the current branch rows",
      },
      {
        label: "Available Balance",
        value: money(availableBalance),
        detail: "Current branch-level available balance",
      },
    ];
  }, [hasSearched, rows]);

  async function runSearch(nextFilters = filters) {
    setLoading(true);
    setHasSearched(true);
    setExpandedAgentId(null);
    setCashiersByAgent({});

    try {
      setRows(await fetchRetailCashTransactions(nextFilters));
    } catch (error) {
      setRows([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch retail cash transactions");
    } finally {
      setLoading(false);
    }
  }

  function resetFilters() {
    setFilters(defaultRetailCashFilter());
    setRows([]);
    setCashiersByAgent({});
    setExpandedAgentId(null);
    setHasSearched(false);
  }

  function onPeriodChange(period: Period) {
    setFilters((current) => ({
      ...current,
      period,
      ...rangeForPeriod(period, "legacy"),
    }));
  }

  async function toggleRow(row: CashbookRow) {
    if (expandedAgentId === row.agentId) {
      setExpandedAgentId(null);
      return;
    }

    setExpandedAgentId(row.agentId);
    if (cashiersByAgent[row.agentId]) return;

    setLoadingAgentId(row.agentId);
    try {
      const cashiers = await fetchCashierTransactions(row.agentId, filters);
      setCashiersByAgent((current) => ({ ...current, [row.agentId]: cashiers }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to fetch cashier transactions");
      setCashiersByAgent((current) => ({ ...current, [row.agentId]: [] }));
    } finally {
      setLoadingAgentId(null);
    }
  }

  return (
    <BankingPageShell
      title="Retail Cash Transactions"
      description="Browse the live branch and cashier cashbook report used by the Nuxt retail cash transactions route, backed by the cashbook endpoints instead of seeded table data."
    >
      <BankingMetrics metrics={metrics} />

      <BankingSection title="Filters">
        <form
          className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch();
          }}
        >
          <select
            value={filters.period}
            onChange={(event) => onPeriodChange(event.target.value as Period)}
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
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                from: event.target.value,
                period: "date_range",
              }))
            }
            placeholder="DD-MM-YYYY HH:mm:ss"
            className={inputClassName}
          />

          <input
            value={filters.to}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                to: event.target.value,
                period: "date_range",
              }))
            }
            placeholder="DD-MM-YYYY HH:mm:ss"
            className={inputClassName}
          />

          <div className="flex justify-end gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Searching..." : "Search"}
            </Button>
            <Button type="button" variant="outline" onClick={resetFilters} disabled={loading}>
              Clear
            </Button>
          </div>
        </form>
      </BankingSection>

      <BankingSection
        title="Results"
        description={`Calls GET /shop/cashbook/report?from=${filters.from}&to=${filters.to} and expands rows with GET /shop/cashbook/{agent_id}/cashiers/report using the same range.`}
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {[
                  "Name",
                  "Online sales",
                  "Total Online sales",
                  "Online Withdrawal",
                  "Total Online Withdrawals",
                  "Online Balance",
                  "Available Balance",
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
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading retail cash transactions...
                  </td>
                </tr>
              ) : !hasSearched ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Use the filters above to load the cashbook report.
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
                  const isExpanded = expandedAgentId === row.agentId;
                  const childRows = cashiersByAgent[row.agentId] ?? [];
                  const balance = row.onlineSales - row.onlineWithdrawal;

                  return (
                    <FragmentRow
                      key={row.agentId}
                      row={row}
                      isExpanded={isExpanded}
                      childRows={childRows}
                      loadingAgentId={loadingAgentId}
                      balance={balance}
                      onToggle={() => void toggleRow(row)}
                    />
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </BankingSection>
    </BankingPageShell>
  );
}

function FragmentRow({
  row,
  isExpanded,
  childRows,
  loadingAgentId,
  balance,
  onToggle,
}: {
  row: CashbookRow;
  isExpanded: boolean;
  childRows: CashbookRow[];
  loadingAgentId: string | null;
  balance: number;
  onToggle: () => void;
}) {
  return (
    <>
      <tr>
        <td className="whitespace-nowrap px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggle}
              className="rounded-md p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-900"
              aria-label={isExpanded ? "Collapse cashiers" : "Expand cashiers"}
            >
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
            <Link href={`/network/agent/${row.agentId}`} className="text-brand-600 dark:text-brand-300">
              {row.agentUsername || "-"}
            </Link>
          </div>
        </td>
        <td className="whitespace-nowrap px-4 py-3">{money(row.onlineSales)}</td>
        <td className="whitespace-nowrap px-4 py-3">{money(row.totalOnlineSales)}</td>
        <td className="whitespace-nowrap px-4 py-3">{money(row.onlineWithdrawal)}</td>
        <td className="whitespace-nowrap px-4 py-3">{money(row.totalOnlineWithdrawal)}</td>
        <td className={`whitespace-nowrap px-4 py-3 ${balance < 0 ? "text-red-500" : ""}`}>
          {money(balance)}
        </td>
        <td className="whitespace-nowrap px-4 py-3">{money(row.availableBalance)}</td>
      </tr>

      {isExpanded ? (
        <tr>
          <td colSpan={7} className="bg-gray-50 px-4 py-4 dark:bg-gray-900/50">
            {loadingAgentId === row.agentId ? (
              <div className="text-sm text-gray-500 dark:text-gray-400">Loading cashier rows...</div>
            ) : childRows.length === 0 ? (
              <div className="text-sm text-gray-500 dark:text-gray-400">No data available</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead>
                    <tr>
                      {[
                        "Name",
                        "Online sales",
                        "Total Online sales",
                        "Online Withdrawal",
                        "Total Online Withdrawals",
                        "Online Balance",
                        "Available Balance",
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
                    {childRows.map((cashier, index) => {
                      const cashierBalance = cashier.onlineSales - cashier.onlineWithdrawal;
                      return (
                        <tr key={`${row.agentId}-${index}`}>
                          <td className="whitespace-nowrap px-4 py-3">{cashier.agentUsername || "-"}</td>
                          <td className="whitespace-nowrap px-4 py-3">{money(cashier.onlineSales)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{money(cashier.totalOnlineSales)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{money(cashier.onlineWithdrawal)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{money(cashier.totalOnlineWithdrawal)}</td>
                          <td
                            className={`whitespace-nowrap px-4 py-3 ${
                              cashierBalance < 0 ? "text-red-500" : ""
                            }`}
                          >
                            {money(cashierBalance)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">{money(cashier.availableBalance)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </td>
        </tr>
      ) : null}
    </>
  );
}

export default withAuth(RetailCashSalesPage);
