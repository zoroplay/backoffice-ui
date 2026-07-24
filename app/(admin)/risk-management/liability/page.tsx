"use client";

import { withAuth } from "@/utils/withAuth";

import LiveRiskReportPage from "../components/LiveRiskReportPage";

function LiabilityPage() {
  return <LiveRiskReportPage mode="liability" />;
}

export default withAuth(LiabilityPage);
