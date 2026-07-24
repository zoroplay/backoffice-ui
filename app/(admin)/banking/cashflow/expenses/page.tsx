"use client";

import { withAuth } from "@/utils/withAuth";

import { CashflowView } from "../page";

function ExpensesPage() {
  return <CashflowView activeTab="expenses" />;
}

export default withAuth(ExpensesPage);
