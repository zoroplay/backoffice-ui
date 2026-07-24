"use client";

import Link from "next/link";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import { BankingSection } from "../../components/BankingPageShell";

const cashflowTabs = [
  { label: "CashBooks", href: "/banking/cashflow/cash-books" },
  { label: "Cash In", href: "/banking/cashflow/cash-in" },
  { label: "Cash Out", href: "/banking/cashflow/cash-out" },
  { label: "Expenses", href: "/banking/cashflow/expenses" },
  { label: "Deductions", href: "/banking/cashflow/deductions" },
  { label: "Standings", href: "/banking/cashflow/standings" },
  { label: "Settings", href: "/banking/cashflow/settings" },
];

export default function DefconPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Defcon" />
      <BankingSection title="Cashflow Tabs">
        <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-4 dark:border-gray-800">
          {cashflowTabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <div className="rounded-md border border-dashed border-gray-300 bg-gray-50 px-6 py-16 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
          ...
        </div>
      </BankingSection>
    </div>
  );
}
