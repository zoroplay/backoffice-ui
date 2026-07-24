import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import AccountingReportClient from "./AccountingReportClient";

export default function AccountingReportPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Accounting Reporting" />
      <AccountingReportClient />
    </div>
  );
}
