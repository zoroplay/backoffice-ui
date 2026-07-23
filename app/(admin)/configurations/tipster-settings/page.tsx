"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  ConfigurationMetrics,
  ConfigurationSection,
  ConfigurationShell,
} from "../components/ConfigurationShell";
import {
  blankTipsterSettingRow,
  fetchTipsterSettings,
  saveTipsterSettings,
  type TipsterSettingRow,
} from "../api";
import { withAuth } from "@/utils/withAuth";

function TipsterField({
  value,
  onChange,
  inputMode,
}: {
  value: string;
  onChange: (value: string) => void;
  inputMode: "decimal" | "numeric";
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      inputMode={inputMode}
      className="h-10 w-full min-w-[120px] rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
    />
  );
}

function TipsterSettingsPage() {
  const [rows, setRows] = useState<TipsterSettingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const highestAllowedRebets = useMemo(
    () =>
      rows.reduce((max, row) => {
        const count = Number(row.rebet_count);
        return Number.isFinite(count) ? Math.max(max, count) : max;
      }, 0),
    [rows]
  );

  const widestBand = useMemo(
    () =>
      rows.reduce((max, row) => {
        const minAmount = Number(row.min_amount);
        const maxAmount = Number(row.max_amount);
        if (!Number.isFinite(minAmount) || !Number.isFinite(maxAmount)) return max;
        return Math.max(max, maxAmount - minAmount);
      }, 0),
    [rows]
  );

  const loadRows = useCallback(async (initial = false) => {
    (initial ? setLoading : setRefreshing)(true);

    try {
      const nextRows = await fetchTipsterSettings();
      setRows(nextRows.length ? nextRows : [blankTipsterSettingRow()]);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load tipster settings"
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
    key: keyof Omit<TipsterSettingRow, "id">,
    value: string
  ) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row
      )
    );
  }

  function addRow() {
    setRows((current) => [...current, blankTipsterSettingRow()]);
  }

  function removeRow(index: number) {
    setRows((current) => {
      const next = current.filter((_, rowIndex) => rowIndex !== index);
      return next.length ? next : [blankTipsterSettingRow()];
    });
  }

  async function submitRows(event: React.FormEvent) {
    event.preventDefault();

    setSaving(true);
    try {
      await saveTipsterSettings(rows);
      toast.success("Tipster settings have been saved");
      await loadRows();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save tipster settings"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ConfigurationShell
      title="Tipsters Settings"
      description="Configure stake amount bands and allowed rebet counts with the same add-row, remove-row, and full-array save behavior the Nuxt settings page used."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Bands",
            value: String(rows.length),
            detail: "Saved as the full items array",
          },
          {
            label: "Highest Rebet Count",
            value: String(highestAllowedRebets),
            detail: "Current upper bound",
          },
          {
            label: "Widest Amount Band",
            value: widestBand ? widestBand.toLocaleString() : "0",
            detail: "Max range spread",
          },
          {
            label: "Route Parity",
            value: "Live",
            detail: "GET/POST /admin/settings/tipsters",
          },
        ]}
      />

      <ConfigurationSection
        title="Settings"
        description="Nuxt allowed operators to edit the full table inline, add more rows, remove rows, and submit the complete payload as { items: [...] }."
      >
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading tipster settings...
          </div>
        ) : (
          <form className="space-y-5" onSubmit={submitRows}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Editable amount bands are loaded from the live settings endpoint.
              </div>
              <div className="flex flex-wrap gap-2">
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
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center rounded-md border border-green-300 px-3 py-2 text-sm font-medium text-green-700 hover:bg-green-50 dark:border-green-500/30 dark:text-green-300 dark:hover:bg-green-500/10"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add More
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Min. Amount
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Max. Amount
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      No of allowed Rebet
                    </th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-600 dark:text-gray-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                  {rows.map((row, index) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <TipsterField
                          value={row.min_amount}
                          onChange={(value) => updateRow(index, "min_amount", value)}
                          inputMode="decimal"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <TipsterField
                          value={row.max_amount}
                          onChange={(value) => updateRow(index, "max_amount", value)}
                          inputMode="decimal"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <TipsterField
                          value={row.rebet_count}
                          onChange={(value) => updateRow(index, "rebet_count", value)}
                          inputMode="numeric"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => removeRow(index)}
                          className="inline-flex items-center rounded-md border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
                        >
                          <Trash2 className="mr-2 h-3.5 w-3.5" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center rounded-md bg-brand-500 px-5 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {saving ? "Saving..." : "Submit"}
              </button>
            </div>
          </form>
        )}
      </ConfigurationSection>
    </ConfigurationShell>
  );
}

export default withAuth(TipsterSettingsPage);
