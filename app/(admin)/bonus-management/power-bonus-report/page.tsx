"use client";

import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  assignAgentToPowerBonus,
  calculatePowerBonusForAgent,
  createPowerBonusConfiguration,
  fetchAgentPowerBonusAssignments,
  fetchPowerBonusConfigurations,
  fetchPowerBonusDashboard,
  fetchRetailAgents,
  payPowerBonus,
  updatePowerBonusConfiguration,
  type PowerBonusConfigValue,
} from "../api";

type PowerBonusTab = "configurations" | "assignments" | "dashboard";
type ResultType = "" | "calculation" | "dashboard";

type Tier = {
  minSelections: number | null;
  maxSelections: number | null;
  rateLowMargin: number | null;
  rateHighMargin: number | null;
};

type PowerBonusConfiguration = {
  id: number;
  provider: string;
  targetStake: number;
  activePeriodStart: string;
  activePeriodEnd: string;
  isActive: boolean;
  tiers: Tier[];
};

type AgentOption = {
  id: number;
  label: string;
};

type AssignmentRecord = {
  id: string;
  powerBonusId: string;
  agentId: string;
  provider: string;
  createdAt: string;
};

type DashboardRow = {
  selectionId: string;
  agentId: string;
  username: string;
  targetStake: number;
  totalTickets: number;
  totalStake: number;
  totalWeightedStake: number;
  avgSelections: number;
  totalWinnings: number;
  ggr: number;
  ggrMargin: number;
  bonusRate: number;
  grossBonus: number;
  estimatedBonus: number;
  commissionDeducted: number;
  netBonus: number;
  isEligible: boolean;
  reason: string;
  raw: Record<string, any>;
};

type LoadingState = {
  configurations: boolean;
  assignments: boolean;
  dashboard: boolean;
  pay: boolean;
  agents: boolean;
};

type MonthRangeForm = {
  provider: string;
  from: string;
  to: string;
};

const providerOptions = [
  { label: "Sports", value: "sports" },
  { label: "Virtual", value: "virtual" },
] as const;

function blankTier(): Tier {
  return {
    minSelections: null,
    maxSelections: null,
    rateLowMargin: null,
    rateHighMargin: null,
  };
}

function blankConfigurationForm() {
  return {
    provider: "",
    targetStake: null as number | null,
    activePeriodStart: "",
    activePeriodEnd: "",
    isActive: true,
    tiers: [blankTier()],
  };
}

function blankAssignmentForm() {
  return {
    agentId: "",
    powerBonusId: "",
    provider: "",
  };
}

function blankMonthRangeForm(): MonthRangeForm {
  return {
    provider: "",
    from: "",
    to: "",
  };
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, any>)
    : {};
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toBoolean(value: unknown) {
  return value === true || value === 1 || value === "1";
}

function normalizeProvider(value: string) {
  return value ? value.trim().toLowerCase() : "";
}

function normalizeData(response: unknown) {
  const body = asRecord(response);
  if (body.data !== undefined) {
    const data = asRecord(body.data);
    if (body.data && data.data !== undefined) {
      return data.data;
    }
    return body.data;
  }
  return response;
}

function extractRows(value: unknown) {
  if (Array.isArray(value)) return value;
  const body = asRecord(value);
  if (Array.isArray(body.results)) return body.results;
  if (Array.isArray(body.agents)) return body.agents;
  if (Array.isArray(body.rows)) return body.rows;
  if (Array.isArray(body.data)) return body.data;
  return [];
}

function extractAgentRows(value: unknown) {
  const payload = asRecord(value);
  const body = payload.data !== undefined ? payload.data : value;
  const record = asRecord(body);

  if (Array.isArray(body)) {
    return { rows: body, lastPage: 1 };
  }

  if (Array.isArray(record.data)) {
    const meta = asRecord(record.meta);
    return {
      rows: record.data,
      lastPage: toNumber(meta.lastPage ?? meta.last_page, 1),
    };
  }

  return { rows: [], lastPage: 1 };
}

function formatAgentLabel(agentValue: unknown) {
  const agent = asRecord(agentValue);
  const username = String(agent.username ?? "").trim();
  const name = String(agent.name ?? "").trim();
  const id = String(agent.id ?? "").trim();

  if (username && name) return `${username} - ${name} (#${id})`;
  if (username) return `${username} (#${id})`;
  if (name) return `${name} (#${id})`;
  return `Agent #${id}`;
}

function formatMoney(value: number, currency = true) {
  if (!currency) return value.toLocaleString();
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
}

function toInputDate(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monthToFirstDay(value: string) {
  const [year, month] = value.split("-");
  if (!year || !month) return "";
  return `${year}-${month}-01`;
}

function monthToLastDay(value: string) {
  const [yearValue, monthValue] = value.split("-");
  const year = Number(yearValue);
  const month = Number(monthValue);
  if (!year || !month) return "";
  const lastDay = new Date(year, month, 0).getDate();
  return `${yearValue}-${monthValue}-${String(lastDay).padStart(2, "0")}`;
}

function buildMonthRangePayload(form: MonthRangeForm) {
  return {
    provider: normalizeProvider(form.provider),
    from: monthToFirstDay(form.from),
    to: monthToLastDay(form.to),
  };
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  const body = asRecord(error);
  return String(body.message ?? body.error ?? fallback);
}

function mapConfiguration(value: unknown): PowerBonusConfiguration {
  const row = asRecord(value);
  const tiers = Array.isArray(row.tiers) ? row.tiers : [];

  return {
    id: toNumber(row.id),
    provider: normalizeProvider(String(row.provider ?? "")),
    targetStake: toNumber(row.targetStake),
    activePeriodStart: String(row.activePeriodStart ?? ""),
    activePeriodEnd: String(row.activePeriodEnd ?? ""),
    isActive: toBoolean(row.isActive),
    tiers: tiers.length
      ? tiers.map((tierValue) => {
          const tier = asRecord(tierValue);
          return {
            minSelections: toNumber(tier.minSelections),
            maxSelections: toNumber(tier.maxSelections),
            rateLowMargin: toNumber(tier.rateLowMargin),
            rateHighMargin: toNumber(tier.rateHighMargin),
          };
        })
      : [blankTier()],
  };
}

function mapAssignment(value: unknown, index: number): AssignmentRecord {
  const row = asRecord(value);
  return {
    id: String(row.id ?? `assignment-${index}`),
    powerBonusId: String(row.powerBonusId ?? row.power_bonus_id ?? ""),
    agentId: String(row.agentId ?? row.agent_id ?? ""),
    provider: String(row.provider ?? ""),
    createdAt: String(row.createdAt ?? row.created_at ?? ""),
  };
}

function rowSelectionId(row: DashboardRow) {
  return row.selectionId;
}

function mapDashboardRow(value: unknown, index: number): DashboardRow {
  const row = asRecord(value);
  return {
    selectionId: String(row.agentId ?? row.agent_id ?? row.username ?? index),
    agentId: String(row.agentId ?? row.agent_id ?? ""),
    username: String(row.username ?? row.agentUsername ?? row.agent_name ?? row.agentId ?? "-"),
    targetStake: toNumber(row.targetStake),
    totalTickets: toNumber(row.totalTickets),
    totalStake: toNumber(row.totalStake),
    totalWeightedStake: toNumber(row.totalWeightedStake),
    avgSelections: toNumber(row.avgSelections),
    totalWinnings: toNumber(row.totalWinnings),
    ggr: toNumber(row.ggr),
    ggrMargin: toNumber(row.ggrMargin),
    bonusRate: toNumber(row.rate ?? row.bonusRate),
    grossBonus: toNumber(row.grossBonus),
    estimatedBonus: toNumber(row.estimatedBonus),
    commissionDeducted: toNumber(row.commissionDeducted),
    netBonus: row.netBonus === null || row.netBonus === undefined ? 0 : toNumber(row.netBonus),
    isEligible: toBoolean(row.isEligible),
    reason: String(row.reason ?? ""),
    raw: row,
  };
}

function configurationPayload(config: ReturnType<typeof blankConfigurationForm>): PowerBonusConfigValue {
  return {
    provider: normalizeProvider(config.provider),
    targetStake: toNumber(config.targetStake),
    activePeriodStart: config.activePeriodStart,
    activePeriodEnd: config.activePeriodEnd,
    isActive: config.isActive,
    tiers: config.tiers.map((tier) => ({
      minSelections: toNumber(tier.minSelections),
      maxSelections: toNumber(tier.maxSelections),
      rateLowMargin: toNumber(tier.rateLowMargin),
      rateHighMargin: toNumber(tier.rateHighMargin),
    })),
  };
}

function PowerBonusReportPage() {
  const [activeTab, setActiveTab] = useState<PowerBonusTab>("configurations");
  const [editingConfigId, setEditingConfigId] = useState<number | null>(null);
  const [configurations, setConfigurations] = useState<PowerBonusConfiguration[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRecord[]>([]);
  const [dashboardRows, setDashboardRows] = useState<DashboardRow[]>([]);
  const [agentOptions, setAgentOptions] = useState<AgentOption[]>([]);
  const [loading, setLoading] = useState<LoadingState>({
    configurations: false,
    assignments: false,
    dashboard: false,
    pay: false,
    agents: false,
  });
  const [resultType, setResultType] = useState<ResultType>("");
  const [activeResultPayload, setActiveResultPayload] = useState<{
    provider: string;
    from: string;
    to: string;
  } | null>(null);
  const [configForm, setConfigForm] = useState(blankConfigurationForm);
  const [assignmentForm, setAssignmentForm] = useState(blankAssignmentForm);
  const [assignmentQueryAgentId, setAssignmentQueryAgentId] = useState("");
  const [calculationForm, setCalculationForm] = useState<MonthRangeForm>(blankMonthRangeForm);
  const [dashboardForm, setDashboardForm] = useState<MonthRangeForm>(blankMonthRangeForm);
  const [payingRowId, setPayingRowId] = useState("");
  const [selectedPayRows, setSelectedPayRows] = useState<string[]>([]);

  const payableRows = useMemo(
    () => dashboardRows.filter((row) => resultType === "calculation" && row.isEligible && row.netBonus > 0),
    [dashboardRows, resultType]
  );

  const selectedPayableRows = useMemo(
    () => payableRows.filter((row) => selectedPayRows.includes(rowSelectionId(row))),
    [payableRows, selectedPayRows]
  );

  const isAllPayableSelected =
    payableRows.length > 0 && selectedPayableRows.length === payableRows.length;

  const dashboardTableColspan = resultType === "calculation" ? 17 : 14;

  async function loadConfigurations() {
    setLoading((current) => ({ ...current, configurations: true }));
    try {
      const response = await fetchPowerBonusConfigurations();
      const data = normalizeData(response);
      const rows = Array.isArray(data)
        ? data
        : data && typeof data === "object"
          ? Object.values(data as Record<string, unknown>)
          : [];
      setConfigurations(rows.map(mapConfiguration));
    } catch (error) {
      setConfigurations([]);
      toast.error(getErrorMessage(error, "Unable to load configurations"));
    } finally {
      setLoading((current) => ({ ...current, configurations: false }));
    }
  }

  async function loadAgentOptions() {
    setLoading((current) => ({ ...current, agents: true }));
    try {
      const payload = {
        search: "",
        agent_type: "",
        state_id: "",
      };

      const firstPage = extractAgentRows(await fetchRetailAgents(1, payload));
      let rows = [...firstPage.rows];

      for (let page = 2; page <= firstPage.lastPage; page += 1) {
        const pageRows = extractAgentRows(await fetchRetailAgents(page, payload));
        rows = rows.concat(pageRows.rows);
      }

      const unique = new Map<number, AgentOption>();
      rows.forEach((agentValue) => {
        const agent = asRecord(agentValue);
        const id = toNumber(agent.id, Number.NaN);
        if (Number.isFinite(id)) {
          unique.set(id, {
            id,
            label: formatAgentLabel(agent),
          });
        }
      });

      setAgentOptions(Array.from(unique.values()));
    } catch (error) {
      setAgentOptions([]);
      toast.error(getErrorMessage(error, "Unable to fetch agents list"));
    } finally {
      setLoading((current) => ({ ...current, agents: false }));
    }
  }

  useEffect(() => {
    void loadConfigurations();
    void loadAgentOptions();
  }, []);

  function addTier() {
    setConfigForm((current) => ({
      ...current,
      tiers: [...current.tiers, blankTier()],
    }));
  }

  function removeTier(index: number) {
    setConfigForm((current) => ({
      ...current,
      tiers: current.tiers.length === 1 ? current.tiers : current.tiers.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function updateTier(index: number, key: keyof Tier, value: number | null) {
    setConfigForm((current) => ({
      ...current,
      tiers: current.tiers.map((tier, itemIndex) =>
        itemIndex === index ? { ...tier, [key]: value } : tier
      ),
    }));
  }

  function resetConfigForm() {
    setEditingConfigId(null);
    setConfigForm(blankConfigurationForm());
  }

  function editConfiguration(config: PowerBonusConfiguration) {
    setEditingConfigId(config.id);
    setConfigForm({
      provider: config.provider,
      targetStake: config.targetStake,
      activePeriodStart: toInputDate(config.activePeriodStart),
      activePeriodEnd: toInputDate(config.activePeriodEnd),
      isActive: config.isActive,
      tiers: config.tiers.length ? config.tiers.map((tier) => ({ ...tier })) : [blankTier()],
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitConfiguration() {
    if (
      !configForm.provider ||
      !configForm.targetStake ||
      !configForm.activePeriodStart ||
      !configForm.activePeriodEnd ||
      !configForm.tiers.length
    ) {
      toast.error("Please complete all required configuration fields");
      return;
    }

    try {
      const payload = configurationPayload(configForm);
      if (editingConfigId) {
        await updatePowerBonusConfiguration(editingConfigId, payload);
        toast.success("Configuration updated successfully");
      } else {
        await createPowerBonusConfiguration(payload);
        toast.success("Configuration created successfully");
      }
      resetConfigForm();
      await loadConfigurations();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save configuration"));
    }
  }

  async function submitAssignment() {
    if (!assignmentForm.agentId || !assignmentForm.powerBonusId || !assignmentForm.provider) {
      toast.error("Please complete all assignment fields");
      return;
    }

    try {
      await assignAgentToPowerBonus({
        agentId: toNumber(assignmentForm.agentId),
        powerBonusId: toNumber(assignmentForm.powerBonusId),
        provider: normalizeProvider(assignmentForm.provider),
      });
      toast.success("Agent assigned successfully");
      setAssignmentForm(blankAssignmentForm());
    } catch (error) {
      const message = getErrorMessage(error, "Unable to assign agent");
      const normalized = message.toLowerCase();
      const userMessage = normalized.includes("foreign key constraint")
        ? "No agent or power bonus found for this client."
        : normalized.includes("invalid value for argument `provider`")
          ? "Invalid provider selected. Please choose a valid provider."
          : "Unable to assign agent. Please confirm agent ID and power bonus ID.";
      toast.error(userMessage);
    }
  }

  async function loadAssignments() {
    if (!assignmentQueryAgentId) {
      toast.error("Please select an agent");
      return;
    }

    setLoading((current) => ({ ...current, assignments: true }));
    setAssignments([]);
    try {
      const response = await fetchAgentPowerBonusAssignments(toNumber(assignmentQueryAgentId));
      const data = normalizeData(response);
      setAssignments(extractRows(data).map(mapAssignment));
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to load assignments"));
      setAssignments([]);
    } finally {
      setLoading((current) => ({ ...current, assignments: false }));
    }
  }

  async function runResultLoad(
    form: MonthRangeForm,
    mode: ResultType
  ) {
    if (!form.provider || !form.from || !form.to) {
      toast.error(
        mode === "calculation"
          ? "Please complete all calculation fields"
          : "Please complete dashboard filters"
      );
      return;
    }

    setLoading((current) => ({ ...current, dashboard: true }));
    try {
      const payload = buildMonthRangePayload(form);
      const response =
        mode === "calculation"
          ? await calculatePowerBonusForAgent(payload)
          : await fetchPowerBonusDashboard(payload);
      const rawBody = asRecord(response);
      const data = rawBody.data !== undefined ? rawBody.data : normalizeData(response);
      setDashboardRows(extractRows(data).map(mapDashboardRow));
      setResultType(mode);
      setActiveResultPayload(payload);
      setSelectedPayRows([]);
      toast.success(rawBody.message ?? (mode === "calculation" ? "Calculation completed" : "Dashboard loaded"));
    } catch (error) {
      setDashboardRows([]);
      setResultType("");
      setActiveResultPayload(null);
      setSelectedPayRows([]);
      toast.error(getErrorMessage(error, "Unable to load power bonus result"));
    } finally {
      setLoading((current) => ({ ...current, dashboard: false }));
    }
  }

  function toggleRowSelection(row: DashboardRow, checked: boolean) {
    const selectionValue = rowSelectionId(row);
    if (!selectionValue || !(resultType === "calculation" && row.isEligible && row.netBonus > 0)) {
      return;
    }
    setSelectedPayRows((current) =>
      checked ? [...new Set([...current, selectionValue])] : current.filter((value) => value !== selectionValue)
    );
  }

  function toggleAllPayableRows(checked: boolean) {
    setSelectedPayRows(checked ? payableRows.map(rowSelectionId) : []);
  }

  async function payRows(rows: DashboardRow[], description: string) {
    if (!rows.length) {
      toast.error("No eligible calculated rows with a net bonus were selected");
      return;
    }

    if (!activeResultPayload) {
      toast.error("Please run calculation before paying");
      return;
    }

    const total = rows.reduce((sum, row) => sum + row.netBonus, 0);
    const confirmed = window.confirm(`${description}. Total net bonus: ${formatMoney(total)}`);
    if (!confirmed) return;

    setLoading((current) => ({ ...current, pay: true }));
    setPayingRowId(rows.length === 1 ? rowSelectionId(rows[0]) : "");
    try {
      await payPowerBonus({
        ...activeResultPayload,
        agents: rows.map((row) => row.raw),
      });
      toast.success("Power bonus payment submitted");
      setSelectedPayRows((current) =>
        current.filter((value) => !rows.some((row) => rowSelectionId(row) === value))
      );
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to submit power bonus payment"));
    } finally {
      setLoading((current) => ({ ...current, pay: false }));
      setPayingRowId("");
    }
  }

  const resultTypeLabel =
    resultType === "calculation"
      ? "Calculated Result"
      : resultType === "dashboard"
        ? "Dashboard Estimate"
        : "No Result Loaded";

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Power Bonus" />

      <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-800">
        {[
          ["configurations", "Configurations"],
          ["assignments", "Assignments"],
          ["dashboard", "Calculation & Dashboard"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key as PowerBonusTab)}
            className={`border-b-2 px-4 py-3 text-sm font-medium ${
              activeTab === key
                ? "border-brand-500 text-brand-600 dark:text-brand-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "configurations" ? (
        <div className="space-y-6">
          <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                {editingConfigId ? "Update Configuration" : "Create Configuration"}
              </h2>
            </div>

            <form
              className="space-y-5 p-5"
              onSubmit={(event) => {
                event.preventDefault();
                void submitConfiguration();
              }}
            >
              <div className="grid gap-4 md:grid-cols-4">
                <Field label="Provider">
                  <select
                    value={configForm.provider}
                    onChange={(event) =>
                      setConfigForm((current) => ({ ...current, provider: event.target.value }))
                    }
                    className={inputClassName}
                  >
                    <option value="">Select provider</option>
                    {providerOptions.map((provider) => (
                      <option key={provider.value} value={provider.value}>
                        {provider.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Target Stake">
                  <NumberInput
                    value={configForm.targetStake}
                    onChange={(value) =>
                      setConfigForm((current) => ({ ...current, targetStake: value }))
                    }
                  />
                </Field>

                <Field label="Start Date">
                  <input
                    type="date"
                    value={configForm.activePeriodStart}
                    onChange={(event) =>
                      setConfigForm((current) => ({
                        ...current,
                        activePeriodStart: event.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </Field>

                <Field label="End Date">
                  <input
                    type="date"
                    value={configForm.activePeriodEnd}
                    onChange={(event) =>
                      setConfigForm((current) => ({
                        ...current,
                        activePeriodEnd: event.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </Field>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={configForm.isActive}
                  onChange={(event) =>
                    setConfigForm((current) => ({ ...current, isActive: event.target.checked }))
                  }
                />
                Active
              </label>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      {[
                        "Min Selections",
                        "Max Selections",
                        "Rate Low Margin",
                        "Rate High Margin",
                        "Action",
                      ].map((header) => (
                        <th
                          key={header}
                          className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                    {configForm.tiers.map((tier, index) => (
                      <tr key={`${index}-${tier.minSelections ?? ""}-${tier.maxSelections ?? ""}`}>
                        <td className="px-4 py-3">
                          <NumberInput
                            value={tier.minSelections}
                            onChange={(value) => updateTier(index, "minSelections", value)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <NumberInput
                            value={tier.maxSelections}
                            onChange={(value) => updateTier(index, "maxSelections", value)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <NumberInput
                            value={tier.rateLowMargin}
                            onChange={(value) => updateTier(index, "rateLowMargin", value)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <NumberInput
                            value={tier.rateHighMargin}
                            onChange={(value) => updateTier(index, "rateHighMargin", value)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={configForm.tiers.length === 1}
                            onClick={() => removeTier(index)}
                          >
                            Remove
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap justify-between gap-2">
                <Button type="button" variant="outline" onClick={addTier}>
                  Add Tier
                </Button>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit">
                    {editingConfigId ? "Update Configuration" : "Create Configuration"}
                  </Button>
                  <Button type="button" variant="outline" onClick={resetConfigForm}>
                    Reset
                  </Button>
                </div>
              </div>
            </form>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Power Bonus Configurations
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    {["ID", "Provider", "Target Stake", "Period", "Status", "Tiers", "Action"].map(
                      (header) => (
                        <th
                          key={header}
                          className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                        >
                          {header}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                  {loading.configurations ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        Loading configurations...
                      </td>
                    </tr>
                  ) : configurations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        No configurations found
                      </td>
                    </tr>
                  ) : (
                    configurations.map((config) => (
                      <tr key={config.id}>
                        <td className="whitespace-nowrap px-4 py-3">{config.id}</td>
                        <td className="whitespace-nowrap px-4 py-3">{config.provider}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {formatMoney(config.targetStake)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {formatDate(config.activePeriodStart)} - {formatDate(config.activePeriodEnd)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {config.isActive ? "Active" : "Inactive"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">{config.tiers.length}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => editConfiguration(config)}
                          >
                            Edit
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "assignments" ? (
        <div className="space-y-6">
          <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Assign Agent to Power Bonus
              </h2>
            </div>

            <form
              className="grid gap-4 p-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
              onSubmit={(event) => {
                event.preventDefault();
                void submitAssignment();
              }}
            >
              <Field label="Agent">
                <select
                  value={assignmentForm.agentId}
                  onChange={(event) =>
                    setAssignmentForm((current) => ({
                      ...current,
                      agentId: event.target.value,
                    }))
                  }
                  className={inputClassName}
                  disabled={loading.agents}
                >
                  <option value="">{loading.agents ? "Loading agents..." : "Select agent"}</option>
                  {agentOptions.map((agent) => (
                    <option key={agent.id} value={String(agent.id)}>
                      {agent.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Power Bonus ID">
                <input
                  value={assignmentForm.powerBonusId}
                  onChange={(event) =>
                    setAssignmentForm((current) => ({
                      ...current,
                      powerBonusId: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Provider">
                <select
                  value={assignmentForm.provider}
                  onChange={(event) =>
                    setAssignmentForm((current) => ({
                      ...current,
                      provider: event.target.value,
                    }))
                  }
                  className={inputClassName}
                >
                  <option value="">Select provider</option>
                  {providerOptions.map((provider) => (
                    <option key={provider.value} value={provider.value}>
                      {provider.label}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="self-end">
                <Button type="submit">Assign Agent</Button>
              </div>
            </form>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Fetch Agent Assignments
              </h2>
            </div>

            <form
              className="grid gap-4 p-5 md:grid-cols-[minmax(0,2fr)_auto]"
              onSubmit={(event) => {
                event.preventDefault();
                void loadAssignments();
              }}
            >
              <Field label="Agent">
                <select
                  value={assignmentQueryAgentId}
                  onChange={(event) => setAssignmentQueryAgentId(event.target.value)}
                  className={inputClassName}
                  disabled={loading.agents}
                >
                  <option value="">{loading.agents ? "Loading agents..." : "Select agent"}</option>
                  {agentOptions.map((agent) => (
                    <option key={`query-${agent.id}`} value={String(agent.id)}>
                      {agent.label}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="self-end">
                <Button type="submit" disabled={loading.assignments}>
                  {loading.assignments ? "Loading..." : "Load Assignments"}
                </Button>
              </div>
            </form>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    {["ID", "Power Bonus ID", "Agent ID", "Provider", "Created At"].map((header) => (
                      <th
                        key={header}
                        className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                  {loading.assignments ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        Loading assignments...
                      </td>
                    </tr>
                  ) : assignments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        No assignments found
                      </td>
                    </tr>
                  ) : (
                    assignments.map((assignment) => (
                      <tr key={assignment.id}>
                        <td className="whitespace-nowrap px-4 py-3">{assignment.id}</td>
                        <td className="whitespace-nowrap px-4 py-3">{assignment.powerBonusId || "-"}</td>
                        <td className="whitespace-nowrap px-4 py-3">{assignment.agentId || "-"}</td>
                        <td className="whitespace-nowrap px-4 py-3">{assignment.provider || "-"}</td>
                        <td className="whitespace-nowrap px-4 py-3">{assignment.createdAt || "-"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === "dashboard" ? (
        <div className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-2">
            <MonthRangeSection
              title="Calculate For Agent"
              form={calculationForm}
              setForm={setCalculationForm}
              buttonLabel="Run Calculation"
              onSubmit={() => void runResultLoad(calculationForm, "calculation")}
              disabled={loading.dashboard}
            />

            <MonthRangeSection
              title="Dashboard Breakdown"
              form={dashboardForm}
              setForm={setDashboardForm}
              buttonLabel="Load Dashboard"
              onSubmit={() => void runResultLoad(dashboardForm, "dashboard")}
              disabled={loading.dashboard}
            />
          </div>

          <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="flex flex-col gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                  Dashboard Breakdown
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Showing: <span className="font-semibold">{resultTypeLabel}</span>
                </p>
              </div>

              {resultType === "calculation" ? (
                <Button
                  type="button"
                  disabled={!selectedPayableRows.length || loading.pay}
                  onClick={() =>
                    void payRows(
                      selectedPayableRows,
                      `This will pay bonus for ${selectedPayableRows.length} selected agent(s)`
                    )
                  }
                >
                  Pay Selected Agents
                </Button>
              ) : null}
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    {resultType === "calculation" ? (
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={isAllPayableSelected}
                          disabled={!payableRows.length || loading.pay}
                          onChange={(event) => toggleAllPayableRows(event.target.checked)}
                        />
                      </th>
                    ) : null}
                    {[
                      "Agent",
                      "Target Stake",
                      "Total Tickets",
                      "Total Stake",
                      "Weighted Stake",
                      "Avg Selections",
                      "Total Winnings",
                      "GGR",
                      "Margin",
                      "Bonus Rate",
                      "Gross/Estimated Bonus",
                      "Commission Deducted",
                      "Net Bonus",
                      "Eligible",
                      ...(resultType === "calculation" ? ["Reason", "Action"] : []),
                    ].map((header) => (
                      <th
                        key={header}
                        className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                  {loading.dashboard ? (
                    <tr>
                      <td
                        colSpan={dashboardTableColspan}
                        className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        Loading dashboard...
                      </td>
                    </tr>
                  ) : dashboardRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={dashboardTableColspan}
                        className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        No dashboard rows found
                      </td>
                    </tr>
                  ) : (
                    dashboardRows.map((row) => {
                      const canPay = resultType === "calculation" && row.isEligible && row.netBonus > 0;
                      return (
                        <tr key={row.selectionId}>
                          {resultType === "calculation" ? (
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={selectedPayRows.includes(rowSelectionId(row))}
                                disabled={!canPay || loading.pay}
                                onChange={(event) => toggleRowSelection(row, event.target.checked)}
                              />
                            </td>
                          ) : null}
                          <td className="whitespace-nowrap px-4 py-3">{row.username || row.agentId || "-"}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatMoney(row.targetStake)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatMoney(row.totalTickets, false)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatMoney(row.totalStake)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatMoney(row.totalWeightedStake)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatMoney(row.avgSelections, false)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatMoney(row.totalWinnings)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatMoney(row.ggr)}</td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {formatMoney(row.ggrMargin, false)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {formatMoney(row.bonusRate, false)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {formatMoney(row.grossBonus || row.estimatedBonus)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {formatMoney(row.commissionDeducted)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {resultType === "calculation"
                              ? formatMoney(row.netBonus)
                              : formatMoney(row.netBonus || row.estimatedBonus)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {row.isEligible ? "Yes" : "No"}
                          </td>
                          {resultType === "calculation" ? (
                            <>
                              <td className="whitespace-nowrap px-4 py-3">
                                {row.reason || (row.isEligible ? "Eligible" : "-")}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3">
                                {canPay ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={loading.pay}
                                    onClick={() =>
                                      void payRows(
                                        [row],
                                        `This will pay bonus for ${row.username || row.agentId || "selected agent"}`
                                      )
                                    }
                                  >
                                    {loading.pay && payingRowId === rowSelectionId(row) ? "Paying..." : "Pay"}
                                  </Button>
                                ) : (
                                  <Button type="button" size="sm" variant="outline" disabled>
                                    Not Payable
                                  </Button>
                                )}
                              </td>
                            </>
                          ) : null}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

function NumberInput({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <input
      type="number"
      value={value ?? ""}
      onChange={(event) => {
        const nextValue = event.target.value;
        onChange(nextValue === "" ? null : Number(nextValue));
      }}
      className={inputClassName}
    />
  );
}

function MonthRangeSection({
  title,
  form,
  setForm,
  buttonLabel,
  onSubmit,
  disabled,
}: {
  title: string;
  form: MonthRangeForm;
  setForm: Dispatch<SetStateAction<MonthRangeForm>>;
  buttonLabel: string;
  onSubmit: () => void;
  disabled: boolean;
}) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
      </div>

      <form
        className="space-y-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Provider">
            <select
              value={form.provider}
              onChange={(event) =>
                setForm((current) => ({ ...current, provider: event.target.value }))
              }
              className={inputClassName}
            >
              <option value="">Select provider</option>
              {providerOptions.map((provider) => (
                <option key={provider.value} value={provider.value}>
                  {provider.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="From Month">
            <input
              type="month"
              value={form.from}
              onChange={(event) =>
                setForm((current) => ({ ...current, from: event.target.value }))
              }
              className={inputClassName}
            />
          </Field>

          <Field label="To Month">
            <input
              type="month"
              value={form.to}
              onChange={(event) =>
                setForm((current) => ({ ...current, to: event.target.value }))
              }
              className={inputClassName}
            />
          </Field>
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400">
          Calculation runs from the first day of From Month to the last day of To Month.
        </p>

        <Button type="submit" disabled={disabled}>
          {disabled ? "Loading..." : buttonLabel}
        </Button>
      </form>
    </section>
  );
}

const inputClassName =
  "h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default withAuth(PowerBonusReportPage);
