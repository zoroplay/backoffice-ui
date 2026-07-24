import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import ContentMessagingClient from "../components/ContentMessagingClient";

export default function ContentMessagingPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Messaging" />
      <ContentMessagingClient />
    </div>
  );
}
