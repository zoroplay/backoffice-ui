"use client";

import { withAuth } from "@/utils/withAuth";

import { CashflowView } from "../CashflowView";

function CashOutPage() {
  return <CashflowView activeTab="cash-out" />;
}

export default withAuth(CashOutPage);
