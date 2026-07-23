"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import {
  fetchPlayerLiabilityReport,
  type PlayerLiabilityReport,
} from "@/app/(admin)/player-management/playerAccountsApi";
import {
  naira,
  PlayerManagementShell,
  PlayerMetrics,
  PlayerSection,
} from "@/app/(admin)/player-management/components/PlayerManagementShell";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

function PlayerLiabilityReportPage() {
  const [report, setReport] = useState<PlayerLiabilityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadReport = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      setReport(await fetchPlayerLiabilityReport());
    } catch (error) {
      setReport(null);
      toast.error(error instanceof Error ? error.message : "Unable to fetch player liability report");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadReport(true);
  }, [loadReport]);

  const metrics = useMemo(() => {
    if (!report) {
      return [
        { label: "Balances", value: naira(0), detail: "Wallet liability" },
        { label: "Bonuses", value: naira(0), detail: "Bonus liability" },
        { label: "In Transit", value: naira(0), detail: "Pending movement" },
        { label: "Exposure", value: naira(0), detail: "Total tracked liability" },
      ];
    }

    const bonusLiability =
      report.balances.sportBonusBalance +
      report.balances.casinoBonusBalance +
      report.balances.virtualBonusBalance;

    return [
      {
        label: "Balances",
        value: naira(report.balances.totalPlayerBalances),
        detail: "Wallet liability",
      },
      {
        label: "Bonuses",
        value: naira(bonusLiability),
        detail: "Bonus liability",
      },
      {
        label: "In Transit",
        value: naira(report.fundsInTransit.total),
        detail: "Pending movement",
      },
      {
        label: "Exposure",
        value: naira(report.balances.totalPlayerBalances + report.fundsInTransit.total),
        detail: "Tracked liability",
      },
    ];
  }, [report]);

  return (
    <PlayerManagementShell
      title="Player Liability Report"
      description="Review live player balances and funds in transit using the same liability endpoint wired in the Nuxt application."
    >
      <PlayerMetrics metrics={metrics} />

      <div className="flex justify-end">
        <Button
          variant="outline"
          onClick={() => void loadReport(false)}
          disabled={refreshing}
          startIcon={<RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />}
        >
          Refresh
        </Button>
      </div>

      <PlayerSection title="Player Balances">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {[
                  "Sports Real Balance",
                  "Casino Real Balance",
                  "Virtual Real Balance",
                  "Sports Bonus Balance",
                  "Casino Bonus Balance",
                  "Virtual Bonus Balance",
                  "Total Player Balances",
                ].map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    Loading liability balances...
                  </td>
                </tr>
              ) : !report ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    No data
                  </td>
                </tr>
              ) : (
                <tr>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {naira(report.balances.sportRealBalance)}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {naira(report.balances.casinoRealBalance)}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {naira(report.balances.virtualRealBalance)}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {naira(report.balances.sportBonusBalance)}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {naira(report.balances.casinoBonusBalance)}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {naira(report.balances.virtualBonusBalance)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                    {naira(report.balances.totalPlayerBalances)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </PlayerSection>

      <PlayerSection title="Funds In Transit">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {["Pending Withdrawals", "Pending Deposit", "Total Funds In Transit"].map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    Loading funds in transit...
                  </td>
                </tr>
              ) : !report ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    No data
                  </td>
                </tr>
              ) : (
                <tr>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {naira(report.fundsInTransit.pendingWithdrawals)}
                  </td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                    {naira(report.fundsInTransit.pendingDeposits)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                    {naira(report.fundsInTransit.total)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </PlayerSection>
    </PlayerManagementShell>
  );
}

export default withAuth(PlayerLiabilityReportPage);
