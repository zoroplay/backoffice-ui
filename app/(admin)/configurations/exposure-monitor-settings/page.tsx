"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import {
  ConfigurationMetrics,
  ConfigurationSection,
  ConfigurationShell,
} from "../components/ConfigurationShell";
import {
  defaultExposureMonitorSettings,
  fetchExposureMonitorSettings,
  saveExposureMonitorSettings,
  type ExposureMonitorSettings,
} from "../api";

const refreshTimeOptions = [
  { value: "30000", label: "5 mins" },
  { value: "60000", label: "10 mins" },
  { value: "90000", label: "15 mins" },
  { value: "120000", label: "20 mins" },
];

function ExposureField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}

export default function ExposureMonitorSettingsPage() {
  const [form, setForm] = useState<ExposureMonitorSettings>(
    defaultExposureMonitorSettings
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const refreshLabel = useMemo(
    () =>
      refreshTimeOptions.find((option) => option.value === form.refresh_time)
        ?.label ?? "Custom",
    [form.refresh_time]
  );

  const loadSettings = useCallback(async (initial = false) => {
    (initial ? setLoading : setRefreshing)(true);

    try {
      setForm(await fetchExposureMonitorSettings());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load exposure monitor settings"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings(true);
  }, [loadSettings]);

  function updateField<Key extends keyof ExposureMonitorSettings>(
    key: Key,
    value: ExposureMonitorSettings[Key]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submitForm(event: React.FormEvent) {
    event.preventDefault();

    setSaving(true);
    try {
      await saveExposureMonitorSettings(form);
      toast.success("Exposure monitor settings have been saved");
      await loadSettings();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save exposure monitor settings"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ConfigurationShell
      title="Exposure Monitor Settings"
      description="Configure the exposure monitoring thresholds with the same live settings contract Nuxt used for display mode, amount range, notification email, completion percentage, page size, and refresh interval."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Monitor Type",
            value: form.monitor_type || "Stake / Pot Winnings",
            detail: "Ticket display mode",
          },
          {
            label: "Amount Trigger",
            value: form.amount_range || "-",
            detail: "Minimum amount threshold",
          },
          {
            label: "Page Size",
            value: form.page_size || "50",
            detail: "Tickets per page",
          },
          {
            label: "Refresh Interval",
            value: refreshLabel,
            detail: "Live list update cadence",
          },
        ]}
      />

      <ConfigurationSection
        title="Exposure Monitor"
        description="Nuxt loaded option-value rows from /admin/settings?category=exposure-monitor and saved the normalized form to /admin/settings/exposure-monitor."
      >
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading exposure monitor settings...
          </div>
        ) : (
          <form className="space-y-5" onSubmit={submitForm}>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void loadSettings()}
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

            <div className="grid gap-4 lg:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Display tickets with
                </span>
                <select
                  value={form.monitor_type}
                  onChange={(event) =>
                    updateField("monitor_type", event.target.value)
                  }
                  className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">Stake / Pot Winnings</option>
                  <option value="stake">Stake</option>
                  <option value="pot_winnings">Pot. Winnings</option>
                </select>
              </label>

              <ExposureField
                label="Amount"
                value={form.amount_range}
                onChange={(value) => updateField("amount_range", value)}
                placeholder=">= 1000000"
              />

              <ExposureField
                label="Send notification to"
                value={form.notification_email}
                onChange={(value) => updateField("notification_email", value)}
                type="email"
              />

              <ExposureField
                label="When Completion Percentage is"
                value={form.completion_percent}
                onChange={(value) => updateField("completion_percent", value)}
              />

              <ExposureField
                label="Max no. of tickets per page"
                value={form.page_size}
                onChange={(value) => updateField("page_size", value)}
              />

              <label className="block">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Refresh list every
                </span>
                <select
                  value={form.refresh_time}
                  onChange={(event) =>
                    updateField("refresh_time", event.target.value)
                  }
                  className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  {refreshTimeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center rounded-md bg-brand-500 px-5 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        )}
      </ConfigurationSection>
    </ConfigurationShell>
  );
}
