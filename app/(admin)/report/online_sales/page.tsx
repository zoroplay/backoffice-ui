import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import OnlineSalesClient from "./OnlineSalesClient";

export default function OnlineSalesReportPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Online Sales Report" />
      <OnlineSalesClient />
    </div>
  );
}
