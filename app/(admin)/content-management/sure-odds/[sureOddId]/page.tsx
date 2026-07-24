import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import SureOddsEditorClient from "../../components/SureOddsEditorClient";

export default async function EditSureOddPage({
  params,
}: {
  params: Promise<{ sureOddId: string }>;
}) {
  const { sureOddId } = await params;

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Edit Sure Odd" />
      <SureOddsEditorClient mode="edit" sureOddId={sureOddId} />
    </div>
  );
}
