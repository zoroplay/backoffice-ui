"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { withAuth } from "@/utils/withAuth";

function SupportPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Online Help" />

      <section className="rounded-lg border border-gray-200 bg-white px-6 py-16 text-center shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">
          Coming Soon
        </h1>
      </section>
    </div>
  );
}

export default withAuth(SupportPage);
