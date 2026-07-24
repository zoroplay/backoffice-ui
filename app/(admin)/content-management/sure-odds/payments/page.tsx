"use client";

import { useCallback, useEffect, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import {
  fetchSureOddPayments,
  type SureOddPaymentsPagination,
  sureOddPaymentId,
  sureOddPaymentName,
  sureOddPaymentPhone,
  sureOddPaymentStatus,
  sureOddPaymentTitle,
  type SureOddPaymentRecord,
} from "../api";

const emptyPagination: SureOddPaymentsPagination = {
  total: 0,
  per_page: 20,
  from: 0,
  to: 0,
  current_page: 1,
  last_page: 1,
};

export default function SureOddsPaymentsPage() {
  const [rows, setRows] = useState<SureOddPaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<SureOddPaymentsPagination>(emptyPagination);

  const loadPayments = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const result = await fetchSureOddPayments(page);
      setRows(result.rows);
      setPagination(result.pagination);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load sure odd payments");
      setRows([]);
      setPagination({ ...emptyPagination, current_page: page });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      try {
        const result = await fetchSureOddPayments(1);
        if (!cancelled) {
          setRows(result.rows);
          setPagination(result.pagination);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to load sure odd payments");
          setRows([]);
          setPagination(emptyPagination);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Sure Odds Payments" />
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">List</h2>
        </div>
        <div className="overflow-x-auto p-5">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {["Name", "Phone", "Sure Odd", "Status", "Action"].map((head) => (
                  <th key={head} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading Please wait....
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No record found
                  </td>
                </tr>
              ) : (
                rows.map((payment) => (
                  <tr key={sureOddPaymentId(payment)}>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{sureOddPaymentName(payment)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{sureOddPaymentPhone(payment)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{sureOddPaymentTitle(payment)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          sureOddPaymentStatus(payment) === 0
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                            : "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                        }`}
                      >
                        {sureOddPaymentStatus(payment) === 0 ? "Not Treated" : "Treated"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {sureOddPaymentStatus(payment) === 0 ? (
                        <button
                          type="button"
                          disabled
                          aria-label="Mark treated"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-green-600 text-white opacity-60"
                        >
                          <Check size={14} />
                        </button>
                      ) : (
                        <span className="text-xs text-gray-500 dark:text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 text-sm dark:border-gray-800 lg:flex-row lg:items-center lg:justify-between">
          <span className="text-gray-500 dark:text-gray-400">
            {pagination.total
              ? `${pagination.from} to ${pagination.to} of ${pagination.total}`
              : "0 entries"}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={pagination.current_page <= 1 || loading}
              onClick={() => void loadPayments(pagination.current_page - 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-gray-700"
            >
              Previous
            </button>
            <span className="text-gray-600 dark:text-gray-300">
              Page {pagination.current_page} of {pagination.last_page}
            </span>
            <button
              type="button"
              disabled={pagination.current_page >= pagination.last_page || loading}
              onClick={() => void loadPayments(pagination.current_page + 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-gray-700"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
