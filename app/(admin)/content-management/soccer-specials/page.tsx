import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import SoccerSpecialsClient from "../components/SoccerSpecialsClient";

export default function SoccerSpecialsPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Soccer Specials" />
      <SoccerSpecialsClient />
    </div>
  );
}
