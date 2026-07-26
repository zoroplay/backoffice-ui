"use client";

import { withAuth } from "@/utils/withAuth";

import { CashflowView } from "../CashflowView";

function ExpensesPage() {
  return <CashflowView activeTab="expenses" />;
}

export default withAuth(ExpensesPage);
