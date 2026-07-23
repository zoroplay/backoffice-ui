"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PencilLine, Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import {
  clampPage,
  createSegment,
  deleteSegment,
  emptySegmentDraft,
  fetchBonuses,
  fetchSegmentMembers,
  fetchSegments,
  paginateLocally,
  segmentDraftFromRecord,
  segmentFields,
  segmentOperatorOptions,
  truncateMessage,
  updateSegment,
  type BonusOption,
  type SegmentDraft,
  type SegmentMember,
  type SegmentRecord,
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
import { emptyPagination, type Pagination as PaginationMeta } from "@/app/(admin)/tickets/components/ticketApiHelpers";
import { withAuth } from "@/utils/withAuth";

type ModalMode = "create" | "edit" | "view";
type ModalTab = "details" | "members";

const tablePageSize = 10;
const membersPageSize = 10;
const inputClassName =
  "h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 shadow-theme-xs outline-hidden transition focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";
const textareaClassName =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 shadow-theme-xs outline-hidden transition focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";
const selectClassName = inputClassName;

function PlayerSegmentationPage() {
  const [segments, setSegments] = useState<SegmentRecord[]>([]);
  const [bonuses, setBonuses] = useState<BonusOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>("create");
  const [activeTab, setActiveTab] = useState<ModalTab>("details");
  const [selectedSegment, setSelectedSegment] = useState<SegmentRecord | null>(null);
  const [form, setForm] = useState<SegmentDraft>(emptySegmentDraft);

  const [memberRows, setMemberRows] = useState<SegmentMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersPage, setMembersPage] = useState(1);
  const [membersPagination, setMembersPagination] = useState<PaginationMeta>({
    ...emptyPagination,
    per_page: membersPageSize,
  });

  const paginatedSegments = useMemo(
    () => paginateLocally(segments, page, tablePageSize),
    [segments, page]
  );

  const isViewMode = modalMode === "view";

  const metrics = useMemo(() => {
    const withBonus = segments.filter((segment) => Boolean(segment.bonusId)).length;
    const withMessages = segments.filter((segment) => Boolean(segment.message)).length;

    return [
      { label: "Segments", value: String(segments.length), detail: "CRM segment definitions" },
      { label: "Bonuses", value: String(bonuses.length), detail: "Available awards" },
      { label: "With Bonus", value: String(withBonus), detail: "Segments linked to a bonus" },
      { label: "Messaging", value: String(withMessages), detail: "Segments with message copy" },
    ];
  }, [bonuses.length, segments]);

  const loadSegments = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const rows = await fetchSegments();
      setSegments(rows);
      setPage((current) => clampPage(current, rows.length, tablePageSize));
    } catch (error) {
      setSegments([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch segments");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadBonuses = useCallback(async () => {
    try {
      const rows = await fetchBonuses();
      setBonuses(rows);
    } catch (error) {
      setBonuses([]);
      toast.error(error instanceof Error ? error.message : "Unable to fetch bonuses");
    }
  }, []);

  useEffect(() => {
    void loadSegments(true);
    void loadBonuses();
  }, [loadBonuses, loadSegments]);

  const loadMembers = useCallback(
    async (segment: SegmentRecord, requestedPage: number) => {
      setMembersLoading(true);

      try {
        const result = await fetchSegmentMembers(segment, requestedPage, membersPageSize);
        setMemberRows(result.rows);
        setMembersPagination(result.pagination);
      } catch (error) {
        setMemberRows([]);
        setMembersPagination({
          ...emptyPagination,
          current_page: requestedPage,
          per_page: membersPageSize,
        });
        toast.error(error instanceof Error ? error.message : "Unable to fetch segment members");
      } finally {
        setMembersLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!modalOpen || activeTab !== "members" || !selectedSegment) return;
    void loadMembers(selectedSegment, membersPage);
  }, [activeTab, loadMembers, membersPage, modalOpen, selectedSegment]);

  const resetMemberState = useCallback(() => {
    setMemberRows([]);
    setMembersPage(1);
    setMembersPagination({
      ...emptyPagination,
      per_page: membersPageSize,
    });
  }, []);

  const openCreateModal = useCallback(() => {
    setSelectedSegment(null);
    setModalMode("create");
    setActiveTab("details");
    setForm(emptySegmentDraft());
    resetMemberState();
    setModalOpen(true);
  }, [resetMemberState]);

  const openViewModal = useCallback(
    (segment: SegmentRecord) => {
      setSelectedSegment(segment);
      setModalMode("view");
      setActiveTab("details");
      setForm(segmentDraftFromRecord(segment));
      resetMemberState();
      setModalOpen(true);
    },
    [resetMemberState]
  );

  const openEditModal = useCallback(
    (segment: SegmentRecord) => {
      setSelectedSegment(segment);
      setModalMode("edit");
      setActiveTab("details");
      setForm(segmentDraftFromRecord(segment));
      resetMemberState();
      setModalOpen(true);
    },
    [resetMemberState]
  );

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setSaving(false);
    setModalMode("create");
    setActiveTab("details");
    setSelectedSegment(null);
    setForm(emptySegmentDraft());
    resetMemberState();
  }, [resetMemberState]);

  const updateCondition = useCallback(
    (index: number, key: keyof SegmentDraft["ruleJson"]["conditions"][number], value: string) => {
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

  const validateForm = useCallback(() => {
    if (!form.name.trim() || !form.description.trim()) {
      toast.error("Name and description are required.");
      return false;
    }

    if (modalMode === "create" && !form.code.trim()) {
      toast.error("Code is required.");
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
        await createSegment(form);
        toast.success("Segment has been created successfully.");
      } else {
        await updateSegment(form);
        toast.success("Segment has been updated successfully.");
      }

      closeModal();
      await loadSegments(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save segment");
    } finally {
      setSaving(false);
    }
  }, [closeModal, form, isViewMode, loadSegments, modalMode, validateForm]);

  const handleDelete = useCallback(
    async (segment: SegmentRecord) => {
      if (!segment.id) {
        toast.error("Segment ID is missing.");
        return;
      }

      const confirmed = window.confirm(`Delete segment "${segment.name || segment.code}"?`);
      if (!confirmed) return;

      setDeletingId(segment.id);

      try {
        await deleteSegment(segment.id);
        toast.success("Segment has been deleted.");
        await loadSegments(false);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to delete segment");
      } finally {
        setDeletingId("");
      }
    },
    [loadSegments]
  );

  const switchToEdit = useCallback(() => {
    setModalMode("edit");
    setActiveTab("details");
  }, []);

  const handleMembersTab = useCallback(() => {
    setActiveTab("members");
    setMembersPage(1);
  }, []);

  const bonusName = useCallback(
    (bonusId: string) => bonuses.find((bonus) => bonus.id === String(bonusId))?.name || "-",
    [bonuses]
  );

  return (
    <PlayerManagementShell
      title="Player Segmentation"
      description="Create and manage CRM segments for player targeting, dynamic rules, attached bonuses, and member inspection."
    >
      <PlayerMetrics metrics={metrics} />

      <PlayerSection
        title="CRM Segments"
        description="This route now uses the live CRM segment endpoints from the source application."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {paginatedSegments.pagination.total
              ? `Showing ${paginatedSegments.pagination.from}-${paginatedSegments.pagination.to} of ${paginatedSegments.pagination.total} segments`
              : "No segment found"}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => void loadSegments(false)}
              disabled={refreshing}
              startIcon={<RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />}
            >
              Refresh
            </Button>
            <Button onClick={openCreateModal} startIcon={<Plus className="h-4 w-4" />}>
              New Segment
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {["Name", "Code", "Description", "Message", "Bonus", "Actions"].map((header) => (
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
                    Loading segments...
                  </td>
                </tr>
              ) : paginatedSegments.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                    No segment found
                  </td>
                </tr>
              ) : (
                paginatedSegments.rows.map((segment) => (
                  <tr key={segment.id || segment.code}>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="font-semibold text-brand-500 hover:text-brand-600"
                        onClick={() => openViewModal(segment)}
                      >
                        {segment.name || "Untitled segment"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {segment.code || "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {segment.description || "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {truncateMessage(segment.message)}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                      {bonusName(segment.bonusId)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:border-brand-500 hover:text-brand-500 dark:border-gray-700 dark:text-gray-300"
                          onClick={() => openEditModal(segment)}
                          aria-label={`Edit ${segment.name || segment.code}`}
                        >
                          <PencilLine className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg border border-red-200 p-2 text-red-600 transition hover:bg-red-50 dark:border-red-500/30 dark:text-red-300"
                          onClick={() => void handleDelete(segment)}
                          disabled={deletingId === segment.id}
                          aria-label={`Delete ${segment.name || segment.code}`}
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

        {paginatedSegments.pagination.last_page && paginatedSegments.pagination.last_page > 1 ? (
          <div className="mt-4 flex justify-end">
            <Pagination
              currentPage={paginatedSegments.pagination.current_page}
              totalPages={paginatedSegments.pagination.last_page}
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
            ? "Create Segment"
            : modalMode === "edit"
              ? "Edit Segment"
              : "Segment Details"}
        </ModalHeader>

        {modalMode !== "create" ? (
          <div className="border-b border-gray-200 bg-gray-50 px-6 dark:border-gray-700 dark:bg-gray-950/40">
            <div className="flex items-center gap-4">
              <button
                type="button"
                className={`border-b-2 px-1 py-3 text-sm font-medium ${
                  activeTab === "details"
                    ? "border-brand-500 text-brand-500"
                    : "border-transparent text-gray-500 dark:text-gray-400"
                }`}
                onClick={() => setActiveTab("details")}
              >
                Details
              </button>
              <button
                type="button"
                className={`border-b-2 px-1 py-3 text-sm font-medium ${
                  activeTab === "members"
                    ? "border-brand-500 text-brand-500"
                    : "border-transparent text-gray-500 dark:text-gray-400"
                }`}
                onClick={handleMembersTab}
              >
                Members
                <span className="ml-2 inline-flex rounded-full bg-brand-500 px-2 py-0.5 text-xs text-white">
                  {membersPagination.total}
                </span>
              </button>
            </div>
          </div>
        ) : null}

        <ModalBody className="space-y-5">
          {activeTab === "members" && modalMode !== "create" ? (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Segment Members
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Live member lookup for the selected CRM segment.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => selectedSegment && void loadMembers(selectedSegment, membersPage)}
                  disabled={membersLoading || !selectedSegment}
                  startIcon={<Users className="h-4 w-4" />}
                >
                  Refresh Members
                </Button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      {["User ID", "Username", "Status"].map((header) => (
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
                    {membersLoading ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                          Loading members...
                        </td>
                      </tr>
                    ) : memberRows.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                          No members found in this segment.
                        </td>
                      </tr>
                    ) : (
                      memberRows.map((member) => (
                        <tr key={member.id}>
                          <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{member.userId}</td>
                          <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{member.username}</td>
                          <td className="px-4 py-3">
                            <PlayerBadge tone="info">{member.status}</PlayerBadge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {membersPagination.last_page && membersPagination.last_page > 1 ? (
                <div className="flex justify-end">
                  <Pagination
                    currentPage={membersPagination.current_page}
                    totalPages={membersPagination.last_page}
                    onPageChange={setMembersPage}
                  />
                </div>
              ) : null}
            </section>
          ) : (
            <section className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Code">
                  <input
                    value={form.code}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))
                    }
                    disabled={isViewMode || modalMode === "edit"}
                    className={inputClassName}
                    placeholder="e.g. VIP_GOLD"
                  />
                </Field>

                <Field label="Bonus">
                  <select
                    value={form.bonusId}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, bonusId: event.target.value }))
                    }
                    disabled={isViewMode}
                    className={selectClassName}
                  >
                    <option value="">No bonus</option>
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
                  placeholder="Accumulator Betting Lovers"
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
                  placeholder="Users who mostly place accumulator bets"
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
                  placeholder="Optional CRM message copy"
                />
              </Field>

              <section className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                      Rule Builder
                    </h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Conditions are sent to the same `ruleJson` contract used by the Nuxt app.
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
                    <div key={`${condition.field}-${index}`} className="grid gap-3 md:grid-cols-[1.4fr,0.8fr,1fr,auto]">
                      <select
                        value={condition.field}
                        onChange={(event) => updateCondition(index, "field", event.target.value)}
                        disabled={isViewMode}
                        className={selectClassName}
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
                        className={selectClassName}
                      >
                        {segmentOperatorOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>

                      <input
                        value={condition.value}
                        onChange={(event) => updateCondition(index, "value", event.target.value)}
                        disabled={isViewMode}
                        className={inputClassName}
                        placeholder={condition.operator === "IN" ? "Comma-separated values" : "Value"}
                      />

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
              </section>
            </section>
          )}
        </ModalBody>

        <ModalFooter>
          <Button variant="outline" onClick={closeModal} disabled={saving || membersLoading}>
            Cancel
          </Button>
          {isViewMode && activeTab === "details" ? (
            <Button onClick={switchToEdit} startIcon={<PencilLine className="h-4 w-4" />}>
              Edit Segment
            </Button>
          ) : activeTab === "details" ? (
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving..." : modalMode === "create" ? "Create Segment" : "Update Segment"}
            </Button>
          ) : null}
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

export default withAuth(PlayerSegmentationPage);
