"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { PencilLine, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal/Modal";
import { withAuth } from "@/utils/withAuth";

import {
  defaultCutXBonusForm,
  deleteCutXBonus,
  fetchCutXBonuses,
  normalizeCutXBonusForm,
  saveCutXBonus,
  type CutXBonusFormValue,
  type CutXBonusRecord,
} from "../api";

const bonusTypeOptions = [
  { value: "percentage-on-winnings", label: "Percentage on Winnings" },
  { value: "stake-return", label: "Stake Return" },
] as const;

function money(value: number) {
  return `NGN ${value.toLocaleString()}`;
}

function bonusTypeLabel(value: string) {
  return bonusTypeOptions.find((option) => option.value === value)?.label ?? value;
}

function CutXPage() {
  const [bonuses, setBonuses] = useState<CutXBonusRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CutXBonusFormValue>(defaultCutXBonusForm);

  const metrics = useMemo(() => {
    const maxPayable = bonuses.reduce((current, bonus) => Math.max(current, bonus.maxPayable), 0);
    const highestOdds = bonuses.reduce((current, bonus) => Math.max(current, bonus.minTotalOdds), 0);

    return {
      rules: bonuses.length,
      maxPayable,
      highestOdds,
    };
  }, [bonuses]);

  async function loadBonuses() {
    setLoading(true);
    try {
      setBonuses(await fetchCutXBonuses());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load Cut X bonuses");
      setBonuses([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBonuses();
  }, []);

  function openCreateModal() {
    setForm(defaultCutXBonusForm());
    setModalOpen(true);
  }

  function openEditModal(bonus: CutXBonusRecord) {
    setForm(normalizeCutXBonusForm(bonus));
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setForm(defaultCutXBonusForm());
  }

  async function handleDelete(bonus: CutXBonusRecord) {
    if (!window.confirm("You will not be able to recover this item")) return;

    setActiveId(bonus.id);
    try {
      await deleteCutXBonus(bonus.id);
      toast.success("Item has been removed");
      await loadBonuses();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete Cut X bonus");
    } finally {
      setActiveId("");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !form.no_lost_games ||
      !form.min_no_events ||
      !form.min_total_odds ||
      !form.min_stake ||
      !form.max_payable ||
      !form.bonus_type
    ) {
      toast.error("All Cut X fields are required");
      return;
    }

    if (form.bonus_type === "percentage-on-winnings" && !form.percentage) {
      toast.error("Percentage is required for percentage-on-winnings bonuses");
      return;
    }

    setSaving(true);
    try {
      await saveCutXBonus(form);
      toast.success(form.id ? "Cut X bonus updated" : "Cut X bonus created");
      closeModal();
      await loadBonuses();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save Cut X bonus");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="CUT (X) Bonus Manager" />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
              CUT (X) Bonus Manager
            </h1>
            <p className="mt-2 max-w-4xl text-sm leading-6 text-gray-600 dark:text-gray-400">
              Configure Cut X rules using the same live bonus settings endpoints as the Nuxt
              backoffice.
            </p>
          </div>
          <Button startIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            Add New
          </Button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-4">
          <MetricCard label="Rules" value={String(metrics.rules)} detail="Configured rules" />
          <MetricCard label="Max Payable" value={money(metrics.maxPayable)} detail="Highest payout cap" />
          <MetricCard
            label="Highest Odds"
            value={metrics.highestOdds ? metrics.highestOdds.toFixed(2) : "0.00"}
            detail="Largest minimum total odds"
          />
          <MetricCard label="Workflow" value="Live" detail="Add, edit, delete" />
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            Cut (X) Bonus List
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            The list, add form, edit flow, and delete action now use the Nuxt bonus endpoints.
          </p>
        </div>

        <div className="overflow-x-auto p-5">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {[
                  "No of Lost Games",
                  "Min. Events",
                  "Min Cum. Odds",
                  "Bonus Type",
                  "Value",
                  "Max Payable",
                  "Min Stake",
                  "Actions",
                ].map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : bonuses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No record found
                  </td>
                </tr>
              ) : (
                bonuses.map((bonus) => (
                  <tr key={bonus.id}>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.noLostGames}</td>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.minNoEvents}</td>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.minTotalOdds}</td>
                    <td className="whitespace-nowrap px-4 py-3">{bonusTypeLabel(bonus.bonusType)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {bonus.bonusType === "percentage-on-winnings" && bonus.percentage
                        ? `${bonus.percentage}%`
                        : "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{money(bonus.maxPayable)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{money(bonus.minStake)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={activeId === bonus.id}
                          onClick={() => openEditModal(bonus)}
                        >
                          <PencilLine className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={activeId === bonus.id}
                          onClick={() => void handleDelete(bonus)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal isOpen={modalOpen} onClose={closeModal} size="2xl">
        <ModalHeader>{form.id ? "Edit Cut X Bonus" : "CUT X Form"}</ModalHeader>
        <form onSubmit={(event) => void handleSubmit(event)}>
          <ModalBody className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="No of Lost Games">
                <input
                  type="number"
                  value={form.no_lost_games}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, no_lost_games: event.target.value }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Min no. of Events per ticket">
                <input
                  type="number"
                  value={form.min_no_events}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, min_no_events: event.target.value }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Min Cumulative Odds">
                <input
                  value={form.min_total_odds}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, min_total_odds: event.target.value }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Min. Stake Amount">
                <input
                  value={form.min_stake}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, min_stake: event.target.value }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Bonus Type">
                <select
                  value={form.bonus_type}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      bonus_type: event.target.value,
                      percentage:
                        event.target.value === "percentage-on-winnings" ? current.percentage : "",
                    }))
                  }
                  className={inputClassName}
                >
                  <option value="">Select bonus type</option>
                  {bonusTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Maximum Bonus Amount">
                <input
                  value={form.max_payable}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, max_payable: event.target.value }))
                  }
                  className={inputClassName}
                />
              </Field>

              {form.bonus_type === "percentage-on-winnings" ? (
                <Field label="Percentage">
                  <input
                    value={form.percentage}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, percentage: event.target.value }))
                    }
                    className={inputClassName}
                  />
                </Field>
              ) : null}
            </div>
          </ModalBody>

          <ModalFooter>
            <Button type="button" variant="outline" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Submitting..." : "Save"}
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </div>
  );
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{detail}</p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-gray-700 dark:text-gray-200">{label}</span>
      {children}
    </label>
  );
}

const inputClassName =
  "h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white";

export default withAuth(CutXPage, ["Cut X settings"]);
