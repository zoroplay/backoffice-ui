"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, PencilLine, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  clampPage,
  createCampaignTrigger,
  deleteCampaignTrigger,
  emptyTriggerDraft,
  eventLabel,
  fetchBonuses,
  fetchCampaignTriggers,
  fetchSegments,
  paginateLocally,
  segmentFields,
  triggerDraftFromRecord,
  triggerEventOptions,
  triggerOperatorOptions,
  triggerTemplates,
  truncateMessage,
  updateCampaignTrigger,
  type BonusOption,
  type SegmentRecord,
  type TriggerDraft,
  type TriggerRecord,
} from "@/app/(admin)/player-management/crmApi";
import {
  PlayerBadge,
  PlayerManagementShell,
  PlayerMetrics,
  PlayerSection,
} from "@/app/(admin)/player-management/components/PlayerManagementShell";
import Button from "@/components/ui/button/Button";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal/Modal";
import Pagination from "@/components/tables/Pagination";
import { withAuth } from "@/utils/withAuth";

type ModalMode = "create" | "edit" | "view";

const tablePageSize = 10;
const inputClassName =
  "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 shadow-theme-xs outline-hidden transition focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";
const textareaClassName =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 shadow-theme-xs outline-hidden transition focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

function CampaignTriggersPage() {
  const [triggers, setTriggers] = useState<TriggerRecord[]>([]);
  const [bonuses, setBonuses] = useState<BonusOption[]>([]);
  const [segments, setSegments] = useState<SegmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>("create");
  const [form, setForm] = useState<TriggerDraft>(emptyTriggerDraft);

  const paginatedTriggers = useMemo(
    () => paginateLocally(triggers, page, tablePageSize),
    [page, triggers]
  );

  const metrics = useMemo(() => {
    const activeCount = triggers.filter((trigger) => trigger.active).length;
    const inactiveCount = triggers.length - activeCount;

    return [
      { label: "Triggers", value: String(triggers.length), detail: "Configured automations" },
      { label: "Active", value: String(activeCount), detail: "Currently enabled" },
      { label: "Segments", value: String(segments.length), detail: "Eligibility sources" },
      { label: "Bonuses", value: String(bonuses.length), detail: "Award targets" },
      { label: "Inactive", value: String(inactiveCount), detail: "Disabled workflows" },
    ];
  }, [bonuses.length, segments.length, triggers]);

  const isViewMode = modalMode === "view";

  const loadTriggers = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const rows = await fetchCampaignTriggers();
      setTriggers(rows);
      setPage((current) => clampPage(current, rows.length, tablePageSize));
    } catch (error) {
      setTriggers([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch campaign triggers");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadBonuses = useCallback(async () => {
    try {
      setBonuses(await fetchBonuses());
    } catch (error) {
      setBonuses([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch bonuses");
    }
  }, []);

  const loadSegments = useCallback(async () => {
    try {
      setSegments(await fetchSegments(1000));
    } catch (error) {
      setSegments([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch segments");
    }
  }, []);

  useEffect(() => {
    void loadTriggers(true);
    void loadBonuses();
    void loadSegments();
  }, [loadBonuses, loadSegments, loadTriggers]);

  const openCreateModal = useCallback(() => {
    setModalMode("create");
    setForm(emptyTriggerDraft());
    setModalOpen(true);
  }, []);

  const openViewModal = useCallback((trigger: TriggerRecord) => {
    setModalMode("view");
    setForm(triggerDraftFromRecord(trigger));
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((trigger: TriggerRecord) => {
    setModalMode("edit");
    setForm(triggerDraftFromRecord(trigger));
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setSaving(false);
    setModalMode("create");
    setForm(emptyTriggerDraft());
  }, []);

  const updateCondition = useCallback(
    (index: number, key: keyof TriggerDraft["ruleJson"]["conditions"][number], value: string) => {
      setForm((current) => ({
        ...current,
        ruleJson: {
          ...current.ruleJson,
          conditions: current.ruleJson.conditions.map((condition, conditionIndex) =>
            conditionIndex === index ? { ...condition, [key]: value } : condition
          ),
        },
      }));
    },
    []
  );

  const addCondition = useCallback(() => {
    setForm((current) => ({
      ...current,
      ruleJson: {
        ...current.ruleJson,
        conditions: [...current.ruleJson.conditions, { field: "", operator: ">=", value: "" }],
      },
    }));
  }, []);

  const removeCondition = useCallback((index: number) => {
    setForm((current) => {
      if (current.ruleJson.conditions.length === 1) return current;

      return {
        ...current,
        ruleJson: {
          ...current.ruleJson,
          conditions: current.ruleJson.conditions.filter((_, conditionIndex) => conditionIndex !== index),
        },
      };
    });
  }, []);

  const toggleRuleOperator = useCallback(() => {
    setForm((current) => ({
      ...current,
      ruleJson: {
        ...current.ruleJson,
        operator: current.ruleJson.operator === "OR" ? "AND" : "OR",
      },
    }));
  }, []);

  const toggleActive = useCallback(() => {
    setForm((current) => ({
      ...current,
      active: !current.active,
    }));
  }, []);

  const applyTemplate = useCallback((code: string) => {
    const template = triggerTemplates.find((item) => item.code === code);

    setForm((current) => {
      if (!template) return { ...current, code };

      return {
        ...current,
        code,
        name: template.name,
        description: template.description,
        eventRoutingKey: template.eventRoutingKey,
        message: template.message,
        ruleJson: {
          operator: template.ruleJson.operator,
          conditions: template.ruleJson.conditions.map((condition) => ({ ...condition })),
        },
      };
    });
  }, []);

  const validateForm = useCallback(() => {
    const missingFields: string[] = [];

    if (!form.name.trim()) missingFields.push("Name");
    if (!form.description.trim()) missingFields.push("Description");
    if (!form.message.trim()) missingFields.push("Message");
    if (!form.eventRoutingKey.trim()) missingFields.push("Event routing key");
    if (!form.bonusId.trim()) missingFields.push("Bonus ID");

    if (missingFields.length > 0) {
      toast.error(`The following fields are required: ${missingFields.join(", ")}.`);
      return false;
    }

    if (modalMode === "create" && !form.code.trim()) {
      toast.error("Code is required.");
      return false;
    }

    if (!form.maxAwardsPerUser || Number(form.maxAwardsPerUser) < 1) {
      toast.error("Max awards per user must be at least 1.");
      return false;
    }

    const invalidCondition = form.ruleJson.conditions.find(
      (condition) => !condition.field || !condition.operator || condition.value === ""
    );

    if (invalidCondition) {
      toast.error("Each condition needs a field, operator and value.");
      return false;
    }

    return true;
  }, [form, modalMode]);

  const handleSave = useCallback(async () => {
    if (isViewMode || !validateForm()) return;

    setSaving(true);

    try {
      if (modalMode === "create") {
        await createCampaignTrigger(form);
        toast.success("Campaign trigger has been created successfully.");
      } else {
        await updateCampaignTrigger(form);
        toast.success("Campaign trigger has been updated successfully.");
      }

      closeModal();
      await loadTriggers(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save campaign trigger");
    } finally {
      setSaving(false);
    }
  }, [closeModal, form, isViewMode, loadTriggers, modalMode, validateForm]);

  const handleDelete = useCallback(
    async (trigger: TriggerRecord) => {
      if (!trigger.id) {
        toast.error("Campaign trigger ID is missing.");
        return;
      }

      const confirmed = window.confirm(`Delete trigger "${trigger.name || trigger.code}"?`);
      if (!confirmed) return;

      setDeletingId(trigger.id);

      try {
        await deleteCampaignTrigger(trigger.id);
        toast.success("Campaign trigger has been deleted.");
        await loadTriggers(false);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to delete campaign trigger");
      } finally {
        setDeletingId("");
      }
    },
    [loadTriggers]
  );

  const duplicateTrigger = useCallback((trigger: TriggerRecord) => {
    const duplicated = triggerDraftFromRecord(trigger);
    setModalMode("create");
    setForm({
      ...duplicated,
      id: "",
      code: "",
    });
    setModalOpen(true);
  }, []);

  const switchToEdit = useCallback(() => {
    setModalMode("edit");
  }, []);

  const bonusName = useCallback(
    (bonusId: string) => bonuses.find((bonus) => bonus.id === String(bonusId))?.name || String(bonusId || "-"),
    [bonuses]
  );

  return (
    <PlayerManagementShell
      title="Campaign Triggers"
      description="Create and manage CRM campaign triggers for player events, rule conditions, duplication, status, and bonus delivery."
    >
      <PlayerMetrics metrics={metrics.slice(0, 4)} />

      <PlayerSection
        title="Campaign Triggers"
        description="This route now uses the live campaign trigger endpoints from the source application."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {paginatedTriggers.pagination.total
              ? `Showing ${paginatedTriggers.pagination.from}-${paginatedTriggers.pagination.to} of ${paginatedTriggers.pagination.total} triggers`
              : "No campaign trigger found"}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => void loadTriggers(false)}
              disabled={refreshing}
              startIcon={<RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />}
            >
              Refresh
            </Button>
            <Button onClick={openCreateModal} startIcon={<Plus className="h-4 w-4" />}>
              New Trigger
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {["Code", "Name", "Event", "Status", "Max Awards", "Actions"].map((header) => (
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
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    Loading campaign triggers...
                  </td>
                </tr>
              ) : paginatedTriggers.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    No campaign trigger found
                  </td>
                </tr>
              ) : (
                paginatedTriggers.rows.map((trigger) => (
                  <tr key={trigger.id || trigger.code}>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{trigger.code || "-"}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="font-semibold text-brand-500 hover:text-brand-600"
                        onClick={() => openViewModal(trigger)}
                      >
                        {trigger.name || "Untitled trigger"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {eventLabel(trigger.eventRoutingKey)}
                    </td>
                    <td className="px-4 py-3">
                      <PlayerBadge tone={trigger.active ? "success" : "warning"}>
                        {trigger.active ? "Active" : "Inactive"}
                      </PlayerBadge>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {trigger.maxAwardsPerUser}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-brand-500 hover:text-brand-500 dark:border-gray-700 dark:text-gray-300"
                          onClick={() => openEditModal(trigger)}
                          aria-label={`Edit ${trigger.name || trigger.code}`}
                        >
                          <PencilLine className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-brand-500 hover:text-brand-500 dark:border-gray-700 dark:text-gray-300"
                          onClick={() => duplicateTrigger(trigger)}
                          aria-label={`Duplicate ${trigger.name || trigger.code}`}
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/30 dark:text-red-300"
                          onClick={() => void handleDelete(trigger)}
                          disabled={deletingId === trigger.id}
                          aria-label={`Delete ${trigger.name || trigger.code}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {paginatedTriggers.pagination.last_page && paginatedTriggers.pagination.last_page > 1 ? (
          <div className="mt-4 flex justify-end">
            <Pagination
              currentPage={paginatedTriggers.pagination.current_page}
              totalPages={paginatedTriggers.pagination.last_page}
              onPageChange={setPage}
            />
          </div>
        ) : null}
      </PlayerSection>

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        size="4xl"
        closeOnBackdrop={!saving}
        closeOnEscape={!saving}
      >
        <ModalHeader>
          {modalMode === "create"
            ? "Create Campaign Trigger"
            : modalMode === "edit"
              ? "Edit Campaign Trigger"
              : "Campaign Trigger Details"}
        </ModalHeader>

        <ModalBody className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Code">
              <select
                value={form.code}
                onChange={(event) => applyTemplate(event.target.value)}
                disabled={isViewMode || modalMode === "edit"}
                className={inputClassName}
              >
                <option value="">Select trigger code</option>
                {triggerTemplates.map((template) => (
                  <option key={template.code} value={template.code}>
                    {template.code}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Bonus ID">
              <select
                value={form.bonusId}
                onChange={(event) =>
                  setForm((current) => ({ ...current, bonusId: event.target.value }))
                }
                disabled={isViewMode}
                className={inputClassName}
              >
                <option value="">Select bonus</option>
                {bonuses.map((bonus) => (
                  <option key={bonus.id} value={bonus.id}>
                    {bonus.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Name">
            <input
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({ ...current, name: event.target.value }))
              }
              disabled={isViewMode}
              className={inputClassName}
              placeholder="Acca Insurance"
            />
          </Field>

          <Field label="Description">
            <textarea
              rows={3}
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              disabled={isViewMode}
              className={textareaClassName}
              placeholder="Refund stake when one leg loses on a 3+ fold acca"
            />
          </Field>

          <Field label="Message">
            <textarea
              rows={3}
              value={form.message}
              onChange={(event) =>
                setForm((current) => ({ ...current, message: event.target.value }))
              }
              disabled={isViewMode}
              className={textareaClassName}
              placeholder="We've got you covered! Here's your bonus."
            />
          </Field>

          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Event Routing Key">
              <select
                value={form.eventRoutingKey}
                onChange={(event) =>
                  setForm((current) => ({ ...current, eventRoutingKey: event.target.value }))
                }
                disabled={isViewMode}
                className={inputClassName}
              >
                <option value="">Select event</option>
                {triggerEventOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Max Awards Per User">
              <input
                type="number"
                min="1"
                value={form.maxAwardsPerUser}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    maxAwardsPerUser: Number(event.target.value || 1),
                  }))
                }
                disabled={isViewMode}
                className={inputClassName}
              />
            </Field>

            <Field label="Selected Bonus">
              <div className="flex h-10 items-center rounded-lg border border-gray-200 px-3 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-300">
                {bonusName(form.bonusId)}
              </div>
            </Field>
          </div>

          <section className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                  Rule Conditions
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Conditions are stored in the source app's `ruleJson` trigger contract.
                </p>
              </div>

              {!isViewMode ? (
                <Button
                  variant="outline"
                  onClick={addCondition}
                  startIcon={<Plus className="h-4 w-4" />}
                >
                  Add condition
                </Button>
              ) : null}
            </div>

            <div className="space-y-3">
              {form.ruleJson.conditions.map((condition, index) => (
                <div key={`${condition.field}-${index}`} className="grid gap-3 md:grid-cols-[1.3fr,0.8fr,1fr,auto]">
                  <select
                    value={condition.field}
                    onChange={(event) => updateCondition(index, "field", event.target.value)}
                    disabled={isViewMode}
                    className={inputClassName}
                  >
                    <option value="">Select field</option>
                    {segmentFields.map((field) => (
                      <option key={field.value} value={field.value}>
                        {field.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={condition.operator}
                    onChange={(event) => updateCondition(index, "operator", event.target.value)}
                    disabled={isViewMode}
                    className={inputClassName}
                  >
                    {triggerOperatorOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>

                  {condition.field === "account_segment" ? (
                    <select
                      value={condition.value}
                      onChange={(event) => updateCondition(index, "value", event.target.value)}
                      disabled={isViewMode}
                      className={inputClassName}
                    >
                      <option value="">Select segment</option>
                      {segments.map((segment) => (
                        <option key={segment.code || segment.id} value={segment.code}>
                          {segment.name || segment.code} ({segment.code})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={condition.value}
                      onChange={(event) => updateCondition(index, "value", event.target.value)}
                      disabled={isViewMode}
                      className={inputClassName}
                      placeholder={condition.operator === "IN" ? "Comma-separated values" : "Value"}
                    />
                  )}

                  {!isViewMode ? (
                    <button
                      type="button"
                      className="inline-flex h-10 items-center justify-center rounded-lg border border-red-200 px-3 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/30 dark:text-red-300"
                      onClick={() => removeCondition(index)}
                      disabled={form.ruleJson.conditions.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-950/50">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Rule operator
                </span>
                <button
                  type="button"
                  onClick={toggleRuleOperator}
                  disabled={isViewMode}
                  className={`inline-flex h-7 w-12 items-center rounded-full transition ${
                    form.ruleJson.operator === "OR" ? "bg-brand-500" : "bg-gray-300 dark:bg-gray-700"
                  } ${isViewMode ? "cursor-not-allowed opacity-60" : ""}`}
                  aria-pressed={form.ruleJson.operator === "OR"}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-white transition ${
                      form.ruleJson.operator === "OR" ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
                <PlayerBadge tone="info">{form.ruleJson.operator}</PlayerBadge>
              </div>

              <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3 dark:bg-gray-950/50">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Active
                </span>
                <button
                  type="button"
                  onClick={toggleActive}
                  disabled={isViewMode}
                  className={`inline-flex h-7 w-12 items-center rounded-full transition ${
                    form.active ? "bg-brand-500" : "bg-gray-300 dark:bg-gray-700"
                  } ${isViewMode ? "cursor-not-allowed opacity-60" : ""}`}
                  aria-pressed={form.active}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-white transition ${
                      form.active ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
                <PlayerBadge tone={form.active ? "success" : "warning"}>
                  {form.active ? "ON" : "OFF"}
                </PlayerBadge>
              </div>
            </div>

            {isViewMode ? (
              <div className="rounded-lg border border-gray-200 p-4 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-300">
                <p className="font-medium text-gray-900 dark:text-white">Message preview</p>
                <p className="mt-2">{truncateMessage(form.message, 220)}</p>
              </div>
            ) : null}
          </section>
        </ModalBody>

        <ModalFooter>
          <Button variant="outline" onClick={closeModal} disabled={saving}>
            Cancel
          </Button>
          {isViewMode ? (
            <Button onClick={switchToEdit} startIcon={<PencilLine className="h-4 w-4" />}>
              Edit Trigger
            </Button>
          ) : (
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving..." : modalMode === "create" ? "Create Trigger" : "Update Trigger"}
            </Button>
          )}
        </ModalFooter>
      </Modal>
    </PlayerManagementShell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-2 text-sm font-medium text-gray-700 dark:text-gray-300">
      <span>{label}</span>
      {children}
    </label>
  );
}

export default withAuth(CampaignTriggersPage);
