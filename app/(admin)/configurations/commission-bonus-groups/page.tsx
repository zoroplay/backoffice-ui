"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  ConfigurationBadge,
  ConfigurationMetrics,
  ConfigurationSection,
  ConfigurationShell,
} from "../components/ConfigurationShell";
import {
  blankCommissionBonusGroup,
  fetchCommissionBonusGroups,
  minimumCommissionBonusGroups,
  saveCommissionBonusGroups,
  type CommissionBonusGroupRow,
} from "../api";

const minimumGroupCount = 4;

function nextGroupLabel(rows: CommissionBonusGroupRow[]) {
  if (!rows.length) return "A";
  const last = rows[rows.length - 1]?.group || "A";
  return String.fromCharCode(last.charCodeAt(0) + 1);
}

function relabelRows(rows: CommissionBonusGroupRow[]) {
  return rows.map((row, index) => ({
    ...row,
    group: String.fromCharCode(65 + index),
  }));
}

function GroupField({
  value,
  onChange,
  suffix,
}: {
  value: string;
  onChange: (value: string) => void;
  suffix?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
      {suffix ? (
        <span className="text-sm text-gray-500 dark:text-gray-400">{suffix}</span>
      ) : null}
    </div>
  );
}

export default function CommissionBonusGroupsPage() {
  const [rows, setRows] = useState<CommissionBonusGroupRow[]>(
    minimumCommissionBonusGroups()
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const totalStakeTarget = useMemo(
    () =>
      rows.reduce((sum, row) => {
        const normalized = Number(
          String(row.target_stake).replace(/[^0-9.-]+/g, "")
        );
        return Number.isFinite(normalized) ? sum + normalized : sum;
      }, 0),
    [rows]
  );

  const highestRate = useMemo(
    () =>
      rows.reduce((max, row) => {
        const normalized = Number(String(row.rate).replace(/[^0-9.-]+/g, ""));
        return Number.isFinite(normalized) ? Math.max(max, normalized) : max;
      }, 0),
    [rows]
  );

  const loadRows = useCallback(async (initial = false) => {
    (initial ? setLoading : setRefreshing)(true);

    try {
      setRows(await fetchCommissionBonusGroups());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load commission bonus groups"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadRows(true);
  }, [loadRows]);

  function updateRow(
    index: number,
    key: keyof Omit<CommissionBonusGroupRow, "group">,
    value: string
  ) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row
      )
    );
  }

  function addRow() {
    setRows((current) => [
      ...current,
      blankCommissionBonusGroup(nextGroupLabel(current)),
    ]);
  }

  function removeRow(index: number) {
    setRows((current) => {
      const next = current.filter((_, rowIndex) => rowIndex !== index);
      return relabelRows(
        next.length >= minimumGroupCount ? next : minimumCommissionBonusGroups()
      );
    });
  }

  async function submitRows(event: React.FormEvent) {
    event.preventDefault();

    if (rows.length < minimumGroupCount) {
      toast.error("Bonus groups must not be less than 4");
      return;
    }

    setSaving(true);
    try {
      await saveCommissionBonusGroups(rows);
      toast.success("Saved");
      await loadRows();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save commission bonus groups"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ConfigurationShell
      title="Manage Commission Bonus Groups"
      description="Configure commission bonus thresholds with the same editable group table, add-row workflow, and save contract the Nuxt page used."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Groups",
            value: String(rows.length),
            detail: "Minimum of 4 required",
          },
          {
            label: "Max Bonus Rate",
            value: `${highestRate || 0}%`,
            detail: "Highest configured rate",
          },
          {
            label: "Stake Target",
            value: totalStakeTarget
              ? totalStakeTarget.toLocaleString()
              : "0",
            detail: "Combined target stake",
          },
          {
            label: "Route Parity",
            value: "Live",
            detail: "Nuxt endpoint restored",
          },
        ]}
      />

      <ConfigurationSection
        title="Bonus Groups"
        description="Nuxt saved the full bonus group table and blocked submission when fewer than four groups existed."
      >
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading commission bonus groups...
          </div>
        ) : (
          <form className="space-y-5" onSubmit={submitRows}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Groups A-D are required before save is allowed.
              </div>
              <button
                type="button"
                onClick={() => void loadRows()}
                className="inline-flex items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${
                    refreshing ? "animate-spin" : ""
                  }`}
                />
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Group
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Avg. Min Sel
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Avg. Max Sel
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      GGR Margin &lt; 80%
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      GGR Margin &gt;= 80%
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Bonus Rate
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Target Stake
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Target Coupon
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-600 dark:text-gray-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                  {rows.map((row, index) => (
                    <tr key={row.group}>
                      <td className="px-4 py-3">
                        <ConfigurationBadge tone="success">
                          Group {row.group}
                        </ConfigurationBadge>
                      </td>
                      <td className="px-4 py-3">
                        <GroupField
                          value={row.min_sel}
                          onChange={(value) =>
                            updateRow(index, "min_sel", value)
                          }
                        />
                      </td>
                      <td className="px-4 py-3">
                        <GroupField
                          value={row.max_sel}
                          onChange={(value) =>
                            updateRow(index, "max_sel", value)
                          }
                        />
                      </td>
                      <td className="px-4 py-3">
                        <GroupField
                          value={row.rate_is_less}
                          onChange={(value) =>
                            updateRow(index, "rate_is_less", value)
                          }
                          suffix="%"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <GroupField
                          value={row.rate_is_more}
                          onChange={(value) =>
                            updateRow(index, "rate_is_more", value)
                          }
                          suffix="%"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <GroupField
                          value={row.rate}
                          onChange={(value) => updateRow(index, "rate", value)}
                          suffix="%"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <GroupField
                          value={row.target_stake}
                          onChange={(value) =>
                            updateRow(index, "target_stake", value)
                          }
                        />
                      </td>
                      <td className="px-4 py-3">
                        <GroupField
                          value={row.target_coupon}
                          onChange={(value) =>
                            updateRow(index, "target_coupon", value)
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {rows.length > minimumGroupCount && index >= minimumGroupCount ? (
                          <button
                            type="button"
                            onClick={() => removeRow(index)}
                            className="inline-flex items-center rounded-md border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
                          >
                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                            Remove
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center rounded-md border border-green-300 px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-50 dark:border-green-500/30 dark:text-green-300 dark:hover:bg-green-500/10"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add More
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center rounded-md bg-brand-500 px-5 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Save Changes
              </button>
            </div>
          </form>
        )}
      </ConfigurationSection>
    </ConfigurationShell>
  );
}
