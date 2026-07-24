import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import SureOddsEditorClient from "../../components/SureOddsEditorClient";

export default function AddSureOddPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Add New" />
      <SureOddsEditorClient mode="add" />
    </div>
  );
}
