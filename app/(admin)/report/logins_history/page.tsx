import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import LoginHistoryClient from "./LoginHistoryClient";

export default function LoginsHistoryPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Logins History" />
      <LoginHistoryClient />
    </div>
  );
}
