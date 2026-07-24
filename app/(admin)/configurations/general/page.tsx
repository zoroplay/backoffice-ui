"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import {
  ConfigurationMetrics,
  ConfigurationSection,
  ConfigurationShell,
} from "../components/ConfigurationShell";
import {
  defaultGeneralSettings,
  fetchGeneralCountries,
  fetchGeneralSettings,
  saveGeneralSettings,
  type GeneralCountry,
  type GeneralSettingsValues,
} from "./api";

function Field({
  label,
  value,
  onChange,
  type = "text",
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-gray-800"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function RadioField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
      </legend>
      <div className="flex flex-wrap gap-3">
        {options.map((option) => {
          const active = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={`rounded-md border px-3 py-2 text-sm font-medium ${
                active
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function UploadField({
  label,
  previewUrl,
  onSelect,
  onClear,
}: {
  label: string;
  previewUrl: string;
  onSelect: (file: File | null) => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-3 rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </p>
      </div>
      <div className="flex min-h-[150px] items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt={`${label} preview`}
            className="max-h-[110px] max-w-full object-contain"
          />
        ) : (
          <div className="text-sm text-gray-500 dark:text-gray-400">No image selected</div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex cursor-pointer items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900">
          <Upload className="mr-2 h-4 w-4" />
          Choose File
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => onSelect(event.target.files?.[0] ?? null)}
          />
        </label>
        {previewUrl ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Remove
          </button>
        ) : null}
      </div>
    </div>
  );
}

const dayOptions = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
].map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

const ticketOptions = ["1", "2", "3"].map((value) => ({
  value,
  label: `Type ${value}`,
}));

const yesNoOptions = [
  { value: "Yes", label: "Yes" },
  { value: "No", label: "No" },
];

const enabledOptions = [
  { value: "1", label: "Yes" },
  { value: "0", label: "No" },
];

export default function GeneralConfigurationsPage() {
  const [form, setForm] = useState<GeneralSettingsValues>(defaultGeneralSettings());
  const [initialValues, setInitialValues] = useState<GeneralSettingsValues | null>(null);
  const [countries, setCountries] = useState<GeneralCountry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [printLogoFile, setPrintLogoFile] = useState<File | null>(null);

  const countryOptions = useMemo(
    () => countries.map((country) => ({ value: country.name, label: country.name })),
    [countries]
  );

  const loadPage = useCallback(async (initial = false) => {
    (initial ? setLoading : setRefreshing)(true);
    try {
      const [settings, countryRows] = await Promise.all([
        fetchGeneralSettings(),
        fetchGeneralCountries(),
      ]);
      setCountries(countryRows);
      setForm(settings);
      setInitialValues(settings);
      setLogoFile(null);
      setPrintLogoFile(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load general settings"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadPage(true);
  }, [loadPage]);

  function updateField<Key extends keyof GeneralSettingsValues>(
    key: Key,
    value: GeneralSettingsValues[Key]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleCountryChange(countryName: string) {
    const country = countries.find((item) => item.name === countryName) ?? null;
    setForm((current) => ({
      ...current,
      country: countryName,
      currency_code: country?.currency_code ?? current.currency_code,
      currency_symbol: country?.currency_symbol ?? current.currency_symbol,
      dial_code: country?.dial_code ?? current.dial_code,
    }));
  }

  async function saveForm(event: React.FormEvent) {
    event.preventDefault();

    setSaving(true);
    try {
      const saved = await saveGeneralSettings({
        values: form,
        logoFile,
        printLogoFile,
      });
      setForm(saved);
      setInitialValues(saved);
      setLogoFile(null);
      setPrintLogoFile(null);
      toast.success("Settings have been saved");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save general settings"
      );
    } finally {
      setSaving(false);
    }
  }

  const autoDisbursementEnabled = form.auto_disbursement === "1";
  const depositCommissionEnabled = form.allow_deposit_commission === "1";
  const withdrawalCommissionEnabled = form.allow_withdrawal_commission === "1";
  const webAffiliateEnabled = form.allow_web_affiliate_commission === "1";
  const taxEnabled = form.enable_tax === "1";

  return (
    <ConfigurationShell
      title="General Settings"
      description="Manage the core site configuration, including branding, cash thresholds, registration and account toggles, power bonus defaults, commission flags, affiliate integration keys, and tax settings from the live admin settings contract."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Country",
            value: form.country || "-",
            detail: "Operational region",
          },
          {
            label: "Withdrawal Range",
            value: `${form.min_withdrawal || "0"} - ${form.max_withdrawal || "0"}`,
            detail: "Minimum and maximum withdrawal",
          },
          {
            label: "Auto Disbursement",
            value: autoDisbursementEnabled ? "Enabled" : "Disabled",
            detail: `${form.auto_disbursement_per_day || "0"} per user/day`,
          },
          {
            label: "Tax",
            value: taxEnabled ? "Enabled" : "Disabled",
            detail: `Excise ${form.excise_tax || "0"} · WTH ${form.wth_tax || "0"}`,
          },
        ]}
      />

      <ConfigurationSection
        title="General Configuration"
        description="Nuxt loaded the general settings category from the admin settings endpoint, synced the selected country into currency and dial code fields, uploaded logos before save, and posted the full settings payload as form data."
      >
        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading general settings...
          </div>
        ) : (
          <form className="space-y-6" onSubmit={saveForm}>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void loadPage()}
                className="inline-flex items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <UploadField
                label="Main Logo"
                previewUrl={form.logo}
                onSelect={(file) => {
                  setLogoFile(file);
                  if (file) {
                    setForm((current) => ({
                      ...current,
                      logo: URL.createObjectURL(file),
                    }));
                  }
                }}
                onClear={() => {
                  setLogoFile(null);
                  updateField("logo", "");
                }}
              />
              <UploadField
                label="Print Logo"
                previewUrl={form.print_logo}
                onSelect={(file) => {
                  setPrintLogoFile(file);
                  if (file) {
                    setForm((current) => ({
                      ...current,
                      print_logo: URL.createObjectURL(file),
                    }));
                  }
                }}
                onClear={() => {
                  setPrintLogoFile(null);
                  updateField("print_logo", "");
                }}
              />
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <div className="space-y-4 rounded-lg border border-gray-200 p-5 dark:border-gray-800">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                  Region & Core Defaults
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <SelectField
                    label="Country of Operation"
                    value={form.country}
                    onChange={handleCountryChange}
                    options={countryOptions}
                  />
                  <Field
                    label="Currency Code"
                    value={form.currency_code}
                    onChange={(value) => updateField("currency_code", value)}
                  />
                  <Field
                    label="Currency Symbol"
                    value={form.currency_symbol}
                    onChange={(value) => updateField("currency_symbol", value)}
                  />
                  <Field
                    label="Dial Code"
                    value={form.dial_code}
                    onChange={(value) => updateField("dial_code", value)}
                  />
                  <SelectField
                    label="Commission Pay Day"
                    value={form.payment_day}
                    onChange={(value) => updateField("payment_day", value)}
                    options={dayOptions}
                  />
                  <SelectField
                    label="Print Ticket Style"
                    value={form.ticket_type}
                    onChange={(value) => updateField("ticket_type", value)}
                    options={ticketOptions}
                  />
                  <Field
                    label="Power Bonus Start Day"
                    type="date"
                    value={form.power_bonus_start_day?.slice(0, 10) ?? ""}
                    onChange={(value) => updateField("power_bonus_start_day", value)}
                  />
                  <Field
                    label="Slider Speed"
                    value={form.slider_speed}
                    onChange={(value) => updateField("slider_speed", value)}
                  />
                </div>
              </div>

              <div className="space-y-4 rounded-lg border border-gray-200 p-5 dark:border-gray-800">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                  Cashflow Thresholds
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Minimum Withdrawal"
                    value={form.min_withdrawal}
                    onChange={(value) => updateField("min_withdrawal", value)}
                  />
                  <Field
                    label="Maximum Withdrawal"
                    value={form.max_withdrawal}
                    onChange={(value) => updateField("max_withdrawal", value)}
                  />
                  <Field
                    label="Minimum Deposit"
                    value={form.min_deposit}
                    onChange={(value) => updateField("min_deposit", value)}
                  />
                  <Field
                    label="Max Upcoming Events Display"
                    value={form.max_event_weeks}
                    onChange={(value) => updateField("max_event_weeks", value)}
                  />
                  <Field
                    label="Booking Code Duration"
                    value={form.booking_duration}
                    onChange={(value) => updateField("booking_duration", value)}
                  />
                  <Field
                    label="Tipster Ticket Eligibility"
                    value={form.min_tipster_length}
                    onChange={(value) => updateField("min_tipster_length", value)}
                  />
                  <Field
                    label="Liability Threshold"
                    value={form.liability_threshold}
                    onChange={(value) => updateField("liability_threshold", value)}
                  />
                </div>

                {autoDisbursementEnabled ? (
                  <div className="grid gap-4 md:grid-cols-3">
                    <Field
                      label="Auto Disbursement Min"
                      value={form.auto_disbursement_min}
                      onChange={(value) =>
                        updateField("auto_disbursement_min", value)
                      }
                    />
                    <Field
                      label="Auto Disbursement Max"
                      value={form.auto_disbursement_max}
                      onChange={(value) =>
                        updateField("auto_disbursement_max", value)
                      }
                    />
                    <Field
                      label="Auto Disbursements per User/Day"
                      value={form.auto_disbursement_per_day}
                      onChange={(value) =>
                        updateField("auto_disbursement_per_day", value)
                      }
                    />
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-4 rounded-lg border border-gray-200 p-5 dark:border-gray-800">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                Feature Toggles
              </h3>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <RadioField
                  label="Allow Registration"
                  value={form.allow_registration}
                  onChange={(value) => updateField("allow_registration", value)}
                  options={yesNoOptions}
                />
                <RadioField
                  label="Enable Elbet User"
                  value={form.enable_elbet_user}
                  onChange={(value) => updateField("enable_elbet_user", value)}
                  options={enabledOptions}
                />
                <RadioField
                  label="Enable Bank Account"
                  value={form.enable_bank_account}
                  onChange={(value) => updateField("enable_bank_account", value)}
                  options={enabledOptions}
                />
                <RadioField
                  label="Enable Auto-disbursement"
                  value={form.auto_disbursement}
                  onChange={(value) => updateField("auto_disbursement", value)}
                  options={enabledOptions}
                />
                <RadioField
                  label="Enable Power Bonus"
                  value={form.enable_power_bonus}
                  onChange={(value) => updateField("enable_power_bonus", value)}
                  options={enabledOptions}
                />
                <RadioField
                  label="Allow Deposit Commission"
                  value={form.allow_deposit_commission}
                  onChange={(value) =>
                    updateField("allow_deposit_commission", value)
                  }
                  options={enabledOptions}
                />
                <RadioField
                  label="Allow Withdrawal Commission"
                  value={form.allow_withdrawal_commission}
                  onChange={(value) =>
                    updateField("allow_withdrawal_commission", value)
                  }
                  options={enabledOptions}
                />
                <RadioField
                  label="Enable Email Notifications"
                  value={form.enable_email_notifications}
                  onChange={(value) =>
                    updateField("enable_email_notifications", value)
                  }
                  options={enabledOptions}
                />
                <RadioField
                  label="Enable SMS Notifications"
                  value={form.enable_sms_notifications}
                  onChange={(value) =>
                    updateField("enable_sms_notifications", value)
                  }
                  options={enabledOptions}
                />
                <RadioField
                  label="Enable Web Affiliate"
                  value={form.allow_web_affiliate_commission}
                  onChange={(value) =>
                    updateField("allow_web_affiliate_commission", value)
                  }
                  options={enabledOptions}
                />
                <RadioField
                  label="Enable Tax"
                  value={form.enable_tax}
                  onChange={(value) => updateField("enable_tax", value)}
                  options={enabledOptions}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {depositCommissionEnabled ? (
                  <Field
                    label="Deposit Commission"
                    value={form.deposit_commission_percent}
                    onChange={(value) =>
                      updateField("deposit_commission_percent", value)
                    }
                  />
                ) : null}
                {withdrawalCommissionEnabled ? (
                  <Field
                    label="Withdrawal Commission"
                    value={form.withdrawal_commission_percent}
                    onChange={(value) =>
                      updateField("withdrawal_commission_percent", value)
                    }
                  />
                ) : null}
                {webAffiliateEnabled ? (
                  <Field
                    label="Web Affiliate Commission"
                    value={form.web_affiliate_commission}
                    onChange={(value) =>
                      updateField("web_affiliate_commission", value)
                    }
                  />
                ) : null}
                {taxEnabled ? (
                  <>
                    <Field
                      label="Excise Tax"
                      value={form.excise_tax}
                      onChange={(value) => updateField("excise_tax", value)}
                    />
                    <Field
                      label="WTH Tax"
                      value={form.wth_tax}
                      onChange={(value) => updateField("wth_tax", value)}
                    />
                  </>
                ) : null}
              </div>
            </div>

            <div className="space-y-4 rounded-lg border border-gray-200 p-5 dark:border-gray-800">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                Integration & Affiliate Keys
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label="Trackier API Key"
                  value={form.trackier_api_key}
                  onChange={(value) => updateField("trackier_api_key", value)}
                />
                <Field
                  label="Trackier Auth Code"
                  value={form.trackier_auth_code}
                  onChange={(value) => updateField("trackier_auth_code", value)}
                />
                <Field
                  label="Affiliate API Key"
                  value={form.affiliate_api_key}
                  onChange={(value) => updateField("affiliate_api_key", value)}
                />
                <Field
                  label="Affiliate Auth Code"
                  value={form.affiliate_auth_code}
                  onChange={(value) => updateField("affiliate_auth_code", value)}
                />
                <Field
                  label="Affiliate Brand ID"
                  value={form.affiliate_brand_id}
                  onChange={(value) => updateField("affiliate_brand_id", value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!initialValues) return;
                  setForm(initialValues);
                  setLogoFile(null);
                  setPrintLogoFile(null);
                }}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
              >
                Reset
              </button>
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
