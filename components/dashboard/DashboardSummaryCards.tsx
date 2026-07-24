import React from "react";

interface SummaryMetric {
  id: string;
  label: string;
  value: string;
}

interface DashboardSummaryCardsProps {
  metrics: SummaryMetric[];
}

export function DashboardSummaryCards({ metrics }: DashboardSummaryCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <div
          key={metric.id}
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950"
        >
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {metric.label}
          </p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
            {metric.value}
          </p>
        </div>
      ))}
    </div>
  );
}
