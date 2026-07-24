"use client";

import { withAuth } from "@/utils/withAuth";

import { CashflowView } from "../page";

function CashInPage() {
  return <CashflowView activeTab="cash-in" />;
}

export default withAuth(CashInPage);
