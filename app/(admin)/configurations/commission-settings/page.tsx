"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Minus, Plus } from "lucide-react";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  createCommissionProfile,
  deleteCommissionProfile,
  fetchCommissionProfileById,
  fetchCommissionProfiles,
  updateCommissionProfile,
  type CommissionProfileDetail,
  type CommissionProfileSummary,
} from "./api";

type ProviderGroup = "sports" | "casino" | "poker" | "virtual" | "casino_live" | "";
type CalculationType =
  | "profit"
  | "flat"
  | "multiple"
  | "ggr"
  | "deposit"
  | "payout"
  | "livebet";
type CommissionType = "1" | "2" | "3" | "";
type LiveBetType = "prematch" | "live";

type RuleRow = {
  event: string;
  oddSet: boolean;
  percentage: string;
  minOdd: string;
  maxOdd: string;
};

type BonusConfig = {
  step_one_percent: string;
  step_one_sales: string;
  step_two_percent: string;
  step_two_sales: string;
  step_three_percent: string;
  step_three_sales: string;
  step_four_percent: string;
  min_monthly_ticket: string;
};

type FormState = {
  name: string;
  description: string;
  providerGroup: ProviderGroup;
  period: string;
  paymentDay: string;
  commissionType: CommissionType;
  calculationType: CalculationType;
  percentage: string;
  maxAmount: string;
  isDefault: boolean;
  provider_fee_casino: string;
};

const providerOptions = [
  { label: "Sport", value: "sports" },
  { label: "Casino", value: "casino" },
  { label: "Poker", value: "poker" },
  { label: "Virtual", value: "virtual" },
  { label: "Casino live", value: "casino_live" },
] as const;

const calculationOptions = [
  { label: "Profit", value: "profit" },
  { label: "Flat", value: "flat" },
  { label: "Multiple", value: "multiple" },
  { label: "GGR", value: "ggr" },
  { label: "Deposit", value: "deposit" },
  { label: "Payout", value: "payout" },
  { label: "Live Bet", value: "livebet" },
] as const;

const basePeriods = [
  { label: "Instant", value: "instant" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
] as const;

function blankRule(): RuleRow {
  return {
    event: "",
    oddSet: false,
    percentage: "",
    minOdd: "",
    maxOdd: "",
  };
}

function blankBonus(): BonusConfig {
  return {
    step_one_percent: "",
    step_one_sales: "",
    step_two_percent: "",
    step_two_sales: "",
    step_three_percent: "",
    step_three_sales: "",
    step_four_percent: "",
    min_monthly_ticket: "",
  };
}

function blankForm(): FormState {
  return {
    name: "",
    description: "",
    providerGroup: "",
    period: "",
    paymentDay: "",
    commissionType: "",
    calculationType: "flat",
    percentage: "",
    maxAmount: "",
    isDefault: false,
    provider_fee_casino: "",
  };
}

function stringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function boolValue(value: unknown) {
  return value === true || value === 1 || value === "1";
}

function normalizeRuleRows(value: unknown): RuleRow[] {
  if (!Array.isArray(value) || value.length === 0) return [blankRule()];
  return value.map((item) => {
    const row = item as Record<string, unknown>;
    return {
      event: stringValue(row.event),
      oddSet: boolValue(row.oddSet),
      percentage: stringValue(row.percentage),
      minOdd: stringValue(row.minOdd),
      maxOdd: stringValue(row.maxOdd),
    };
  });
}

function normalizeBonus(value: unknown): BonusConfig {
  const record = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    step_one_percent: stringValue(record.step_one_percent),
    step_one_sales: stringValue(record.step_one_sales),
    step_two_percent: stringValue(record.step_two_percent),
    step_two_sales: stringValue(record.step_two_sales),
    step_three_percent: stringValue(record.step_three_percent),
    step_three_sales: stringValue(record.step_three_sales),
    step_four_percent: stringValue(record.step_four_percent),
    min_monthly_ticket: stringValue(record.min_monthly_ticket),
  };
}

function requiresPaymentDay(period: string) {
  return period === "weekly" || period === "monthly";
}

function paymentDayOptions(period: string) {
  if (period === "weekly") {
    return [
      { label: "Monday", value: "monday" },
      { label: "Tuesday", value: "tuesday" },
      { label: "Wednesday", value: "wednesday" },
      { label: "Thursday", value: "thursday" },
      { label: "Friday", value: "friday" },
      { label: "Saturday", value: "saturday" },
      { label: "Sunday", value: "sunday" },
    ];
  }

  if (period === "monthly") {
    return Array.from({ length: 30 }, (_, index) => ({
      label: `Day ${index + 1}`,
      value: String(index + 1),
    }));
  }

  return [];
}

function commissionTypeOptions(providerGroup: ProviderGroup, period: string) {
  if (providerGroup === "casino" || providerGroup === "poker" || providerGroup === "casino_live") {
    return [{ label: period === "weekly" ? "Bonus (Weekly)" : "Bonus (Monthly)", value: "1" as const }];
  }

  if (providerGroup === "sports" || providerGroup === "virtual") {
    if (period === "monthly") {
      return [
        { label: "Turnover (Monthly)", value: "2" as const },
        { label: "Bonus (Monthly)", value: "1" as const },
        { label: "Turnover (Weekly) + Bonus (Monthly)", value: "3" as const },
      ];
    }
    return [
      { label: "Turnover (Weekly)", value: "2" as const },
      { label: "Bonus (Weekly)", value: "1" as const },
      { label: "Turnover (Weekly) + Bonus (Weekly)", value: "3" as const },
    ];
  }

  return [
    { label: "Turnover (Weekly)", value: "2" as const },
    { label: "Bonus (Weekly)", value: "1" as const },
    { label: "Turnover (Weekly) + Bonus (Weekly)", value: "3" as const },
  ];
}

function profileToState(profile: CommissionProfileDetail) {
  return {
    form: {
      name: profile.name,
      description: profile.description,
      providerGroup: (profile.providerGroup as ProviderGroup) || "",
      period: profile.period,
      paymentDay: profile.paymentDay,
      commissionType: (profile.commissionType as CommissionType) || "",
      calculationType: (profile.calculationType as CalculationType) || "flat",
      percentage: profile.percentage,
      maxAmount: profile.maxAmount,
      isDefault: profile.isDefault,
      provider_fee_casino: profile.providerFeeCasino,
    },
    turnovers: normalizeRuleRows(profile.turnovers),
    bonus: normalizeBonus(profile.bonus),
    livebetTypes: (profile.livebetTypes as LiveBetType) || "prematch",
    betTypes: normalizeRuleRows(profile.betTypes),
  };
}

function buildPayload(
  form: FormState,
  turnovers: RuleRow[],
  bonus: BonusConfig,
  livebetTypes: LiveBetType,
  betTypes: RuleRow[],
  id?: string | null
) {
  const payload: Record<string, unknown> = {
    ...form,
    paymentDay: requiresPaymentDay(form.period) ? form.paymentDay : undefined,
    id: id || undefined,
  };

  if (!requiresPaymentDay(form.period)) {
    delete payload.paymentDay;
  }

  if (form.calculationType === "livebet") {
    payload.livebetTypes = livebetTypes;
    payload.betTypes = betTypes;
    delete payload.maxAmount;
    delete payload.percentage;
    delete payload.turnovers;
    delete payload.bonus;
    return payload;
  }

  if (form.calculationType === "deposit" || form.calculationType === "payout") {
    const section = {
      percentage: form.percentage,
      maxAmount: form.maxAmount,
    };
    delete payload.maxAmount;
    delete payload.percentage;
    if (form.calculationType === "deposit") {
      payload.deposit = section;
    } else {
      payload.payout = section;
    }
    delete payload.turnovers;
    delete payload.bonus;
    return payload;
  }

  if (form.calculationType === "flat") {
    payload.turnovers = turnovers;
    delete payload.bonus;
    return payload;
  }

  if (form.commissionType === "1") {
    payload.bonus = bonus;
    delete payload.turnovers;
    return payload;
  }

  if (form.commissionType === "2") {
    if (form.providerGroup === "sports" || form.providerGroup === "virtual") {
      payload.turnovers = turnovers;
      delete payload.bonus;
      return payload;
    }

    if (
      form.providerGroup === "casino" ||
      form.providerGroup === "poker" ||
      form.providerGroup === "casino_live"
    ) {
      payload.bonus = bonus;
      delete payload.turnovers;
      return payload;
    }
  }

  if (form.commissionType === "3") {
    payload.turnovers = turnovers;
    payload.bonus = bonus;
  }

  return payload;
}

function RuleRowsEditor({
  title,
  rows,
  onChange,
}: {
  title: string;
  rows: RuleRow[];
  onChange: (rows: RuleRow[]) => void;
}) {
  function updateRow(index: number, key: keyof RuleRow, value: string | boolean) {
    onChange(
      rows.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row
      )
    );
  }

  function addRow() {
    onChange([...rows, blankRule()]);
  }

  function removeRow(index: number) {
    onChange(rows.length > 1 ? rows.filter((_, rowIndex) => rowIndex !== index) : rows);
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
      </div>
      <div className="space-y-3">
        {rows.map((row, index) => (
          <div
            key={`${title}-${index}`}
            className="grid gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800 md:grid-cols-[120px_120px_100px_100px_100px_auto]"
          >
            <Field
              label="Events"
              value={row.event}
              onChange={(value) => updateRow(index, "event", value)}
            />
            <Field
              label="Percentage"
              value={row.percentage}
              onChange={(value) => updateRow(index, "percentage", value)}
            />
            <label className="flex items-end gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={row.oddSet}
                onChange={(event) => updateRow(index, "oddSet", event.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              <span>ST</span>
            </label>
            <Field
              label="Odds >="
              value={row.minOdd}
              onChange={(value) => updateRow(index, "minOdd", value)}
              disabled={!row.oddSet}
            />
            <Field
              label="Odds <="
              value={row.maxOdd}
              onChange={(value) => updateRow(index, "maxOdd", value)}
              disabled={!row.oddSet}
            />
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={addRow}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => removeRow(index)}
                disabled={rows.length <= 1}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function BonusEditor({
  title,
  bonus,
  onChange,
}: {
  title: string;
  bonus: BonusConfig;
  onChange: (bonus: BonusConfig) => void;
}) {
  function updateField(key: keyof BonusConfig, value: string) {
    onChange({ ...bonus, [key]: value });
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Step 1 %" value={bonus.step_one_percent} onChange={(value) => updateField("step_one_percent", value)} />
        <Field label="Step 1 Sales" value={bonus.step_one_sales} onChange={(value) => updateField("step_one_sales", value)} />
        <Field label="Step 2 %" value={bonus.step_two_percent} onChange={(value) => updateField("step_two_percent", value)} />
        <Field label="Step 2 Sales" value={bonus.step_two_sales} onChange={(value) => updateField("step_two_sales", value)} />
        <Field label="Step 3 %" value={bonus.step_three_percent} onChange={(value) => updateField("step_three_percent", value)} />
        <Field label="Step 3 Sales" value={bonus.step_three_sales} onChange={(value) => updateField("step_three_sales", value)} />
        <Field label="Step 4 %" value={bonus.step_four_percent} onChange={(value) => updateField("step_four_percent", value)} />
        <Field label="Min Monthly Tickets" value={bonus.min_monthly_ticket} onChange={(value) => updateField("min_monthly_ticket", value)} />
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  disabled = false,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        type={type}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function CommissionSettingsPage() {
  const [profiles, setProfiles] = useState<CommissionProfileSummary[]>([]);
  const [selectedProfile, setSelectedProfile] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [hasExistingProfile, setHasExistingProfile] = useState(false);
  const [form, setForm] = useState<FormState>(() => blankForm());
  const [turnovers, setTurnovers] = useState<RuleRow[]>(() => [blankRule()]);
  const [bonus, setBonus] = useState<BonusConfig>(() => blankBonus());
  const [livebetTypes, setLivebetTypes] = useState<LiveBetType>("prematch");
  const [betTypes, setBetTypes] = useState<RuleRow[]>(() => [blankRule()]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const paymentDays = useMemo(() => paymentDayOptions(form.period), [form.period]);
  const commissionTypes = useMemo(
    () => commissionTypeOptions(form.providerGroup, form.period),
    [form.period, form.providerGroup]
  );

  const shouldShowPeriod = form.calculationType !== "flat";
  const shouldShowDepositPayoutFields =
    form.calculationType === "deposit" || form.calculationType === "payout";
  const shouldShowPercentageOnly =
    form.calculationType === "ggr" || shouldShowDepositPayoutFields;
  const shouldShowLiveBetConfig = form.calculationType === "livebet";
  const shouldShowFlatTurnover = form.calculationType === "flat";
  const shouldShowTurnovers =
    shouldShowFlatTurnover ||
    ((form.providerGroup === "sports" || form.providerGroup === "virtual") &&
      (form.commissionType === "2" || form.commissionType === "3"));
  const shouldShowBonus =
    form.commissionType === "1" ||
    form.commissionType === "3" ||
    form.providerGroup === "casino" ||
    form.providerGroup === "poker" ||
    form.providerGroup === "casino_live";
  const showProviderFee =
    form.providerGroup === "casino" ||
    form.providerGroup === "poker" ||
    form.providerGroup === "casino_live";

  async function loadProfiles() {
    setLoadingProfiles(true);
    try {
      setProfiles(await fetchCommissionProfiles());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to fetch commission profiles"
      );
    } finally {
      setLoadingProfiles(false);
    }
  }

  useEffect(() => {
    void loadProfiles();
  }, []);

  function resetEditor() {
    setProfileId(null);
    setHasExistingProfile(false);
    setForm(blankForm());
    setTurnovers([blankRule()]);
    setBonus(blankBonus());
    setLivebetTypes("prematch");
    setBetTypes([blankRule()]);
  }

  async function handleProfileSelection(value: string) {
    setSelectedProfile(value);
    setShowForm(true);

    if (value === "" || value === "-1") {
      resetEditor();
      return;
    }

    setLoadingProfile(true);
    try {
      const profile = await fetchCommissionProfileById(value);
      const next = profileToState(profile);
      setProfileId(profile.id);
      setHasExistingProfile(true);
      setForm(next.form);
      setTurnovers(next.turnovers);
      setBonus(next.bonus);
      setLivebetTypes(next.livebetTypes);
      setBetTypes(next.betTypes);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to fetch commission profile"
      );
    } finally {
      setLoadingProfile(false);
    }
  }

  function updateForm<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSave() {
    if (!form.name.trim() || !form.description.trim() || !form.providerGroup) {
      toast.error("Name, description, and provider group are required");
      return;
    }

    if (shouldShowPeriod && !form.period) {
      toast.error("Select a period before saving");
      return;
    }

    if (requiresPaymentDay(form.period) && !form.paymentDay) {
      toast.error("Please select a payment day before saving.");
      return;
    }

    const payload = buildPayload(form, turnovers, bonus, livebetTypes, betTypes, profileId);
    setSaving(true);
    try {
      if (profileId) {
        await updateCommissionProfile(payload);
        toast.success("Profile updated!");
      } else {
        await createCommissionProfile(payload);
        toast.success("Profile saved!");
      }
      setSelectedProfile("");
      resetEditor();
      setShowForm(false);
      await loadProfiles();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save commission profile"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!profileId) return;
    if (!window.confirm("You will not be able to recover this item")) return;

    setDeleting(true);
    try {
      await deleteCommissionProfile(profileId);
      toast.success("Profile has been removed");
      setSelectedProfile("");
      resetEditor();
      setShowForm(false);
      await loadProfiles();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete commission profile"
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Commission Setting" />

      <Section title="Profile">
        <div className="grid gap-4 md:grid-cols-[220px_minmax(0,1fr)] md:items-center">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Profile Name
          </label>
          <select
            value={selectedProfile}
            onChange={(event) => void handleProfileSelection(event.target.value)}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">Select a profile</option>
            <option value="-1">New</option>
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name}
              </option>
            ))}
          </select>
        </div>
      </Section>

      {showForm ? (
        <>
          <Section title="Commission Profile">
            {loadingProfile ? (
              <div className="text-sm text-gray-500 dark:text-gray-400">Loading profile...</div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <Field label="Name" value={form.name} onChange={(value) => updateForm("name", value)} />
                <Field label="Description" value={form.description} onChange={(value) => updateForm("description", value)} />
                <label className="block">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Provider Group</span>
                  <select
                    value={form.providerGroup}
                    onChange={(event) => {
                      updateForm("providerGroup", event.target.value as ProviderGroup);
                      updateForm("period", "");
                      updateForm("paymentDay", "");
                      updateForm("commissionType", "");
                    }}
                    className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="">Select</option>
                    {providerOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Type</span>
                  <select
                    value={form.calculationType}
                    onChange={(event) => updateForm("calculationType", event.target.value as CalculationType)}
                    className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    {calculationOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                {shouldShowPeriod ? (
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Period</span>
                    <select
                      value={form.period}
                      onChange={(event) => {
                        updateForm("period", event.target.value);
                        updateForm("paymentDay", "");
                        updateForm("commissionType", "");
                      }}
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="">Select</option>
                      {basePeriods.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {requiresPaymentDay(form.period) ? (
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Payment Day</span>
                    <select
                      value={form.paymentDay}
                      onChange={(event) => updateForm("paymentDay", event.target.value)}
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="">Select</option>
                      {paymentDays.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {shouldShowPeriod ? (
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Commission Type</span>
                    <select
                      value={form.commissionType}
                      onChange={(event) => updateForm("commissionType", event.target.value as CommissionType)}
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="">Select</option>
                      {commissionTypes.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {shouldShowDepositPayoutFields ? (
                  <Field label="Max Amount" value={form.maxAmount} onChange={(value) => updateForm("maxAmount", value)} />
                ) : null}
                {shouldShowPercentageOnly ? (
                  <Field label="Percentage" value={form.percentage} onChange={(value) => updateForm("percentage", value)} />
                ) : null}
                <label className="flex items-end gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(event) => updateForm("isDefault", event.target.checked)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                  <span>Set as default</span>
                </label>
              </div>
            )}
          </Section>

          {shouldShowFlatTurnover ? (
            <RuleRowsEditor title="Turnover" rows={turnovers} onChange={setTurnovers} />
          ) : null}

          {shouldShowLiveBetConfig ? (
            <>
              <Section title="Live Bet Type">
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="block">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Type</span>
                    <select
                      value={livebetTypes}
                      onChange={(event) => setLivebetTypes(event.target.value as LiveBetType)}
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="prematch">Prematch</option>
                      <option value="live">Live</option>
                    </select>
                  </label>
                </div>
              </Section>
              <RuleRowsEditor
                title={livebetTypes === "prematch" ? "Prematch" : "Live"}
                rows={betTypes}
                onChange={setBetTypes}
              />
            </>
          ) : null}

          {!shouldShowFlatTurnover && shouldShowTurnovers ? (
            <RuleRowsEditor title="Turnover" rows={turnovers} onChange={setTurnovers} />
          ) : null}

          {shouldShowBonus ? (
            <BonusEditor
              title={
                form.providerGroup === "sports"
                  ? "Bonus"
                  : form.providerGroup === "casino"
                    ? "Casino Bonus"
                    : form.providerGroup === "poker"
                      ? "Poker Commission"
                      : form.providerGroup === "casino_live"
                        ? "Casino Live Bonus"
                        : "Bonus"
              }
              bonus={bonus}
              onChange={setBonus}
            />
          ) : null}

          {showProviderFee ? (
            <Section
              title={`Provider Fee ${form.providerGroup.replace("_", " ").toUpperCase()}`}
            >
              <div className="max-w-xs">
                <Field
                  label="Provider %"
                  value={form.provider_fee_casino}
                  onChange={(value) => updateForm("provider_fee_casino", value)}
                />
              </div>
            </Section>
          ) : null}

          <div className="flex justify-end gap-3">
            {hasExistingProfile ? (
              <Button variant="outline" onClick={() => void handleDelete()} disabled={deleting || saving}>
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            ) : null}
            <Button onClick={() => void handleSave()} disabled={saving || loadingProfile}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </>
      ) : null}

      {!showForm && !loadingProfiles ? (
        <div className="rounded-2xl border border-dashed border-gray-300 px-5 py-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
          Select an existing profile or choose `New` to manage commission settings.
        </div>
      ) : null}
    </div>
  );
}

export default withAuth(CommissionSettingsPage);
