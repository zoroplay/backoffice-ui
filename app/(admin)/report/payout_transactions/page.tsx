import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import PayoutTransactionsClient from "./PayoutTransactionsClient";

export default function PayoutTransactionsPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Payout Transactions" />
      <PayoutTransactionsClient />
    </div>
  );
}
