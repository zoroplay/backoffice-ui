import React from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
} from "recharts";
import Badge from "@/components/ui/badge/Badge";

interface StatisticsChartPoint {
  month: string;
  games: number;
  casino: number;
  sport: number;
  virtual: number;
}

interface DashboardChartProps {
  data: StatisticsChartPoint[];
  isDark: boolean;
  chartAxisColor: string;
  chartGridColor: string;
  chartTooltipBg: string;
  chartTooltipBorder: string;
}

export function DashboardChart({
  data,
  isDark,
  chartAxisColor,
  chartGridColor,
  chartTooltipBg,
  chartTooltipBorder,
}: DashboardChartProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Overall Turnover (YTD)
          </h3>
        </div>
        <Badge variant="light" color="info" size="sm">
          Live API
        </Badge>
      </div>
      <div className="mt-5 h-[320px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <CartesianGrid stroke={chartGridColor} strokeDasharray="4 6" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tick={{ fill: chartAxisColor, fontSize: 12 }}
              dy={10}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: chartAxisColor, fontSize: 12 }}
            />
            <Tooltip
              cursor={{
                fill: isDark
                  ? "rgba(148, 163, 184, 0.08)"
                  : "rgba(59, 130, 246, 0.08)",
              }}
              contentStyle={{
                background: chartTooltipBg,
                border: `1px solid ${chartTooltipBorder}`,
                borderRadius: "12px",
              }}
            />
            <Legend iconType="circle" wrapperStyle={{ paddingTop: 12 }} />
            <Bar dataKey="sport" fill="#2563eb" radius={[6, 6, 0, 0]} name="Sport" />
            <Area
              type="monotone"
              dataKey="casino"
              stroke="#7c3aed"
              fill="rgba(124, 58, 237, 0.18)"
              strokeWidth={2}
              name="Casino"
            />
            <Area
              type="monotone"
              dataKey="games"
              stroke="#16a34a"
              fill="rgba(22, 163, 74, 0.18)"
              strokeWidth={2}
              name="Games"
            />
            <Area
              type="monotone"
              dataKey="virtual"
              stroke="#f97316"
              fill="rgba(249, 115, 22, 0.18)"
              strokeWidth={2}
              name="Virtual"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
