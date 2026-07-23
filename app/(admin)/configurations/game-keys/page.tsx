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
  deleteGameKey,
  fetchCasinoProviders,
  fetchGameKeys,
  type GameKeyRow,
  type GameProvider,
  saveGameKeys,
} from "../api";

function createBlankRow(): GameKeyRow {
  return {
    id: "",
    provider: "",
    option: "",
    value: "",
    raw: {},
  };
}

function GameKeyField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
    />
  );
}

export default function GameKeysPage() {
  const [providers, setProviders] = useState<GameProvider[]>([]);
  const [rows, setRows] = useState<GameKeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);

  const providerOptions = useMemo(
    () =>
      providers.map((provider) => ({
        value: provider.slug,
        label: provider.name,
      })),
    [providers]
  );

  const loadPage = useCallback(
    async (initial = false) => {
      (initial ? setLoading : setRefreshing)(true);

      try {
        const [providerRows, keyRows] = await Promise.all([
          fetchCasinoProviders().catch((error) => {
            toast.error(
              error instanceof Error
                ? error.message
                : "Unable to load game providers"
            );
            return [];
          }),
          fetchGameKeys(),
        ]);

        setProviders(providerRows);
        setRows(keyRows.length ? keyRows : [createBlankRow()]);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Unable to load game keys"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadPage(true);
  }, [loadPage]);

  function updateRow(
    index: number,
    key: keyof Pick<GameKeyRow, "provider" | "option" | "value">,
    value: string
  ) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row
      )
    );
  }

  function addRow() {
    setRows((current) => [...current, createBlankRow()]);
  }

  async function removeRow(index: number) {
    const row = rows[index];
    if (!row) return;

    if (!row.id) {
      setRows((current) => {
        const next = current.filter((_, rowIndex) => rowIndex !== index);
        return next.length ? next : [createBlankRow()];
      });
      return;
    }

    setDeletingIndex(index);
    try {
      await deleteGameKey(row.id);
      toast.success("Key removed");
      setRows((current) => {
        const next = current.filter((_, rowIndex) => rowIndex !== index);
        return next.length ? next : [createBlankRow()];
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to remove game key"
      );
    } finally {
      setDeletingIndex(null);
    }
  }

  async function submitRows(event: React.FormEvent) {
    event.preventDefault();

    const filteredRows = rows.filter(
      (row) => row.provider.trim() || row.option.trim() || row.value.trim()
    );

    if (!filteredRows.length) {
      toast.error("Add at least one key row before saving");
      return;
    }

    if (
      filteredRows.some(
        (row) =>
          !row.provider.trim() || !row.option.trim() || !row.value.trim()
      )
    ) {
      toast.error("Provider, key, and value are required for every row");
      return;
    }

    setSaving(true);
    try {
      await saveGameKeys(filteredRows);
      toast.success("Settings has been saved");
      await loadPage();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save game keys"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ConfigurationShell
      title="Game Key Settings"
      description="Maintain provider-specific game integration keys with the same live load, add-row, remove-row, and bulk save flow the Nuxt page used."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Keys",
            value: String(rows.filter((row) => row.option || row.value).length),
            detail: "Visible rows",
          },
          {
            label: "Providers",
            value: String(providers.length),
            detail: "Loaded from casino dropdown",
          },
          {
            label: "Saved Rows",
            value: String(rows.filter((row) => row.id).length),
            detail: "Existing keys",
          },
          {
            label: "Route Parity",
            value: "Live",
            detail: "Nuxt endpoints restored",
          },
        ]}
      />

      <ConfigurationSection
        title="Settings"
        description="Nuxt loaded current keys, let operators add or remove rows inline, and saved the full array back to the games endpoint."
      >
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading game keys...
          </div>
        ) : (
          <form className="space-y-5" onSubmit={submitRows}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Provider options come from the casino dropdown endpoint.
              </div>
              <button
                type="button"
                onClick={() => void loadPage()}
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
                      Provider
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Key
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                      Value
                    </th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-600 dark:text-gray-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                  {rows.map((row, index) => (
                    <tr key={row.id || `row-${index}`}>
                      <td className="px-4 py-3">
                        {providerOptions.length ? (
                          <select
                            value={row.provider}
                            onChange={(event) =>
                              updateRow(index, "provider", event.target.value)
                            }
                            className="h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                          >
                            <option value="">Select provider</option>
                            {providerOptions.map((provider) => (
                              <option key={provider.value} value={provider.value}>
                                {provider.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <GameKeyField
                            value={row.provider}
                            onChange={(value) => updateRow(index, "provider", value)}
                            placeholder="Provider slug"
                          />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <GameKeyField
                          value={row.option}
                          onChange={(value) => updateRow(index, "option", value)}
                          placeholder="client_secret"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <GameKeyField
                          value={row.value}
                          onChange={(value) => updateRow(index, "value", value)}
                          placeholder="Value"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void removeRow(index)}
                          disabled={deletingIndex === index}
                          className="inline-flex items-center rounded-md border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
                        >
                          {deletingIndex === index ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Remove
                        </button>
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
                Submit
              </button>
            </div>
          </form>
        )}
      </ConfigurationSection>
    </ConfigurationShell>
  );
}
