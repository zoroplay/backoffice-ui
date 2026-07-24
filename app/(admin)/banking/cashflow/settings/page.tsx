"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";
import {
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "@/components/ui/modal/Modal";
import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";
import { withAuth } from "@/utils/withAuth";

import {
  BankingMetrics,
  BankingPageShell,
  BankingSection,
  money,
} from "../../components/BankingPageShell";

type AnyRecord = Record<string, any>;
type ModalType = "expense-type" | "expense-category" | null;

type ExpenseCategoryRecord = {
  id: string;
  title: string;
  description: string;
};

type ExpenseTypeRecord = {
  id: string;
  title: string;
  categoryId: string;
  categoryTitle: string;
  amount: number;
};

const blankExpenseTypeForm = {
  title: "",
  category_id: "",
  amount: "",
};

const blankExpenseCategoryForm = {
  title: "",
  description: "",
};

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function toNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function successFrom(value: unknown) {
  return asRecord(value).success !== false;
}

function messageFrom(value: unknown, fallback: string) {
  const body = asRecord(value);
  return String(body.message || body.description || body.error || fallback);
}

function recordsFrom(value: unknown) {
  const body = asRecord(value);
  if (Array.isArray(body.data)) return body.data.map(asRecord);
  if (Array.isArray(asRecord(body.data).data)) return asRecord(body.data).data.map(asRecord);
  if (Array.isArray(body.results)) return body.results.map(asRecord);
  if (Array.isArray(value)) return value.map(asRecord);
  return [];
}

function mapExpenseCategory(value: unknown): ExpenseCategoryRecord {
  const row = asRecord(value);
  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
  };
}

function mapExpenseType(value: unknown): ExpenseTypeRecord {
  const row = asRecord(value);
  const category = asRecord(row.category);

  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? ""),
    categoryId: String(row.category_id ?? category.id ?? ""),
    categoryTitle: String(category.title ?? row.categoryTitle ?? row.category_id ?? "-"),
    amount: toNumber(row.amount),
  };
}

function CashflowSettingsPage() {
  const [expenseTypes, setExpenseTypes] = useState<ExpenseTypeRecord[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [expenseTypeForm, setExpenseTypeForm] = useState(blankExpenseTypeForm);
  const [expenseCategoryForm, setExpenseCategoryForm] = useState(blankExpenseCategoryForm);

  const metrics = useMemo(() => {
    const highestLimit = expenseTypes.reduce(
      (current, item) => Math.max(current, item.amount),
      0
    );

    return [
      { label: "Expense Types", value: String(expenseTypes.length), detail: "Configured types" },
      { label: "Categories", value: String(expenseCategories.length), detail: "Expense groups" },
      { label: "Highest Limit", value: money(highestLimit), detail: "Type ceiling" },
      { label: "Workflow", value: "Live", detail: "List and create via Nuxt endpoints" },
    ];
  }, [expenseCategories.length, expenseTypes]);

  async function loadExpenseSettings() {
    setLoading(true);

    try {
      const [categoriesResponse, typesResponse] = await Promise.all([
        GETREQUEST<unknown>("/api/expenses/categories"),
        GETREQUEST<unknown>("/api/expenses/types"),
      ]);

      if (!categoriesResponse.ok || !successFrom(categoriesResponse.data)) {
        throw new Error(
          categoriesResponse.error ||
            messageFrom(categoriesResponse.data, "Unable to fetch expense categories")
        );
      }

      if (!typesResponse.ok || !successFrom(typesResponse.data)) {
        throw new Error(
          typesResponse.error ||
            messageFrom(typesResponse.data, "Unable to fetch expense types")
        );
      }

      setExpenseCategories(recordsFrom(categoriesResponse.data).map(mapExpenseCategory));
      setExpenseTypes(recordsFrom(typesResponse.data).map(mapExpenseType));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load cashflow settings"
      );
      setExpenseCategories([]);
      setExpenseTypes([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadExpenseSettings();
  }, []);

  function closeModal() {
    if (saving) return;
    setModalType(null);
    setExpenseTypeForm(blankExpenseTypeForm);
    setExpenseCategoryForm(blankExpenseCategoryForm);
  }

  async function saveExpenseType() {
    if (!expenseTypeForm.title || !expenseTypeForm.category_id || !expenseTypeForm.amount) {
      toast.error("Title, category, and amount are required");
      return;
    }

    setSaving(true);
    try {
      const response = await POSTREQUEST<unknown>(
        "/api/expenses/types/store",
        expenseTypeForm
      );

      if (!response.ok || !successFrom(response.data)) {
        throw new Error(
          response.error || messageFrom(response.data, "Unable to save expense type")
        );
      }

      toast.success("Expense type added");
      closeModal();
      await loadExpenseSettings();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save expense type"
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveExpenseCategory() {
    if (!expenseCategoryForm.title) {
      toast.error("Category title is required");
      return;
    }

    setSaving(true);
    try {
      const response = await POSTREQUEST<unknown>(
        "/api/expenses/categories/store",
        expenseCategoryForm
      );

      if (!response.ok || !successFrom(response.data)) {
        throw new Error(
          response.error || messageFrom(response.data, "Unable to save category")
        );
      }

      toast.success("Category added");
      closeModal();
      await loadExpenseSettings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save category");
    } finally {
      setSaving(false);
    }
  }

  return (
    <BankingPageShell
      title="Cashflow Settings"
      description="Manage the live expense type and expense category lists used by cashflow expense workflows."
    >
      <section className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          startIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadExpenseSettings()}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </Button>
      </section>

      <BankingMetrics metrics={metrics} />

      <div className="grid gap-6 xl:grid-cols-2">
        <BankingSection
          title="Expense Type"
          description="Live list from /api/expenses/types with the create flow from the Nuxt settings page."
        >
          <div className="mb-4 flex justify-end">
            <Button
              type="button"
              size="sm"
              startIcon={<Plus className="h-4 w-4" />}
              onClick={() => setModalType("expense-type")}
            >
              New Expense Type
            </Button>
          </div>

          <SettingsTable
            columns={["Title", "Category", "Amount", "Action"]}
            loading={loading}
            emptyLabel="No expense types found"
            rows={expenseTypes.map((item) => [
              item.title,
              item.categoryTitle,
              money(item.amount),
              <DisabledAction key={item.id}>Edit</DisabledAction>,
            ])}
          />
        </BankingSection>

        <BankingSection
          title="Expense Category"
          description="Live list from /api/expenses/categories with the create flow from the Nuxt settings page."
        >
          <div className="mb-4 flex justify-end">
            <Button
              type="button"
              size="sm"
              startIcon={<Plus className="h-4 w-4" />}
              onClick={() => setModalType("expense-category")}
            >
              New Expense Category
            </Button>
          </div>

          <SettingsTable
            columns={["Title", "Description", "Action"]}
            loading={loading}
            emptyLabel="No expense categories found"
            rows={expenseCategories.map((item) => [
              item.title,
              item.description || "-",
              <DisabledAction key={item.id}>Edit</DisabledAction>,
            ])}
          />
        </BankingSection>
      </div>

      <Modal isOpen={modalType !== null} onClose={closeModal} size="lg">
        <ModalHeader>
          {modalType === "expense-type" ? "New Expense Type" : "New Expense Category"}
        </ModalHeader>
        <ModalBody className="space-y-5">
          {modalType === "expense-type" ? (
            <>
              <Field label="Title">
                <input
                  value={expenseTypeForm.title}
                  onChange={(event) =>
                    setExpenseTypeForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Category">
                <select
                  value={expenseTypeForm.category_id}
                  onChange={(event) =>
                    setExpenseTypeForm((current) => ({
                      ...current,
                      category_id: event.target.value,
                    }))
                  }
                  className={inputClassName}
                >
                  <option value="">Select category</option>
                  {expenseCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.title}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Amount">
                <input
                  type="number"
                  value={expenseTypeForm.amount}
                  onChange={(event) =>
                    setExpenseTypeForm((current) => ({
                      ...current,
                      amount: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>
            </>
          ) : (
            <>
              <Field label="Title">
                <input
                  value={expenseCategoryForm.title}
                  onChange={(event) =>
                    setExpenseCategoryForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </Field>

              <Field label="Description">
                <textarea
                  rows={4}
                  value={expenseCategoryForm.description}
                  onChange={(event) =>
                    setExpenseCategoryForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className={`${inputClassName} h-auto py-3`}
                />
              </Field>
            </>
          )}
        </ModalBody>
        <ModalFooter>
          <Button type="button" variant="outline" onClick={closeModal} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={saving}
            onClick={() =>
              void (modalType === "expense-type" ? saveExpenseType() : saveExpenseCategory())
            }
          >
            {saving ? "Submitting..." : "Submit"}
          </Button>
        </ModalFooter>
      </Modal>
    </BankingPageShell>
  );
}

function SettingsTable({
  columns,
  rows,
  loading,
  emptyLabel,
}: {
  columns: string[];
  rows: ReactNode[][];
  loading: boolean;
  emptyLabel: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
        <thead className="bg-gray-50 dark:bg-gray-900">
          <tr>
            {columns.map((column, index) => (
              <th
                key={column}
                className={`px-4 py-3 font-semibold text-gray-700 dark:text-gray-200 ${
                  index === columns.length - 1 ? "text-right" : "text-left"
                }`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
          {loading ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
              >
                Loading...
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400"
              >
                {emptyLabel}
              </td>
            </tr>
          ) : (
            rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td
                    key={`${rowIndex}-${cellIndex}`}
                    className={`px-4 py-3 text-gray-700 dark:text-gray-300 ${
                      cellIndex === row.length - 1 ? "text-right" : "text-left"
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function DisabledAction({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      disabled
      className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-400 dark:border-gray-700 dark:text-gray-500"
    >
      {children}
    </button>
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

export default withAuth(CashflowSettingsPage);
