import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import SystemTransactionsClient from "./SystemTransactionsClient";

export default function SystemTransactionsPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="System Transactions" />
      <SystemTransactionsClient />
    </div>
  );
}
