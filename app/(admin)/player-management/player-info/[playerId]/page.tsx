"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Check, RefreshCw, ShieldCheck, ShieldX } from "lucide-react";
import { toast } from "sonner";

import {
  activeBonusCount,
  awardCompletedBonus,
  bonusStatusLabel,
  deactivateActiveBonus,
  detailValue,
  fetchPlayerActiveBonuses,
  fetchPlayerDetails,
  isBonusActive,
  playerProfitLoss,
  type ActiveBonusRow,
  type PlayerAccountDetail,
} from "@/app/(admin)/player-management/playerAccountsApi";
import {
  naira,
  PlayerBadge,
  PlayerManagementShell,
  PlayerMetrics,
  PlayerSection,
} from "@/app/(admin)/player-management/components/PlayerManagementShell";
import {
  updatePlayerReportStatus,
  verifyPlayerReportAccount,
} from "@/app/(admin)/player-management/reportsApi";
import { formatDate, money } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

function PlayerInfoPage() {
  const params = useParams();
  const playerId = String(params?.playerId ?? "");
  const [detail, setDetail] = useState<PlayerAccountDetail | null>(null);
  const [bonuses, setBonuses] = useState<ActiveBonusRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [bonusesLoading, setBonusesLoading] = useState(false);
  const [actingKey, setActingKey] = useState("");

  const loadPlayer = useCallback(async () => {
    if (!playerId) return;
    setLoading(true);

    try {
      const [playerDetail, activeBonuses] = await Promise.all([
        fetchPlayerDetails(playerId),
        fetchPlayerActiveBonuses(playerId),
      ]);
      setDetail(playerDetail);
      setBonuses(activeBonuses);
    } catch (error) {
      setDetail(null);
      setBonuses([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch player");
    } finally {
      setLoading(false);
    }
  }, [playerId]);

  useEffect(() => {
    void loadPlayer();
  }, [loadPlayer]);

  const loadBonuses = useCallback(async () => {
    if (!playerId) return;
    setBonusesLoading(true);

    try {
      setBonuses(await fetchPlayerActiveBonuses(playerId));
    } catch (error) {
      setBonuses([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch active bonuses");
    } finally {
      setBonusesLoading(false);
    }
  }, [playerId]);

  const user = detail?.user ?? {};
  const wallet = detail?.wallet ?? {};
  const username = detailValue(user, ["username"], "Player");
  const statusCode = Number(user.status ?? 0);
  const verified = Number(user.verified ?? 0) === 1 || user.verified === true;
  const profitLoss = playerProfitLoss(wallet);

  const metrics = useMemo(
    () => [
      {
        label: "Deposits",
        value: money(wallet.totalDeposits ?? wallet.total_deposit),
        detail: "Lifetime deposits",
      },
      {
        label: "Withdrawals",
        value: money(wallet.totalWithdrawals ?? wallet.total_withdrawals),
        detail: "Lifetime withdrawals",
      },
      {
        label: "Pending Withdrawals",
        value: money(wallet.pendingWithdrawals ?? wallet.pending_withdrawals),
        detail: "Outstanding requests",
      },
      {
        label: "Profit/Loss",
        value: naira(profitLoss),
        detail: profitLoss >= 0 ? "Positive balance delta" : "Negative balance delta",
      },
      {
        label: "Active Bonuses",
        value: String(activeBonusCount(bonuses)),
        detail: `${bonuses.length} bonus record(s) loaded`,
      },
    ],
    [bonuses, profitLoss, wallet.pendingWithdrawals, wallet.pending_withdrawals, wallet.totalDeposits, wallet.totalWithdrawals, wallet.total_deposit, wallet.total_withdrawals]
  );

  const handleVerify = useCallback(async () => {
    if (!playerId) return;
    const confirmed = window.confirm("Verify this account?");
    if (!confirmed) return;

    setActingKey("verify");

    try {
      await verifyPlayerReportAccount(playerId);
      toast.success("Account verified");
      await loadPlayer();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to verify account");
    } finally {
      setActingKey("");
    }
  }, [loadPlayer, playerId]);

  const handleStatusChange = useCallback(
    async (status: number, label: string) => {
      if (!playerId) return;
      const confirmed = window.confirm(`Are you sure you want to ${label.toLowerCase()} this account?`);
      if (!confirmed) return;

      setActingKey(label);

      try {
        await updatePlayerReportStatus(playerId, status);
        toast.success("Player status updated");
        await loadPlayer();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to update player status");
      } finally {
        setActingKey("");
      }
    },
    [loadPlayer, playerId]
  );

  const handleBonusAction = useCallback(
    async (bonus: ActiveBonusRow, action: "activate" | "deactivate") => {
      const confirmationText =
        action === "activate"
          ? `Award completed bonus "${bonus.name}"?`
          : `Deactivate bonus "${bonus.name}"?`;
      const confirmed = window.confirm(confirmationText);
      if (!confirmed) return;

      setActingKey(`${action}-${bonus.id}`);

      try {
        if (action === "activate") {
          await awardCompletedBonus(bonus, playerId);
          toast.success(`${bonus.name} awarded successfully`);
        } else {
          await deactivateActiveBonus(bonus, playerId, username);
          toast.success(`${bonus.name} deactivated successfully`);
        }

        await loadBonuses();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : `Unable to ${action} bonus`);
      } finally {
        setActingKey("");
      }
    },
    [loadBonuses, playerId, username]
  );

  return (
    <PlayerManagementShell
      title={loading ? "Player Account" : `Player Account: ${username}`}
      description="Live player profile view backed by player detail and active bonus endpoints from the source application."
    >
      <PlayerMetrics metrics={metrics} />

      <PlayerSection title="Account Overview">
        {loading ? (
          <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
            Loading player information...
          </div>
        ) : !detail ? (
          <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
            Player data is not available.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {detailValue(user, ["firstName"], username)}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {detail.country || "-"} | Registered:{" "}
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {formatDate(user.registered)}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!verified ? (
                  <Button
                    variant="outline"
                    onClick={() => void handleVerify()}
                    disabled={actingKey === "verify"}
                    startIcon={<ShieldCheck className="h-4 w-4" />}
                  >
                    Verify Account
                  </Button>
                ) : null}
                {statusCode !== 1 ? (
                  <Button
                    variant="outline"
                    onClick={() => void handleStatusChange(1, "Activate")}
                    disabled={actingKey === "Activate"}
                    startIcon={<Check className="h-4 w-4" />}
                  >
                    Activate Account
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => void handleStatusChange(3, "Freeze")}
                      disabled={actingKey === "Freeze"}
                      startIcon={<ShieldX className="h-4 w-4" />}
                    >
                      Freeze Account
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => void handleStatusChange(4, "Terminate")}
                      disabled={actingKey === "Terminate"}
                    >
                      Terminate Account
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
              <div className="rounded-lg border border-gray-200 dark:border-gray-800">
                <dl className="divide-y divide-gray-100 dark:divide-gray-900">
                  {[
                    ["Username", detailValue(user, ["username"])],
                    ["Code", detailValue(user, ["code"])],
                    ["Email", detailValue(user, ["email"])],
                    ["Phone", detailValue(user, ["phoneNumber", "phone_number", "phone"])],
                    ["Date of Birth", detailValue(user, ["dateOfBirth", "date_of_birth"])],
                    ["Gender", detailValue(user, ["gender"])],
                    ["Address", detailValue(user, ["address"])],
                    ["Country", detail.country || "-"],
                    ["Status", statusCode === 1 ? "Active" : statusCode === 3 ? "Frozen" : statusCode === 4 ? "Terminated" : "Inactive"],
                    ["Verification", verified ? "Verified" : "Not Verified"],
                    ["Last Login", formatDate(user.lastLogin ?? user.last_login)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
                      <dd className="text-right font-medium text-gray-900 dark:text-white">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="space-y-4">
                <section className="rounded-lg border border-gray-200 dark:border-gray-800">
                  <div className="border-b border-gray-200 bg-gray-50 px-4 py-3 text-sm font-semibold text-gray-900 dark:border-gray-800 dark:bg-gray-900 dark:text-white">
                    Balance
                  </div>
                  <div className="p-4">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-500 dark:text-gray-400">
                          <th className="py-2">Wallet</th>
                          <th className="py-2">Real</th>
                          <th className="py-2">Bonus</th>
                          <th className="py-2">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                        <tr>
                          <td className="py-2 font-medium text-gray-900 dark:text-white">Sport</td>
                          <td className="py-2 text-gray-700 dark:text-gray-300">
                            {money(wallet.sportBalance)}
                          </td>
                          <td className="py-2 text-gray-700 dark:text-gray-300">
                            {money(wallet.sportBonusBalance)}
                          </td>
                          <td className="py-2 text-gray-700 dark:text-gray-300">
                            {money(
                              Number(wallet.sportBalance ?? 0) +
                                Number(wallet.sportBonusBalance ?? 0)
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2 font-medium text-gray-900 dark:text-white">Casino</td>
                          <td className="py-2 text-gray-700 dark:text-gray-300">{money(0)}</td>
                          <td className="py-2 text-gray-700 dark:text-gray-300">{money(0)}</td>
                          <td className="py-2 text-gray-700 dark:text-gray-300">{money(0)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Active bonus records
                    </span>
                    <PlayerBadge tone="info">{activeBonusCount(bonuses)}</PlayerBadge>
                  </div>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    Live bonus status is loaded from the source bonus service.
                  </p>
                </section>
              </div>
            </div>
          </div>
        )}
      </PlayerSection>

      <PlayerSection title="Active Bonuses">
        <div className="mb-4 flex justify-end">
          <Button
            variant="outline"
            onClick={() => void loadBonuses()}
            disabled={bonusesLoading}
            startIcon={<RefreshCw className={`h-4 w-4 ${bonusesLoading ? "animate-spin" : ""}`} />}
          >
            Refresh Bonuses
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {[
                  "Name",
                  "Bonus Type",
                  "Amount",
                  "Expiry Date",
                  "Created",
                  "Rolled Amount",
                  "Pending Amount",
                  "Total Rollover Count",
                  "Completed Rollover Count",
                  "Status",
                  "Action",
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
              {bonusesLoading ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    Loading active bonuses...
                  </td>
                </tr>
              ) : bonuses.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    No active bonuses.
                  </td>
                </tr>
              ) : (
                bonuses.map((bonus) => (
                  <tr key={bonus.id}>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{bonus.name}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{bonus.bonusType}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(bonus.amount)}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{formatDate(bonus.expiryDate)}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{formatDate(bonus.created)}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(bonus.rolledAmount)}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(bonus.pendingAmount)}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{bonus.totalRolloverCount}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{bonus.completedRolloverCount}</td>
                    <td className="px-4 py-3">
                      <PlayerBadge tone={isBonusActive(bonus.status) ? "success" : "neutral"}>
                        {bonusStatusLabel(bonus.status)}
                      </PlayerBadge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleBonusAction(bonus, "activate")}
                          disabled={actingKey === `activate-${bonus.id}`}
                        >
                          Award
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleBonusAction(bonus, "deactivate")}
                          disabled={actingKey === `deactivate-${bonus.id}` || !isBonusActive(bonus.status)}
                        >
                          Deactivate
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </PlayerSection>
    </PlayerManagementShell>
  );
}

export default withAuth(PlayerInfoPage);
