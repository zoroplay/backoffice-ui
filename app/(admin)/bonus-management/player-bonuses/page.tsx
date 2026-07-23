"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, PencilLine, Plus, Trash2 } from "lucide-react";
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
  createBonus,
  defaultBonusForm,
  deleteBonus,
  fetchBonuses,
  normalizeBonusForm,
  updateBonus,
  updateBonusStatus,
  type BonusFormValue,
  type BonusRecord,
} from "../api";

const productOptions = [
  { value: "sport", label: "Sports" },
  { value: "casino", label: "Casino" },
  { value: "virtual", label: "Virtual" },
] as const;

const sportBonusTypes = [
  { value: "first_deposit", label: "First Deposit" },
  { value: "registration", label: "Registration" },
  { value: "deposit", label: "Deposit" },
  { value: "referral", label: "Referral" },
  { value: "cashback", label: "Cashback" },
  { value: "free_bet", label: "Freebet" },
  { value: "share_bet", label: "Sharebet" },
  { value: "event_bonus", label: "Bonus on Event" },
  { value: "profit_boost", label: "Profit Boost" },
] as const;

const casinoBonusTypes = [
  { value: "free_rounds", label: "Free Rounds" },
  { value: "feature_trigger", label: "Feature Trigger" },
] as const;

const virtualBonusTypes = [
  { value: "deposit", label: "Deposit" },
  { value: "free_bet", label: "Freebet" },
] as const;

const creditTypeOptions = [
  { value: "flat", label: "Flat" },
  { value: "percentage", label: "Percentage" },
] as const;

const betTypeOptions = [
  { value: "single", label: "Single" },
  { value: "combo", label: "Combo" },
  { value: "system", label: "System" },
] as const;

function PlayerBonusesPage() {
  const [bonuses, setBonuses] = useState<BonusRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BonusFormValue>(defaultBonusForm);

  const bonusTypeOptions = useMemo(() => {
    if (form.product === "casino") return casinoBonusTypes;
    if (form.product === "virtual") return virtualBonusTypes;
    return sportBonusTypes;
  }, [form.product]);

  async function loadBonuses() {
    setLoading(true);
    try {
      setBonuses(await fetchBonuses());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load bonuses");
      setBonuses([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBonuses();
  }, []);

  function openCreateModal() {
    setForm(defaultBonusForm());
    setModalOpen(true);
  }

  function openEditModal(bonus: BonusRecord) {
    setForm(normalizeBonusForm(bonus));
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setForm(defaultBonusForm());
  }

  async function handleStatusChange(bonus: BonusRecord, nextStatus: number) {
    const label = nextStatus === 1 ? "activate" : "deactivate";
    const confirmed = window.confirm(`Are you sure you want to ${label} this bonus?`);
    if (!confirmed) return;

    setActiveId(bonus.id);
    try {
      await updateBonusStatus(bonus.id, nextStatus);
      toast.success("Bonus status updated");
      await loadBonuses();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update bonus status");
    } finally {
      setActiveId("");
    }
  }

  async function handleDelete(bonus: BonusRecord) {
    const confirmed = window.confirm("You will not be able to recover this item");
    if (!confirmed) return;

    setActiveId(bonus.id);
    try {
      await deleteBonus(bonus.id);
      toast.success("Item has been removed");
      await loadBonuses();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete bonus");
    } finally {
      setActiveId("");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim() || !form.product || !form.bonusType) {
      toast.error("Name, product, and bonus type are required");
      return;
    }

    setSaving(true);
    try {
      if (form.id) {
        await updateBonus(form);
        toast.success("Bonus updated");
      } else {
        await createBonus(form);
        toast.success("Bonus created");
      }
      closeModal();
      await loadBonuses();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save bonus");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Bonus Manager" />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">List</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Manage bonus definitions with the live bonus admin endpoints.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!bonuses.length}
              startIcon={<Download className="h-4 w-4" />}
              onClick={() => downloadBonusesCsv(bonuses)}
            >
              Export CSV
            </Button>
            <Button startIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
              Add New
            </Button>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead>
              <tr>
                {[
                  "Name",
                  "Value",
                  "Product",
                  "Bonus Type",
                  "Min. Stake",
                  "Min. no Events",
                  "Min. Odds/Event",
                  "Min. Total Odds",
                  "Bet Type",
                  "Max. Winnings",
                  "Status",
                  "Action",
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
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={12} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading Please wait....
                  </td>
                </tr>
              ) : bonuses.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No record found
                  </td>
                </tr>
              ) : (
                bonuses.map((bonus) => (
                  <tr key={bonus.id}>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.name}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {bonus.bonusAmount}
                      {bonus.creditType === "percentage" ? "%" : ""}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.product}</td>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.bonusType}</td>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.minimumEntryAmount}</td>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.minimumSelection}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {bonus.minimumOddsPerEvent ? bonus.minimumOddsPerEvent.toFixed(2) : ""}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {bonus.minimumTotalOdds ? bonus.minimumTotalOdds.toFixed(2) : ""}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.applicableBetType}</td>
                    <td className="whitespace-nowrap px-4 py-3">{bonus.maximumWinning}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        type="button"
                        className={bonus.status === 1 ? "text-red-500" : "text-success-600"}
                        disabled={activeId === bonus.id}
                        onClick={() => void handleStatusChange(bonus, bonus.status === 1 ? 0 : 1)}
                      >
                        {bonus.status === 1 ? "Deactivate" : "Activate"}
                      </button>
                    </td>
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

      <Modal isOpen={modalOpen} onClose={closeModal} size="3xl">
        <ModalHeader>{form.id ? "Edit Bonus" : "Bonus Form"}</ModalHeader>
        <form onSubmit={(event) => void handleSubmit(event)}>
          <ModalBody className="space-y-5">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Name">
                <input
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  className={inputClassName}
                />
              </Field>

              <Field label="Product">
                <select
                  value={form.product}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      product: event.target.value,
                      bonusType:
                        event.target.value === "casino"
                          ? "free_rounds"
                          : event.target.value === "virtual"
                          ? "deposit"
                          : "first_deposit",
                    }))
                  }
                  className={inputClassName}
                >
                  {productOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Bonus Type">
                <select
                  value={form.bonusType}
                  onChange={(event) => setForm((current) => ({ ...current, bonusType: event.target.value }))}
                  className={inputClassName}
                >
                  {bonusTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Credit Type">
                <select
                  value={form.creditType}
                  onChange={(event) => setForm((current) => ({ ...current, creditType: event.target.value }))}
                  className={inputClassName}
                >
                  {creditTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Bonus Value">
                <input
                  type="number"
                  value={form.bonusAmount}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, bonusAmount: event.target.value }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Max Amount">
                <input
                  type="number"
                  value={form.maxAmount}
                  onChange={(event) => setForm((current) => ({ ...current, maxAmount: event.target.value }))}
                  className={inputClassName}
                />
              </Field>

              <Field label="Applicable Bet Type">
                <select
                  value={form.applicableBetType}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, applicableBetType: event.target.value }))
                  }
                  className={inputClassName}
                >
                  {betTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Minimum Odds Per Event">
                <input
                  value={form.minimumOddsPerEvent}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      minimumOddsPerEvent: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Minimum Total Odds">
                <input
                  value={form.minimumTotalOdds}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      minimumTotalOdds: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Maximum Winnings">
                <input
                  type="number"
                  value={form.maximumWinning}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      maximumWinning: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Minimum Selection">
                <input
                  type="number"
                  value={form.minimumSelection}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      minimumSelection: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Minimum Stake Amount">
                <input
                  type="number"
                  value={form.minimumEntryAmount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      minimumEntryAmount: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Rollover Count">
                <input
                  type="number"
                  value={form.rolloverCount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      rolloverCount: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Start Date">
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))}
                  className={inputClassName}
                />
              </Field>

              <Field label="End Date">
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))}
                  className={inputClassName}
                />
              </Field>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button type="button" variant="outline" onClick={closeModal} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Submit"}
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

function downloadBonusesCsv(rows: BonusRecord[]) {
  const header = [
    "Name",
    "Value",
    "Product",
    "Bonus Type",
    "Min. Stake",
    "Min. no Events",
    "Min. Odds/Event",
    "Min. Total Odds",
    "Bet Type",
    "Max. Winnings",
    "Status",
  ];

  const body = rows.map((row) => [
    row.name,
    `${row.bonusAmount}${row.creditType === "percentage" ? "%" : ""}`,
    row.product,
    row.bonusType,
    String(row.minimumEntryAmount),
    String(row.minimumSelection),
    row.minimumOddsPerEvent ? row.minimumOddsPerEvent.toFixed(2) : "",
    row.minimumTotalOdds ? row.minimumTotalOdds.toFixed(2) : "",
    row.applicableBetType,
    String(row.maximumWinning),
    row.status === 1 ? "Active" : "Inactive",
  ]);

  const csv = [header, ...body]
    .map((line) =>
      line
        .map((value) => {
          if (value.includes(",") || value.includes("\"") || value.includes("\n")) {
            return `"${value.replace(/"/g, "\"\"")}"`;
          }
          return value;
        })
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "bonus_manager.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

const inputClassName =
  "h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default withAuth(PlayerBonusesPage);
