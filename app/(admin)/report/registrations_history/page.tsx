import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import RegistrationsHistoryClient from "./RegistrationsHistoryClient";

export default function RegistrationsHistoryPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Registrations History" />
      <RegistrationsHistoryClient />
    </div>
  );
}
