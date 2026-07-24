import PageBreadcrumb from "@/components/common/PageBreadCrumb";

import WeeklyCouponClient from "../components/WeeklyCouponClient";

export default function WeeklyCouponPage() {
  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Weekly Coupon Management" />
      <WeeklyCouponClient />
    </div>
  );
}
