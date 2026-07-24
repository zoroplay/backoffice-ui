"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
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
import { PlayerQuickActions } from "@/app/(admin)/player-management/components/PlayerQuickActions";
import { PlayerInfoTransactionsTab } from "@/app/(admin)/player-management/components/PlayerInfoTransactionsTab";
import { PlayerInfoGamingActivityTab } from "@/app/(admin)/player-management/components/PlayerInfoGamingActivityTab";
import { PlayerInfoEditDetailsTab } from "@/app/(admin)/player-management/components/PlayerInfoEditDetailsTab";
import { PlayerBettingParametersTab } from "@/app/(admin)/player-management/components/PlayerBettingParametersTab";
import { formatDate, money } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import Button from "@/components/ui/button/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

              <PlayerQuickActions player={{ id: playerId, username, verified: false, statusCode }} onRefresh={loadPlayer} hideViewAction />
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
                    [
                      "Verification",
                      Number(user.verified ?? 0) === 1 || user.verified === true
                        ? "Verified"
                        : "Not Verified",
                    ],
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

            <Tabs defaultValue="general" className="space-y-4">
              <TabsList className="h-auto flex-wrap rounded-lg border border-gray-200 bg-gray-50 p-1.5 dark:border-gray-800 dark:bg-gray-900">
                <TabsTrigger value="general">General</TabsTrigger>
                <TabsTrigger value="transactions">Transactions</TabsTrigger>
                <TabsTrigger value="gaming-activity">Gaming Activity</TabsTrigger>
                <TabsTrigger value="edit-details">Edit Details</TabsTrigger>
                <TabsTrigger value="logins">Logins</TabsTrigger>
                <TabsTrigger value="betting-parameters">Betting Parameters</TabsTrigger>
                <TabsTrigger value="active-bonus">Active Bonus</TabsTrigger>
              </TabsList>

              <TabsContent value="general" className="mt-0">
                <PlayerGeneralTab
                  user={user}
                  country={detail.country}
                  wallet={wallet}
                  totalDeposit={Number(wallet.totalDeposits ?? wallet.total_deposit ?? 0)}
                  totalWithdrawal={Number(wallet.totalWithdrawals ?? wallet.total_withdrawals ?? 0)}
                  pendingWithdrawal={Number(wallet.pendingWithdrawals ?? wallet.pending_withdrawals ?? 0)}
                />
              </TabsContent>

              <TabsContent value="transactions" className="mt-0">
                <PlayerInfoTransactionsTab playerId={playerId} />
              </TabsContent>

              <TabsContent value="gaming-activity" className="mt-0">
                <PlayerInfoGamingActivityTab playerId={playerId} username={username} />
              </TabsContent>

              <TabsContent value="edit-details" className="mt-0">
                <PlayerInfoEditDetailsTab playerId={playerId} onSaved={loadPlayer} />
              </TabsContent>

              <TabsContent value="logins" className="mt-0">
                <div className="rounded-lg border border-gray-200 bg-white p-6 text-sm text-gray-500 shadow-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
                  The source Nuxt page exposed this tab without a rendered logins view.
                </div>
              </TabsContent>

              <TabsContent value="betting-parameters" className="mt-0">
                <PlayerBettingParametersTab playerId={playerId} />
              </TabsContent>

              <TabsContent value="active-bonus" className="mt-0">
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      onClick={() => void loadBonuses()}
                      disabled={bonusesLoading}
                      startIcon={<RefreshCw className={`h-4 w-4 ${bonusesLoading ? "animate-spin" : ""}`} />}
                    >
                      Refresh Bonuses
                    </Button>
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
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
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </PlayerSection>
    </PlayerManagementShell>
  );
}

function PlayerGeneralTab({
  user,
  country,
  wallet,
  totalDeposit,
  totalWithdrawal,
  pendingWithdrawal,
}: {
  user: Record<string, unknown>;
  country: string;
  wallet: Record<string, unknown>;
  totalDeposit: number;
  totalWithdrawal: number;
  pendingWithdrawal: number;
}) {
  const lastDepositDate = user.lastDepositDate ?? wallet.lastDepositDate ?? wallet.last_deposit_date;
  const lastDepositAmount = Number(wallet.lastDepositAmount ?? wallet.last_deposit_amount ?? 0);
  const lastWithdrawalDate =
    user.lastWithdrawalDate ?? wallet.lastWithdrawalDate ?? wallet.last_withdrawal_date;
  const lastWithdrawalAmount = Number(
    wallet.lastWithdrawalAmount ?? wallet.last_withdrawal_amount ?? 0
  );
  const registered = user.registered ?? "";
  const lastLogin = user.lastLogin ?? user.last_login ?? "";
  const activityRows = [
    ["Registration Date", registered ? formatDate(registered) : "-"],
    ["Last Login Date", lastLogin ? formatDate(lastLogin) : "-"],
    [
      "Last Deposit",
      lastDepositDate ? `${formatDate(lastDepositDate)} (${money(lastDepositAmount)})` : "-",
    ],
    [
      "Last Withdrawal",
      lastWithdrawalDate ? `${formatDate(lastWithdrawalDate)} (${money(lastWithdrawalAmount)})` : "-",
    ],
    ["Last Bonus", "-"],
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 px-4 py-3 text-sm font-semibold text-gray-900 dark:border-gray-800 dark:text-white">
          General Details
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              <tr>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {detailValue(user, ["username"])}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {[detailValue(user, ["address"]), detailValue(user, ["state"]), country || detailValue(user, ["country"])]
                    .filter((value) => value && value !== "-")
                    .join(", ") || "-"}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {detailValue(user, ["dateOfBirth", "date_of_birth"])}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {detailValue(user, ["phoneNumber", "phone_number", "phone"])}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {detailValue(user, ["gender"], "Gender not updated")}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 px-4 py-3 text-sm font-semibold text-gray-900 dark:border-gray-800 dark:text-white">
          Activity
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {activityRows.map(([label, value]) => (
                <tr key={label}>
                  <td className="px-4 py-3 font-medium text-gray-700 dark:text-gray-300">{label}</td>
                  <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="border-b border-gray-200 px-4 py-3 text-sm font-semibold text-gray-900 dark:border-gray-800 dark:text-white">
          Financial
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {[
                  "Deposit",
                  "Withdrawals",
                  "Pending Withdrawals",
                  "Netcash",
                  "%Netcash/Deposit",
                  "%Bonus/Deposit",
                ].map((header) => (
                  <th key={header} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totalDeposit)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totalWithdrawal)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(pendingWithdrawal)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {money(totalDeposit - totalWithdrawal - pendingWithdrawal)}
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {totalDeposit ? (((totalDeposit - totalWithdrawal - pendingWithdrawal) / totalDeposit) * 100).toFixed(2) : "0.00"}%
                </td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                  {totalDeposit ? ((Number(wallet.sportBonusBalance ?? 0) / totalDeposit) * 100).toFixed(2) : "0.00"}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default withAuth(PlayerInfoPage);
