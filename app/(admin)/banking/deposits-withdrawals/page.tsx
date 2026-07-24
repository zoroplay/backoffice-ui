"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  clientId,
  emptyPagination,
  formatDate,
  money,
  type Pagination,
} from "@/app/(admin)/tickets/components/ticketApiHelpers";
import Button from "@/components/ui/button/Button";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal/Modal";
import { withAuth } from "@/utils/withAuth";

import {
  BankingBadge,
  BankingMetrics,
  BankingPageShell,
  BankingSection,
} from "../components/BankingPageShell";
import {
  defaultDepositWithdrawalFilter,
  fetchDeposits,
  fetchPaymentMethods,
  fetchWithdrawals,
  updateWithdrawalStatus,
  type DepositRecord,
  type DepositWithdrawalFilter,
  type PaymentMethodOption,
  type WithdrawalRecord,
} from "../liveBankingReports";
import { periodOptions, rangeForPeriod, type Period } from "../../report/liveReportApi";

const inputClassName =
  "h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const withdrawalStatusOptions = [
  { value: "", label: "Transaction Status" },
  { value: "0", label: "Pending" },
  { value: "1", label: "Successful" },
  { value: "2", label: "Failed" },
  { value: "3", label: "Rejected" },
  { value: "4", label: "Canceled" },
] as const;

const depositStatusOptions = [
  { value: "", label: "Transaction Status" },
  { value: "0", label: "Pending" },
  { value: "1", label: "Completed" },
  { value: "2", label: "Cancelled/Failed" },
] as const;

function DepositsWithdrawalsPage() {
  const [activeTab, setActiveTab] = useState<"Withdrawal" | "Deposit">("Withdrawal");
  const [filters, setFilters] = useState<DepositWithdrawalFilter>(defaultDepositWithdrawalFilter);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRecord[]>([]);
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [paging, setPaging] = useState(true);
  const [totalAmount, setTotalAmount] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMethods, setLoadingMethods] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<WithdrawalRecord | null>(null);
  const [rejectComment, setRejectComment] = useState("");

  const visibleRows = activeTab === "Withdrawal" ? withdrawals : deposits;
  const pendingCount =
    activeTab === "Withdrawal"
      ? withdrawals.filter((item) => item.status === 0).length
      : deposits.filter((item) => item.status === 0).length;

  const metrics = useMemo(
    () => [
      {
        label: activeTab === "Withdrawal" ? "Withdrawals" : "Deposits",
        value: money(totalAmount),
        detail: hasSearched ? "Current result total" : "Search to load records",
      },
      {
        label: "Visible Rows",
        value: String(visibleRows.length),
        detail: hasSearched ? "Rows on the current page" : "No results loaded",
      },
      {
        label: "Pending",
        value: String(pendingCount),
        detail:
          activeTab === "Withdrawal"
            ? "Requests still awaiting review"
            : "Deposits still marked pending",
      },
      {
        label: "Payment Methods",
        value: loadingMethods ? "..." : String(paymentMethods.length),
        detail: "Fetched from the live wallet endpoint",
      },
    ],
    [activeTab, hasSearched, loadingMethods, paymentMethods.length, pendingCount, totalAmount, visibleRows.length]
  );

  useEffect(() => {
    let mounted = true;

    async function loadMethods() {
      setLoadingMethods(true);
      try {
        const methods = await fetchPaymentMethods();
        if (mounted) setPaymentMethods(methods);
      } catch (error) {
        if (mounted) {
          setPaymentMethods([]);
          toast.error(error instanceof Error ? error.message : "Unable to fetch payment methods");
        }
      } finally {
        if (mounted) setLoadingMethods(false);
      }
    }

    void loadMethods();

    return () => {
      mounted = false;
    };
  }, []);

  async function runSearch(page = 1, nextFilters = filters, nextTab = activeTab) {
    const requestedPage = paging ? page : 1;
    setLoading(true);
    setHasSearched(true);

    try {
      if (nextTab === "Withdrawal") {
        const result = await fetchWithdrawals(nextFilters, requestedPage);
        setWithdrawals(result.rows);
        setDeposits([]);
        setTotalAmount(result.totalAmount);
        setPagination(result.pagination);
      } else {
        const result = await fetchDeposits(nextFilters, requestedPage);
        setDeposits(result.rows);
        setWithdrawals([]);
        setTotalAmount(result.totalAmount);
        setPagination(result.pagination);
      }
    } catch (error) {
      setWithdrawals([]);
      setDeposits([]);
      setTotalAmount(0);
      setPagination({ ...emptyPagination, current_page: requestedPage });
      toast.error(error instanceof Error ? error.message : "Unable to fetch transactions");
    } finally {
      setLoading(false);
    }
  }

  function resetResults() {
    setHasSearched(false);
    setWithdrawals([]);
    setDeposits([]);
    setTotalAmount(0);
    setPagination(emptyPagination);
  }

  function resetFilters() {
    setFilters(defaultDepositWithdrawalFilter());
    setPaging(true);
    resetResults();
  }

  function onPeriodChange(period: Period) {
    setFilters((current) => ({
      ...current,
      period,
      ...rangeForPeriod(period, "legacy"),
    }));
  }

  function onTabChange(nextTab: "Withdrawal" | "Deposit") {
    setActiveTab(nextTab);
    setRejecting(null);
    setRejectComment("");
    resetResults();
  }

  async function handleApprove(withdrawal: WithdrawalRecord) {
    if (!window.confirm("Are you sure?")) return;

    setUpdatingId(withdrawal.id);
    try {
      const message = await updateWithdrawalStatus(withdrawal.id, "approve");
      toast.success(message || "Withdrawal approved");
      await runSearch(pagination.current_page || 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to approve withdrawal");
    } finally {
      setUpdatingId(null);
    }
  }

  async function submitReject() {
    if (!rejecting) return;
    if (!window.confirm("Are you sure?")) return;

    setUpdatingId(rejecting.id);
    try {
      const message = await updateWithdrawalStatus(rejecting.id, "reject", rejectComment);
      toast.success(message || "Withdrawal rejected");
      setRejecting(null);
      setRejectComment("");
      await runSearch(pagination.current_page || 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to reject withdrawal");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <BankingPageShell
      title="Deposits / Withdrawals Manager"
      description="Run the live wallet deposit and withdrawal workflow from the Nuxt banking route, including payment method filtering, paged results, and withdrawal approval or rejection."
    >
      <BankingMetrics metrics={metrics} />

      <BankingSection title="Filters">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch(1);
          }}
        >
          <div className="inline-flex rounded-lg border border-gray-200 p-1 dark:border-gray-800">
            {(["Withdrawal", "Deposit"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => onTabChange(tab)}
                className={`rounded-md px-4 py-2 text-sm font-medium ${
                  activeTab === tab
                    ? "bg-brand-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-900"
                }`}
              >
                {tab === "Withdrawal" ? "Withdrawals" : "Deposits"}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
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

            <select
              value={filters.status}
              onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
              className={inputClassName}
            >
              {(activeTab === "Withdrawal" ? withdrawalStatusOptions : depositStatusOptions).map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              value={filters.paymentMethod}
              onChange={(event) =>
                setFilters((current) => ({ ...current, paymentMethod: event.target.value }))
              }
              className={inputClassName}
            >
              <option value="">Payment Method</option>
              {paymentMethods.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <input
              value={filters.username}
              onChange={(event) => setFilters((current) => ({ ...current, username: event.target.value }))}
              placeholder="Username"
              className={inputClassName}
            />

            <input
              value={filters.transactionId}
              onChange={(event) =>
                setFilters((current) => ({ ...current, transactionId: event.target.value }))
              }
              placeholder="Transaction ID"
              className={inputClassName}
            />

            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={paging}
                onChange={(event) => setPaging(event.target.checked)}
              />
              Enable Paging
            </label>

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Searching..." : "Search"}
              </Button>
              <Button type="button" variant="outline" onClick={resetFilters} disabled={loading}>
                Clear all filters
              </Button>
            </div>
          </div>
        </form>
      </BankingSection>

      <BankingSection
        title={activeTab === "Withdrawal" ? "Withdrawals" : "Deposits"}
        description={
          activeTab === "Withdrawal"
            ? `Calls POST /admin/wallet/withdrawals?page=${paging ? pagination.current_page : 1} and allows live approve / reject actions for pending requests.`
            : `Calls POST /admin/wallet/deposits?page=${paging ? pagination.current_page : 1} using the Nuxt filter contract, including startDate and endDate.`
        }
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-500 dark:text-gray-400">
          <span>Client ID: {clientId() || "-"}</span>
          <span>Total amount: {money(totalAmount)}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              {activeTab === "Withdrawal" ? (
                <tr>
                  {[
                    "Date Requested",
                    "Username",
                    "Name on file",
                    "Amount",
                    "Acct. No.",
                    "Acct. Name",
                    "Bank",
                    "Updated By",
                    "Status",
                    "Actions",
                  ].map((header) => (
                    <th
                      key={header}
                      className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              ) : (
                <tr>
                  {[
                    "Created Date",
                    "Last Updated Date",
                    "Transaction ID",
                    "Payment Method",
                    "Bank",
                    "Username",
                    "Full Name",
                    "Amount",
                    "Transaction Note",
                    "Status",
                    "Client Type",
                    "Handled By",
                    "Action",
                    "Approve",
                    "Decline Reason",
                    "Review Status",
                  ].map((header) => (
                    <th
                      key={header}
                      className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td
                    colSpan={activeTab === "Withdrawal" ? 10 : 16}
                    className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                  >
                    Loading transactions...
                  </td>
                </tr>
              ) : !hasSearched ? (
                <tr>
                  <td
                    colSpan={activeTab === "Withdrawal" ? 10 : 16}
                    className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                  >
                    Use the filters above to load {activeTab === "Withdrawal" ? "withdrawals" : "deposits"}.
                  </td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeTab === "Withdrawal" ? 10 : 16}
                    className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                  >
                    No record found
                  </td>
                </tr>
              ) : activeTab === "Withdrawal" ? (
                withdrawals.map((withdrawal) => (
                  <tr key={withdrawal.id}>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(withdrawal.created)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-brand-600 dark:text-brand-300">
                      <Link href={`/player-management/player-info/${withdrawal.userId}`}>
                        {withdrawal.username || "-"}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">-</td>
                    <td className="whitespace-nowrap px-4 py-3">{money(withdrawal.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{withdrawal.accountNumber || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">{withdrawal.accountName || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">{withdrawal.bankName || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">{withdrawal.updatedBy || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <WithdrawalStatusBadge status={withdrawal.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {withdrawal.status === 0 ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => void handleApprove(withdrawal)}
                            disabled={updatingId === withdrawal.id}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRejecting(withdrawal);
                              setRejectComment("");
                            }}
                            disabled={updatingId === withdrawal.id}
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                deposits.map((deposit) => (
                  <tr key={deposit.id}>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(deposit.createdAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(deposit.updatedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{deposit.transactionNo || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">{deposit.paymentMethod || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">-</td>
                    <td className="whitespace-nowrap px-4 py-3 text-brand-600 dark:text-brand-300">
                      <Link href={`/player-management/player-info/${deposit.userId}`}>
                        {deposit.username || "-"}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">-</td>
                    <td className="whitespace-nowrap px-4 py-3">{money(deposit.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3">-</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <DepositStatusBadge status={deposit.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{deposit.clientType || "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3">-</td>
                    <td className="whitespace-nowrap px-4 py-3">-</td>
                    <td className="whitespace-nowrap px-4 py-3">-</td>
                    <td className="whitespace-nowrap px-4 py-3">-</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {hasSearched && paging && (pagination.last_page ?? 1) > 1 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600 dark:text-gray-300">
            <span>
              Showing {pagination.from}-{pagination.to} of {pagination.total}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={loading || pagination.current_page <= 1}
                onClick={() => void runSearch(pagination.current_page - 1)}
              >
                Prev
              </Button>
              <span className="inline-flex items-center px-2">
                Page {pagination.current_page} of {pagination.last_page ?? 1}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={loading || pagination.current_page >= (pagination.last_page ?? 1)}
                onClick={() => void runSearch(pagination.current_page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </BankingSection>

      <Modal isOpen={Boolean(rejecting)} onClose={() => setRejecting(null)} size="lg">
        <ModalHeader>Leave a Comment</ModalHeader>
        <ModalBody className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            This matches the Nuxt rejection flow and sends the comment to
            `PUT /admin/wallet/withdrawals/update`.
          </p>
          <textarea
            rows={8}
            value={rejectComment}
            onChange={(event) => setRejectComment(event.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </ModalBody>
        <ModalFooter>
          <Button type="button" variant="outline" onClick={() => setRejecting(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void submitReject()}
            disabled={!rejecting || updatingId === rejecting?.id}
          >
            {updatingId === rejecting?.id ? "Saving..." : "Reject"}
          </Button>
        </ModalFooter>
      </Modal>
    </BankingPageShell>
  );
}

function WithdrawalStatusBadge({ status }: { status: number }) {
  if (status === 4) return <BankingBadge tone="danger">Cancelled</BankingBadge>;
  if (status === 3) return <BankingBadge tone="danger">Rejected</BankingBadge>;
  if (status === 2) return <BankingBadge tone="danger">Failed</BankingBadge>;
  if (status === 1) return <BankingBadge tone="success">Successful</BankingBadge>;
  return <BankingBadge tone="warning">Pending</BankingBadge>;
}

function DepositStatusBadge({ status }: { status: number }) {
  if (status === 1) return <BankingBadge tone="success">Completed</BankingBadge>;
  if (status === 2) return <BankingBadge tone="danger">Cancelled/Failed</BankingBadge>;
  return <BankingBadge tone="warning">Pending</BankingBadge>;
}

export default withAuth(DepositsWithdrawalsPage);
