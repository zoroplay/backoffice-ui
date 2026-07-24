import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/tables/DataTable";
import { LoadingState } from "@/components/common/LoadingState";
import type { ColumnDef } from "@tanstack/react-table";

type DashboardProductTabKey = "overall" | "sport" | "agents" | "mobile";

interface DashboardProductRow {
  product: string;
  turnover: number;
  margin: number;
  ggr: number;
  bonusGiven: number;
  bonusSpent: number;
  ngr: number;
}

const productLabelMap: Record<DashboardProductTabKey, string> = {
  overall: "Overall Gaming",
  sport: "Sport",
  agents: "Agents",
  mobile: "Mobile",
};

interface DashboardProductTabsProps {
  activeTab: DashboardProductTabKey;
  onTabChange: (val: DashboardProductTabKey) => void;
  productTabs: { key: DashboardProductTabKey; rows: DashboardProductRow[] }[];
  columns: ColumnDef<DashboardProductRow>[];
  isLoading: boolean;
}

export function DashboardProductTabs({
  activeTab,
  onTabChange,
  productTabs,
  columns,
  isLoading,
}: DashboardProductTabsProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <Tabs value={activeTab} onValueChange={(val) => onTabChange(val as DashboardProductTabKey)}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Product Turnover Snapshot
            </h3>
          </div>
          <TabsList className="hidden gap-2 rounded-full border border-gray-200 bg-transparent p-1 md:flex dark:border-gray-800">
            {(["overall", "sport", "agents", "mobile"] as DashboardProductTabKey[]).map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500 transition data-[state=active]:bg-brand-500 data-[state=active]:text-white dark:text-gray-400 dark:data-[state=active]:bg-brand-400 dark:data-[state=active]:text-gray-950"
              >
                {productLabelMap[tab]}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {productTabs.map((tab) => (
          <TabsContent key={tab.key} value={tab.key} className="px-5 pb-5 pt-4">
            {isLoading ? (
              <LoadingState className="py-8" />
            ) : (
              <DataTable columns={columns} data={tab.rows} />
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
