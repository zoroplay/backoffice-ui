"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";

import {
  ConfigurationBadge,
  ConfigurationMetrics,
  ConfigurationSection,
  ConfigurationShell,
} from "../components/ConfigurationShell";
import {
  fetchTrustActivityLogs,
  fetchTrustThresholdAgents,
  fetchTrustThresholdSettings,
  saveTrustManualSettlement,
  saveTrustThreshold,
  searchTrustSettlementUsers,
  type TrustActivityLog,
  type TrustAgentOption,
  type TrustSettlementResult,
  type TrustSettlementUser,
  type TrustThresholdSetting,
} from "../api";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal/Modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type TrustTab = "settings" | "logs";

type ThresholdFormState = {
  userId: string;
  username: string;
  liabilityThreshold: string;
};

type SettlementFormState = {
  userId: string;
  username: string;
  amount: string;
};

const emptyThresholdForm = (): ThresholdFormState => ({
  userId: "",
  username: "",
  liabilityThreshold: "",
});

const emptySettlementForm = (): SettlementFormState => ({
  userId: "",
  username: "",
  amount: "",
});

function formatAmount(value: number | string) {
  const normalized =
    typeof value === "string"
      ? Number(value.replace(/[^0-9.-]+/g, ""))
      : Number(value);

  if (!Number.isFinite(normalized)) return "0";
  return normalized.toLocaleString();
}

function formatDate(value: string) {
  if (!value) return "-";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function formatActivity(value: string) {
  if (!value) return "-";
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function isActiveStatus(status: string) {
  const normalized = String(status).toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "active";
}

function TrustInput({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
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
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-gray-800"
      />
    </label>
  );
}

function TrustThresholdPage() {
  const [activeTab, setActiveTab] = useState<TrustTab>("settings");
  const [settings, setSettings] = useState<TrustThresholdSetting[]>([]);
  const [logs, setLogs] = useState<TrustActivityLog[]>([]);
  const [agents, setAgents] = useState<TrustAgentOption[]>([]);
  const [settlementResults, setSettlementResults] =
    useState<TrustSettlementResult | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [refreshingSettings, setRefreshingSettings] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [thresholdModalOpen, setThresholdModalOpen] = useState(false);
  const [settlementModalOpen, setSettlementModalOpen] = useState(false);
  const [thresholdForm, setThresholdForm] = useState<ThresholdFormState>(
    emptyThresholdForm()
  );
  const [settlementForm, setSettlementForm] = useState<SettlementFormState>(
    emptySettlementForm()
  );
  const [savingThreshold, setSavingThreshold] = useState(false);
  const [savingSettlement, setSavingSettlement] = useState(false);
  const [logsPage, setLogsPage] = useState(1);
  const [logsPerPage, setLogsPerPage] = useState(20);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsLastPage, setLogsLastPage] = useState(1);
  const [settlementSearch, setSettlementSearch] = useState("");
  const [settlementSearchResults, setSettlementSearchResults] = useState<
    TrustSettlementUser[]
  >([]);
  const [searchingSettlementUsers, setSearchingSettlementUsers] = useState(false);

  const totalAmountOwed = useMemo(
    () =>
      settings.reduce((sum, setting) => {
        return sum + (Number.isFinite(setting.amountOwed) ? setting.amountOwed : 0);
      }, 0),
    [settings]
  );

  const activeSettingsCount = useMemo(
    () => settings.filter((setting) => isActiveStatus(setting.status)).length,
    [settings]
  );

  const selectedThresholdAgent = useMemo(
    () => agents.find((agent) => agent.id === thresholdForm.userId) ?? null,
    [agents, thresholdForm.userId]
  );

  const loadSettings = useCallback(async (initial = false) => {
    (initial ? setLoadingSettings : setRefreshingSettings)(true);

    try {
      setSettings(await fetchTrustThresholdSettings());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load trust threshold settings"
      );
    } finally {
      setLoadingSettings(false);
      setRefreshingSettings(false);
    }
  }, []);

  const loadLogs = useCallback(async (page = logsPage, perPage = logsPerPage) => {
    setLoadingLogs(true);

    try {
      const result = await fetchTrustActivityLogs(page, perPage);
      setLogs(result.rows);
      setLogsPage(result.page);
      setLogsPerPage(result.perPage);
      setLogsTotal(result.total);
      setLogsLastPage(result.lastPage);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load trust activity logs"
      );
      setLogs([]);
      setLogsTotal(0);
      setLogsLastPage(1);
      setLogsPage(1);
    } finally {
      setLoadingLogs(false);
    }
  }, [logsPage, logsPerPage]);

  const loadAgents = useCallback(async () => {
    setLoadingAgents(true);

    try {
      setAgents(await fetchTrustThresholdAgents());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load agents list"
      );
      setAgents([]);
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings(true);
    void loadAgents();
  }, [loadAgents, loadSettings]);

  useEffect(() => {
    if (activeTab === "logs" && !loadingLogs && logs.length === 0) {
      void loadLogs(1, logsPerPage);
    }
  }, [activeTab, loadLogs, loadingLogs, logs.length, logsPerPage]);

  useEffect(() => {
    if (!thresholdForm.userId || !thresholdForm.username) return;

    setAgents((current) => {
      if (current.some((agent) => agent.id === thresholdForm.userId)) {
        return current;
      }

      return [
        ...current,
        {
          id: thresholdForm.userId,
          username: thresholdForm.username,
          label: `${thresholdForm.username} (#${thresholdForm.userId})`,
        },
      ];
    });
  }, [thresholdForm.userId, thresholdForm.username]);

  useEffect(() => {
    if (!settlementModalOpen || settlementForm.userId || settlementSearch.trim().length < 2) {
      setSettlementSearchResults([]);
      setSearchingSettlementUsers(false);
      return;
    }

    const handle = window.setTimeout(async () => {
      setSearchingSettlementUsers(true);

      try {
        setSettlementSearchResults(
          await searchTrustSettlementUsers(settlementSearch.trim())
        );
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to search settlement users"
        );
        setSettlementSearchResults([]);
      } finally {
        setSearchingSettlementUsers(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(handle);
    };
  }, [settlementForm.userId, settlementModalOpen, settlementSearch]);

  function openThresholdModal(setting?: TrustThresholdSetting) {
    if (setting) {
      setThresholdForm({
        userId: setting.userId,
        username: setting.username,
        liabilityThreshold: String(setting.liabilityThreshold ?? ""),
      });
    } else {
      setThresholdForm(emptyThresholdForm());
    }

    setThresholdModalOpen(true);
  }

  function closeThresholdModal() {
    setThresholdModalOpen(false);
    setThresholdForm(emptyThresholdForm());
  }

  function openSettlementModal(setting?: TrustThresholdSetting) {
    if (setting) {
      setSettlementForm({
        userId: setting.userId,
        username: setting.username,
        amount: "",
      });
      setSettlementSearch("");
    } else {
      setSettlementForm(emptySettlementForm());
    }

    setSettlementSearchResults([]);
    setSettlementModalOpen(true);
  }

  function closeSettlementModal() {
    setSettlementModalOpen(false);
    setSettlementForm(emptySettlementForm());
    setSettlementSearch("");
    setSettlementSearchResults([]);
  }

  async function submitThreshold(event: React.FormEvent) {
    event.preventDefault();

    if (
      !thresholdForm.userId ||
      !thresholdForm.username ||
      thresholdForm.liabilityThreshold === ""
    ) {
      toast.error("Agent and liability threshold are required");
      return;
    }

    const confirmed = window.confirm(
      `Set ${thresholdForm.username}'s liability threshold to ${formatAmount(
        thresholdForm.liabilityThreshold
      )}?`
    );

    if (!confirmed) return;

    setSavingThreshold(true);
    try {
      await saveTrustThreshold(thresholdForm);
      toast.success("Threshold updated successfully");
      closeThresholdModal();
      await loadSettings();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to set threshold"
      );
    } finally {
      setSavingThreshold(false);
    }
  }

  async function submitSettlement(event: React.FormEvent) {
    event.preventDefault();

    if (
      !settlementForm.userId ||
      !settlementForm.username ||
      settlementForm.amount === ""
    ) {
      toast.error("Agent and settlement amount are required");
      return;
    }

    const confirmed = window.confirm(
      `Settle ${formatAmount(settlementForm.amount)} for ${settlementForm.username}?`
    );

    if (!confirmed) return;

    setSavingSettlement(true);
    try {
      const result = await saveTrustManualSettlement(settlementForm);
      setSettlementResults(result);
      toast.success(result.message);
      closeSettlementModal();
      await loadSettings();
      if (activeTab === "logs") {
        await loadLogs(logsPage, logsPerPage);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to settle trust balance"
      );
    } finally {
      setSavingSettlement(false);
    }
  }

  return (
    <ConfigurationShell
      title="Trust Threshold Management"
      description="Manage individual trust thresholds, review trust activity logs, and perform manual settlements against the same wallet endpoints the Nuxt page used."
    >
      <ConfigurationMetrics
        metrics={[
          {
            label: "Tracked Accounts",
            value: String(settings.length),
            detail: "Visible trust settings",
          },
          {
            label: "Active Thresholds",
            value: String(activeSettingsCount),
            detail: "Status currently active",
          },
          {
            label: "Amount Owed",
            value: formatAmount(totalAmountOwed),
            detail: "Combined outstanding balance",
          },
          {
            label: "Log Entries",
            value: String(logsTotal || logs.length),
            detail: "Trust activity audit trail",
          },
        ]}
      />

      {settlementResults ? (
        <ConfigurationSection
          title="Last Settlement Result"
          description={settlementResults.message}
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {[
              ["Available Balance", settlementResults.availableBalance],
              ["Trust Balance", settlementResults.trustBalance],
              ["Liability Threshold", settlementResults.liabilityThreshold],
              ["Amount Used", settlementResults.amountUsed],
              ["Amount Owed", settlementResults.amountOwed],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {label}
                </p>
                <p className="mt-2 text-lg font-semibold text-gray-900 dark:text-white">
                  {formatAmount(Number(value))}
                </p>
              </div>
            ))}
          </div>
        </ConfigurationSection>
      ) : null}

      <ConfigurationSection
        title="Trust Thresholds"
        description="Nuxt exposed separate settings and logs tabs, loaded the agent list across all retail pages, and used a search-backed settlement flow for manual trust settlements."
      >
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as TrustTab)}
        >
          <div className="flex flex-col gap-4 border-b border-gray-200 pb-4 dark:border-gray-800 lg:flex-row lg:items-center lg:justify-between">
            <TabsList className="h-auto flex-wrap rounded-lg border border-gray-200 bg-gray-50 p-1.5 dark:border-gray-800 dark:bg-gray-900">
              <TabsTrigger value="settings" className="rounded-md px-4 py-2 text-sm">
                Trust Thresholds
              </TabsTrigger>
              <TabsTrigger value="logs" className="rounded-md px-4 py-2 text-sm">
                Activity Logs
              </TabsTrigger>
            </TabsList>

            <div className="flex flex-wrap gap-2">
              {activeTab === "settings" ? (
                <>
                  <button
                    type="button"
                    onClick={() => void loadSettings()}
                    className="inline-flex items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                  >
                    <RefreshCw
                      className={`mr-2 h-4 w-4 ${
                        refreshingSettings ? "animate-spin" : ""
                      }`}
                    />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => openThresholdModal()}
                    className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                  >
                    Set Threshold
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void loadLogs(logsPage, logsPerPage)}
                  className="inline-flex items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                >
                  <RefreshCw
                    className={`mr-2 h-4 w-4 ${loadingLogs ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
              )}
            </div>
          </div>

          <TabsContent value="settings" className="mt-4">
            {loadingSettings ? (
              <div className="flex min-h-[260px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading trust settings...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      {[
                        "Username",
                        "User ID",
                        "Trust Balance",
                        "Liability Threshold",
                        "Amount Used",
                        "Amount Owed",
                        "Status",
                        "Updated At",
                        "Actions",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                    {settings.map((setting) => (
                      <tr key={`${setting.userId}-${setting.username}`}>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {setting.username || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {setting.userId || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatAmount(setting.trustBalance)}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatAmount(setting.liabilityThreshold)}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatAmount(setting.amountUsed)}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatAmount(setting.amountOwed)}
                        </td>
                        <td className="px-4 py-3">
                          <ConfigurationBadge
                            tone={isActiveStatus(setting.status) ? "success" : "neutral"}
                          >
                            {isActiveStatus(setting.status) ? "Active" : "Inactive"}
                          </ConfigurationBadge>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatDate(setting.updatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-[180px] flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => openThresholdModal(setting)}
                              className="rounded-md bg-brand-500 px-3 py-2 text-xs font-medium text-white hover:bg-brand-600"
                            >
                              Set Threshold
                            </button>
                            <button
                              type="button"
                              onClick={() => openSettlementModal(setting)}
                              className="rounded-md border border-green-300 px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-50 dark:border-green-500/30 dark:text-green-300 dark:hover:bg-green-500/10"
                            >
                              Settle
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!settings.length ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                        >
                          No trust threshold settings found.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="logs" className="mt-4 space-y-4">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    {[
                      "Username",
                      "Agent ID",
                      "Activity",
                      "Description",
                      "Action By",
                      "Amount",
                      "Liability Threshold",
                      "Created At",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                  {loadingLogs ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                        Loading trust activity logs...
                      </td>
                    </tr>
                  ) : logs.length ? (
                    logs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {log.username || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {log.agentId || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatActivity(log.activity)}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {log.description || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {log.actionBy || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatAmount(log.amount)}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatAmount(log.liabilityThreshold)}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {formatDate(log.createdAt)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        No activity logs found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 rounded-md border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900 lg:flex-row lg:items-center lg:justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {logsTotal
                  ? `Showing ${(logsPage - 1) * logsPerPage + 1}-${Math.min(
                      logsPage * logsPerPage,
                      logsTotal
                    )} of ${logsTotal}`
                  : "Showing 0"}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <span>Per page</span>
                  <select
                    value={String(logsPerPage)}
                    onChange={(event) => {
                      const nextPerPage = Number(event.target.value) || 20;
                      void loadLogs(1, nextPerPage);
                    }}
                    className="h-9 rounded-md border border-gray-300 bg-white px-2 text-sm text-gray-900 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                  >
                    {[10, 20, 50, 100].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={logsPage <= 1 || loadingLogs}
                    onClick={() => void loadLogs(logsPage - 1, logsPerPage)}
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    Page {logsPage} of {logsLastPage}
                  </span>
                  <button
                    type="button"
                    disabled={logsPage >= logsLastPage || loadingLogs}
                    onClick={() => void loadLogs(logsPage + 1, logsPerPage)}
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </ConfigurationSection>

      <Modal isOpen={thresholdModalOpen} onClose={closeThresholdModal} size="lg">
        <ModalHeader>
          {thresholdForm.userId ? "Set Individual Threshold" : "Set Threshold"}
        </ModalHeader>
        <form onSubmit={submitThreshold}>
          <ModalBody className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Agent/User
              </span>
              <select
                value={thresholdForm.userId}
                onChange={(event) => {
                  const agent =
                    agents.find((item) => item.id === event.target.value) ?? null;
                  setThresholdForm((current) => ({
                    ...current,
                    userId: event.target.value,
                    username: agent?.username ?? "",
                  }));
                }}
                disabled={loadingAgents}
                className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-brand-500 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-gray-800"
              >
                <option value="">Select agent</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.label}
                  </option>
                ))}
              </select>
            </label>

            <TrustInput
              label="Liability Threshold"
              type="number"
              value={thresholdForm.liabilityThreshold}
              onChange={(value) =>
                setThresholdForm((current) => ({
                  ...current,
                  liabilityThreshold: value,
                }))
              }
              placeholder="70000"
            />

            {selectedThresholdAgent ? (
              <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
                Selected agent: <span className="font-medium">{selectedThresholdAgent.label}</span>
              </div>
            ) : null}
          </ModalBody>
          <ModalFooter>
            <button
              type="button"
              onClick={closeThresholdModal}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingThreshold}
              className="inline-flex items-center rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingThreshold ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Save Threshold
            </button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal isOpen={settlementModalOpen} onClose={closeSettlementModal} size="lg">
        <ModalHeader>Manual Settlement</ModalHeader>
        <form onSubmit={submitSettlement}>
          <ModalBody className="space-y-4">
            {!settlementForm.userId ? (
              <div className="space-y-3">
                <TrustInput
                  label="Search Agent/User"
                  value={settlementSearch}
                  onChange={setSettlementSearch}
                  placeholder="Search username"
                />

                <div className="rounded-md border border-gray-200 dark:border-gray-800">
                  <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-3 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    <Search className="h-4 w-4" />
                    Live search uses the same settlement dropdown endpoint as Nuxt.
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    {searchingSettlementUsers ? (
                      <div className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                        <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                        Searching users...
                      </div>
                    ) : settlementSearch.trim().length < 2 ? (
                      <div className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                        Enter at least 2 characters to search.
                      </div>
                    ) : settlementSearchResults.length ? (
                      settlementSearchResults.map((user) => (
                        <button
                          key={`${user.id}-${user.username}`}
                          type="button"
                          onClick={() => {
                            setSettlementForm((current) => ({
                              ...current,
                              userId: user.id,
                              username: user.username,
                            }));
                            setSettlementSearch(user.username);
                            setSettlementSearchResults([]);
                          }}
                          className="block w-full border-b border-gray-100 px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50 last:border-b-0 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900"
                        >
                          {user.username} <span className="text-gray-400">#{user.id}</span>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                        No matching users found.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
                <div className="text-sm font-medium text-gray-900 dark:text-white">
                  {settlementForm.username}
                </div>
                <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  User ID: {settlementForm.userId}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSettlementForm(emptySettlementForm());
                    setSettlementSearch("");
                    setSettlementSearchResults([]);
                  }}
                  className="mt-3 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
                >
                  Change user
                </button>
              </div>
            )}

            <TrustInput
              label="Settlement Amount"
              type="number"
              value={settlementForm.amount}
              onChange={(value) =>
                setSettlementForm((current) => ({ ...current, amount: value }))
              }
              placeholder="5000"
            />
          </ModalBody>
          <ModalFooter>
            <button
              type="button"
              onClick={closeSettlementModal}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingSettlement}
              className="inline-flex items-center rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingSettlement ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Settle Balance
            </button>
          </ModalFooter>
        </form>
      </Modal>
    </ConfigurationShell>
  );
}

export default TrustThresholdPage;
