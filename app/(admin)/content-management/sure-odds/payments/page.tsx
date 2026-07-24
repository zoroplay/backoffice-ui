 "use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import {
  fetchSureOddPayments,
  sureOddPaymentId,
  sureOddPaymentName,
  sureOddPaymentPhone,
  sureOddPaymentStatus,
  sureOddPaymentTitle,
  type SureOddPaymentRecord,
} from "../api";

export default function SureOddsPaymentsPage() {
  const [rows, setRows] = useState<SureOddPaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadPayments() {
      setLoading(true);
      try {
        const data = await fetchSureOddPayments();
        if (!cancelled) setRows(data);
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to load sure odd payments");
          setRows([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadPayments();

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
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{sureOddPaymentStatus(payment) === 0 ? "Not Treated" : "Treated"}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {sureOddPaymentStatus(payment) === 0 ? "-" : "-"}
                      </span>
                    </td>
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
