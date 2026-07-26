"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { withAuth } from "@/utils/withAuth";

import { TicketSection } from "../components/TicketOpsShell";

function SportsPerformancePage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Exposure Monitor" />
      <TicketSection title="Status">
        <div className="py-12 text-center">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Undergoing Development
          </h2>
        </div>
      </TicketSection>
    </div>
  );
}

export default withAuth(SportsPerformancePage);
