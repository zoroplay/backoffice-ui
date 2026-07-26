"use client";

import { withAuth } from "@/utils/withAuth";

import { CashflowView } from "./CashflowView";

function CashflowRoutePage() {
  return <CashflowView activeTab="cashbooks" />;
}

export default withAuth(CashflowRoutePage);
