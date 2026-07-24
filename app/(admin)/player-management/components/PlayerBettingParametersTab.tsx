"use client";

import { useState } from "react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  defaultPlayerBettingParameters,
  savePlayerBettingParameters,
  type PlayerBettingParametersForm,
} from "@/app/(admin)/player-management/playerInfoApi";

const numericFields: Array<{ key: keyof PlayerBettingParametersForm; label: string }> = [
  { key: "min_withdrawal", label: "Minimum Withdrawal" },
  { key: "max_withdrawal", label: "Maximum Withdrawal" },
  { key: "max_payout", label: "Max Payout" },
  { key: "single_odd_length", label: "Single Odd Length" },
  { key: "combi_odd_length", label: "Combi Odd Length" },
  { key: "single_min", label: "Single Min Stake" },
  { key: "single_max", label: "Single Max Stake" },
  { key: "combi_min", label: "Combi Min Stake" },
  { key: "combi_max", label: "Combi Max Stake" },
  { key: "size_min", label: "Ticket Size Minimum" },
  { key: "size_max", label: "Ticket Size Maximum" },
  { key: "live_size_min", label: "Live Ticket Size Minimum" },
  { key: "live_size_max", label: "Live Ticket Size Maximum" },
  { key: "max_time_to_cancel", label: "Max Time to Cancel Ticket" },
  { key: "daily_cancel_limit", label: "Daily Ticket Cancel Limit" },
  { key: "single_max_winning", label: "Single Ticket Max Winning" },
  { key: "max_duplicate_ticket", label: "Max Allowed Duplicate Ticket" },
  { key: "min_bonus_odd", label: "Min Bonus Odd" },
  { key: "hold_bets_from", label: "Hold Bets From" },
];

const booleanFields: Array<{ key: keyof PlayerBettingParametersForm; label: string }> = [
  { key: "accept_prematch_bets", label: "Accept PreMatch Bets" },
  { key: "accept_live_bets", label: "Accept Live Bets" },
  { key: "enable_cashout", label: "Enable Cashout" },
  { key: "enable_cut_x", label: "Enable Cut (X)" },
  { key: "accept_system_bet", label: "Enable System Bet" },
  { key: "accept_split_bet", label: "Enable Split Bet" },
];

type Period = "day" | "night";

export function PlayerBettingParametersTab({ playerId }: { playerId: string }) {
  const [activePeriod, setActivePeriod] = useState<Period>("day");
  const [forms, setForms] = useState<Record<Period, PlayerBettingParametersForm>>({
    day: defaultPlayerBettingParameters("day"),
    night: defaultPlayerBettingParameters("night"),
  });
  const [saving, setSaving] = useState(false);

  function updateField<Key extends keyof PlayerBettingParametersForm>(
    period: Period,
    key: Key,
    value: PlayerBettingParametersForm[Key]
  ) {
    setForms((current) => ({
      ...current,
      [period]: {
        ...current[period],
        [key]: value,
      },
    }));
  }

  async function save() {
    setSaving(true);
    try {
      await savePlayerBettingParameters(playerId, forms[activePeriod]);
      toast.success("Risks has been saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save betting parameters");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <Tabs value={activePeriod} onValueChange={(value) => setActivePeriod(value as Period)}>
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <TabsList className="bg-white/80 dark:bg-gray-900/60">
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="night">Night</TabsTrigger>
          </TabsList>
          <Button type="button" onClick={() => void save()} disabled={saving}>
            {saving ? "Please wait..." : "Save"}
          </Button>
        </div>

        {(["day", "night"] as Period[]).map((period) => (
          <TabsContent key={period} value={period} className="mt-0 space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              {numericFields.map((field) => (
                <label key={String(field.key)} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {field.label}
                  <input
                    type="number"
                    value={String(forms[period][field.key])}
                    onChange={(event) => updateField(period, field.key, event.target.value)}
                    className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
                </label>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {booleanFields.map((field) => {
                const value = Number(forms[period][field.key]) === 1;
                return (
                  <div key={String(field.key)} className="space-y-2">
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-300">{field.label}</div>
                    <div className="inline-flex rounded-lg border border-gray-200 p-1 dark:border-gray-700">
                      <button
                        type="button"
                        onClick={() => updateField(period, field.key, 1)}
                        className={`rounded-md px-4 py-2 text-sm ${
                          value ? "bg-brand-500 text-white" : "text-gray-600 dark:text-gray-300"
                        }`}
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => updateField(period, field.key, 0)}
                        className={`rounded-md px-4 py-2 text-sm ${
                          !value ? "bg-brand-500 text-white" : "text-gray-600 dark:text-gray-300"
                        }`}
                      >
                        No
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
