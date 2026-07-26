"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { withAuth } from "@/utils/withAuth";

const panels = [
  "Financial Overview",
  "Bonus Spent & NGR Overview",
  "Virtual Actvity GGR",
  "Active Players",
  "GGR & NGR by Client Type",
  "FTDS vs Conversions",
] as const;

function ReportingDashboardPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Reporting Dashboard" />
      <section className="grid gap-5 xl:grid-cols-2">
        {panels.map((title) => (
          <article
            key={title}
            className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                {title}
              </h2>
            </div>
            <div className="p-5">
              <div className="h-72 rounded-md border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900" />
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

export default withAuth(ReportingDashboardPage);
