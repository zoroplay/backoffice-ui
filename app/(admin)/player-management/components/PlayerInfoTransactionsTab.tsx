"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";
import { formatDate, money, type Pagination } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import {
  fetchPlayerTransactions,
  type PlayerTransactionFilters,
  type PlayerTransactionRow,
} from "@/app/(admin)/player-management/playerInfoApi";

const defaultFilters: PlayerTransactionFilters = {
  startDate: "",
  endDate: "",
  search: "",
};

function statusLabel(status: string) {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "0" || normalized === "PENDING") return "Pending";
  if (normalized === "1" || normalized === "SUCCESSFUL" || normalized === "COMPLETED") return "Successful";
  if (normalized === "2" || normalized === "FAILED") return "Failed";
  if (normalized === "3" || normalized === "REJECTED") return "Rejected";
  if (normalized === "4" || normalized === "CANCELED" || normalized === "CANCELLED") return "Canceled";
  return normalized ? `${normalized.slice(0, 1)}${normalized.slice(1).toLowerCase()}` : "Unknown";
}

function statusClass(status: string) {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "PENDING" || normalized === "0") return "text-amber-600 dark:text-amber-300";
  if (normalized === "SUCCESSFUL" || normalized === "COMPLETED" || normalized === "1")
    return "text-green-600 dark:text-green-300";
  if (normalized === "FAILED" || normalized === "2") return "text-red-600 dark:text-red-300";
  if (normalized === "REJECTED" || normalized === "3") return "text-gray-700 dark:text-gray-300";
  if (normalized === "CANCELED" || normalized === "CANCELLED" || normalized === "4")
    return "text-gray-500 dark:text-gray-400";
  return "text-sky-600 dark:text-sky-300";
}

export function PlayerInfoTransactionsTab({ playerId }: { playerId: string }) {
  const [filters, setFilters] = useState<PlayerTransactionFilters>(defaultFilters);
  const [rows, setRows] = useState<PlayerTransactionRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    per_page: 0,
    from: 0,
    to: 0,
    current_page: 1,
    last_page: 1,
  });
  const [loading, setLoading] = useState(true);

  const loadTransactions = useCallback(
    async (page = 1, nextFilters = filters) => {
      setLoading(true);
      try {
        const result = await fetchPlayerTransactions(playerId, page, nextFilters);
        setRows(result.rows);
        setPagination(result.pagination);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to load transactions");
        setRows([]);
      } finally {
        setLoading(false);
      }
    },
    [filters, playerId]
  );

  useEffect(() => {
    void loadTransactions(1, defaultFilters);
  }, [loadTransactions]);

  return (
    <div className="space-y-4">
      <form
        className="grid gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 md:grid-cols-[1fr_1fr_1fr_auto_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          void loadTransactions(1, filters);
        }}
      >
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Start Date
          <input
            type="date"
            value={filters.startDate}
            onChange={(event) =>
              setFilters((current) => ({ ...current, startDate: event.target.value }))
            }
            className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          End Date
          <input
            type="date"
            value={filters.endDate}
            onChange={(event) =>
              setFilters((current) => ({ ...current, endDate: event.target.value }))
            }
            className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Transaction Type
          <select
            value={filters.search}
            onChange={(event) =>
              setFilters((current) => ({ ...current, search: event.target.value }))
            }
            className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">All Types</option>
            <option value="debit">Debit</option>
            <option value="credit">Credit</option>
            <option value="deposit">Deposit</option>
            <option value="withdraw">Withdraw</option>
            <option value="wallet adjustment">Wallet Adjustment</option>
          </select>
        </label>
        <div className="flex items-end">
          <Button type="submit" disabled={loading}>
            {loading ? "Loading..." : "Filter"}
          </Button>
        </div>
        <div className="flex items-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setFilters(defaultFilters);
              void loadTransactions(1, defaultFilters);
            }}
          >
            Clear all filters
          </Button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              {["Date", "Transaction ID", "Operation Type", "Description", "Amount", "Balance", "Wallet", "Status"].map((header) => (
                <th key={header} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                  No record found
                </td>
              </tr>
            ) : (
              rows.map((transaction) => {
                const isCredit = transaction.type === "credit";
                return (
                  <tr key={transaction.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {formatDate(transaction.date)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {transaction.transactionId}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {transaction.operationType}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{transaction.description}</td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 font-medium ${
                        isCredit ? "text-green-600 dark:text-green-300" : "text-red-600 dark:text-red-300"
                      }`}
                    >
                      {isCredit ? money(transaction.amount) : `-${money(transaction.amount)}`}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {money(transaction.balance)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                      {transaction.wallet}
                    </td>
                    <td className={`whitespace-nowrap px-4 py-3 font-medium ${statusClass(transaction.status)}`}>
                      {statusLabel(transaction.status)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400 md:flex-row md:items-center md:justify-between">
          <span>
            Showing {pagination.from} to {pagination.to} of {pagination.total} entries
          </span>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pagination.current_page <= 1 || loading}
              onClick={() => void loadTransactions(pagination.current_page - 1, filters)}
            >
              Previous
            </Button>
            <span>
              Page {pagination.current_page} of {pagination.last_page || 1}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pagination.current_page >= (pagination.last_page || 1) || loading}
              onClick={() => void loadTransactions(pagination.current_page + 1, filters)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
