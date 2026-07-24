import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import CommissionReportClient from "./CommissionReportClient";

export default function CommissionReportPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Commissions Report" />
      <CommissionReportClient />
    </div>
  );
}
