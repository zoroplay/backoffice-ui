"use client";

import { withAuth } from "@/utils/withAuth";

import { CashflowView } from "../CashflowView";

function CashBooksPage() {
  return <CashflowView activeTab="cashbooks" />;
}

export default withAuth(CashBooksPage);
