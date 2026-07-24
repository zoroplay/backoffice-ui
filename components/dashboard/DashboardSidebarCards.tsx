import React from "react";

interface DashboardFinancialRow {
  label: string;
  value: string;
}

interface RealtimeData {
  onlinePlayers: number;
  newPlayers: number;
  totalPlayers: number;
}

interface DashboardSidebarCardsProps {
  realtimeData: RealtimeData;
  financialCards: DashboardFinancialRow[];
  balanceCards: DashboardFinancialRow[];
}

export function DashboardSidebarCards({
  realtimeData,
  financialCards,
  balanceCards,
}: DashboardSidebarCardsProps) {
  const renderFinancialCards = (rows: DashboardFinancialRow[]) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {rows.map((metric) => (
        <div
          key={metric.label}
          className="group relative overflow-hidden rounded-xl border border-gray-100 bg-gradient-to-br from-white via-white to-gray-50 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:border-gray-800 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900"
        >
          <div className="relative flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {metric.label}
            </p>
            <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              {metric.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6 min-w-0">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          Realtime Data
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            { label: "Online Players", value: String(realtimeData.onlinePlayers) },
            { label: "New Players", value: String(realtimeData.newPlayers) },
            { label: "Total Players", value: String(realtimeData.totalPlayers) },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border border-gray-100 p-4 shadow-sm dark:border-gray-800"
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {metric.label}
              </span>
              <p className="mt-3 text-xl font-semibold text-gray-900 dark:text-gray-100">
                {metric.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          Open Bets
        </h3>
        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          Open bets API is currently unavailable.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          Financial Performance
        </h3>
        <div className="mt-4">{renderFinancialCards(financialCards)}</div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          Player Balances
        </h3>
        <div className="mt-4">{renderFinancialCards(balanceCards)}</div>
      </div>
    </div>
  );
}
