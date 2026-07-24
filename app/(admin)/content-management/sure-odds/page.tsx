 "use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";

import {
  deleteSureOdd,
  fetchSureOdds,
  sureOddAmount,
  sureOddId,
  sureOddImage,
  sureOddTitle,
  type SureOddRecord,
} from "./api";

function money(value: number) {
  return `NGN ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export default function SureOddsPage() {
  const [rows, setRows] = useState<SureOddRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSureOdds() {
      setLoading(true);
      try {
        const data = await fetchSureOdds();
        if (!cancelled) setRows(data);
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to load sure odds");
          setRows([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadSureOdds();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(row: SureOddRecord) {
    if (!window.confirm("You will not be able to recover this item")) return;

    setActiveId(sureOddId(row));
    try {
      await deleteSureOdd(sureOddId(row));
      setRows((current) => current.filter((item) => sureOddId(item) !== sureOddId(row)));
      toast.success("Item has been removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete sure odd");
    } finally {
      setActiveId("");
    }
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Sure Odds Manager" />

      <div className="flex gap-2">
        <Link href="/content-management/sure-odds/add-new" className="rounded-md bg-success-500 px-4 py-2 text-sm font-medium text-white hover:bg-success-600">
          Add New
        </Link>
        <Link href="/content-management/sure-odds/payments" className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium dark:border-gray-700">
          Payments
        </Link>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">List</h2>
        </div>
        <div className="overflow-x-auto p-5">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {["Image", "Title", "Amount", "Actions"].map((head) => (
                  <th key={head} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading Please wait....
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No record found
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <tr key={sureOddId(item)}>
                    <td className="px-4 py-3">
                      {sureOddImage(item) ? (
                        <Image
                          src={sureOddImage(item)}
                          alt=""
                          width={256}
                          height={96}
                          unoptimized
                          className="h-24 max-w-64 rounded-md object-cover"
                        />
                      ) : (
                        <div className="flex h-24 w-40 items-center justify-center rounded-md border border-dashed border-gray-300 text-xs text-gray-500 dark:border-gray-700">
                          No image
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-brand-600 dark:text-brand-400">
                      <Link href={`/content-management/sure-odds/${sureOddId(item)}`}>{sureOddTitle(item)}</Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(sureOddAmount(item))}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex gap-2">
                        <Link href={`/content-management/sure-odds/${sureOddId(item)}`} className="rounded-md bg-brand-500 px-3 py-1.5 text-xs font-medium text-white">
                          Edit
                        </Link>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={activeId === sureOddId(item)}
                          onClick={() => void handleDelete(item)}
                        >
                          {activeId === sureOddId(item) ? "Deleting..." : "Delete"}
                        </Button>
                      </div>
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
