"use client";

import { withAuth } from "@/utils/withAuth";

import LiveRiskReportPage from "../components/LiveRiskReportPage";

function ProfitabilityPage() {
  return <LiveRiskReportPage mode="profitability" />;
}

export default withAuth(ProfitabilityPage);
