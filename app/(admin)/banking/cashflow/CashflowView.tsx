"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { DateRangeFields } from "@/components/common/DateRangeFields";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { DELETEREQUEST, GETREQUEST, POSTREQUEST } from "@/utils/base_request";

type ApiRecord = Record<string, unknown>;
export type CashflowTab = "cashbooks" | "cash-in" | "cash-out" | "expenses";
type ModalType = "cash-in" | "cash-out" | "expense" | "expense-type" | "expense-category" | null;
type FilterState = {
  branch_id: string;
  status: string;
  date: string;
  start_date: string;
  end_date: string;
};
type MovementFormState = {
  date: string;
  branch_id: string;
  amount: string;
  comment: string;
};
type ExpenseFormState = {
  expense_type_id: string;
  branch_id: string;
  amount: string;
  comment: string;
};
type ExpenseTypeFormState = {
  title: string;
  category_id: string;
  amount: string;
};
type ExpenseCategoryFormState = {
  title: string;
  description: string;
};
type AgentOption = { id: string; name: string };
type SelectOption = { id?: string; value?: string; name?: string; label?: string };
type StateSetter<T> = React.Dispatch<React.SetStateAction<T>>;

const tabs: Array<{ value: CashflowTab | "settings"; label: string; href: string }> = [
  { value: "cashbooks", label: "CashBooks", href: "/banking/cashflow/cash-books" },
  { value: "cash-in", label: "Cash In", href: "/banking/cashflow/cash-in" },
  { value: "cash-out", label: "Cash Out", href: "/banking/cashflow/cash-out" },
  { value: "expenses", label: "Expenses", href: "/banking/cashflow/expenses" },
  { value: "settings", label: "Settings", href: "/banking/cashflow/settings" },
];

const breadcrumbTitle: Record<CashflowTab, string> = {
  cashbooks: "Cash Books",
  "cash-in": "Cash In",
  "cash-out": "Cash Out",
  expenses: "Expenses",
};

const statusOptions = [
  { value: "", label: "All" },
  { value: "1", label: "Approved" },
  { value: "0", label: "Pending" },
];

function clientId() {
  return process.env.NEXT_PUBLIC_CLIENT_ID ?? "";
}

function todayDmy() {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format(new Date())
    .replace(/\//g, "-");
}

function asRecord(value: unknown): ApiRecord {
  return value && typeof value === "object" ? (value as ApiRecord) : {};
}

function recordsFrom(value: unknown): ApiRecord[] {
  const body = asRecord(value);
  const data = body.data;
  if (Array.isArray(data)) return data.map(asRecord);
  const nestedData = asRecord(data).data;
  if (Array.isArray(nestedData)) return nestedData.map(asRecord);
  if (Array.isArray(body.results)) return body.results.map(asRecord);
  if (Array.isArray(value)) return value.map(asRecord);
  return [];
}

function successFrom(value: unknown) {
  const body = asRecord(value);
  return body.success !== false;
}

function messageFrom(value: unknown, fallback: string) {
  const body = asRecord(value);
  return String(body.message || body.error || fallback);
}

function toRenderable(value: unknown): React.ReactNode {
  if (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value ?? "-";
  }

  return String(value);
}

function rowValue(
  row: ApiRecord,
  keys: string[],
  fallback: unknown = "-"
): React.ReactNode {
  for (const key of keys) {
    const value = row[key];
    if (value !== null && value !== undefined && value !== "") {
      return toRenderable(value);
    }
  }

  return toRenderable(fallback);
}

function branchName(row: ApiRecord) {
  const branch = asRecord(row.branch);
  return String(rowValue(branch, ["username", "name", "email"], rowValue(row, ["branch_name", "branchName", "branch_id"], "Not Available")));
}

function statusLabel(value: unknown) {
  const status = String(value ?? "");
  if (status === "1" || status.toLowerCase() === "approved") return "Approved";
  if (status === "2" || status.toLowerCase() === "rejected") return "Rejected";
  return "Pending";
}

function statusClass(value: unknown) {
  const label = statusLabel(value);
  if (label === "Approved") return "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300";
  if (label === "Rejected") return "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300";
  return "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300";
}

function formatDate(value: unknown) {
  if (!value) return "-";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-GB").format(date);
}

function money(value: unknown) {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? `NGN ${amount.toLocaleString()}` : String(value ?? "-");
}

function createBlankMovementForm(): MovementFormState {
  return {
    date: todayDmy(),
    branch_id: "",
    amount: "",
    comment: "",
  };
}

function createBlankExpenseForm(): ExpenseFormState {
  return {
    expense_type_id: "",
    branch_id: "",
    amount: "",
    comment: "",
  };
}

function createBlankExpenseTypeForm(): ExpenseTypeFormState {
  return {
    title: "",
    category_id: "",
    amount: "",
  };
}

function createBlankExpenseCategoryForm(): ExpenseCategoryFormState {
  return {
    title: "",
    description: "",
  };
}

function createBlankFilters(): FilterState {
  return {
    branch_id: "",
    status: "",
    date: todayDmy(),
    start_date: todayDmy(),
    end_date: todayDmy(),
  };
}

export function CashflowView({ activeTab = "cashbooks" }: { activeTab?: CashflowTab }) {
  const [loading, setLoading] = useState(false);
  const [agents, setAgents] = useState<ApiRecord[]>([]);
  const [cashbooks, setCashbooks] = useState<ApiRecord[]>([]);
  const [cashIns, setCashIns] = useState<ApiRecord[]>([]);
  const [cashOuts, setCashOuts] = useState<ApiRecord[]>([]);
  const [expenses, setExpenses] = useState<ApiRecord[]>([]);
  const [expenseTypes, setExpenseTypes] = useState<ApiRecord[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<ApiRecord[]>([]);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [saving, setSaving] = useState(false);
  const [movementForm, setMovementForm] = useState<MovementFormState>(createBlankMovementForm());
  const [expenseForm, setExpenseForm] = useState<ExpenseFormState>(createBlankExpenseForm());
  const [expenseTypeForm, setExpenseTypeForm] = useState<ExpenseTypeFormState>(createBlankExpenseTypeForm());
  const [expenseCategoryForm, setExpenseCategoryForm] = useState<ExpenseCategoryFormState>(createBlankExpenseCategoryForm());
  const [filters, setFilters] = useState<FilterState>(createBlankFilters());

  const agentOptions = useMemo(
    () =>
      agents.map((agent) => ({
        id: String(rowValue(agent, ["id"], "")),
        name: String(rowValue(agent, ["name", "username", "email"], "Unnamed branch")),
      })),
    [agents]
  );

  const loadAgents = useCallback(async () => {
    const response = await POSTREQUEST<unknown>(`/admin/retail/${clientId()}/agents`, {});
    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to fetch branches"));
      return;
    }
    setAgents(recordsFrom(response.data));
  }, []);

  const loadCashbooks = useCallback(async () => {
    const response = await GETREQUEST<unknown>("shop/cashbook/all-shops");
    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to fetch cashbooks"));
      setCashbooks([]);
      return;
    }
    setCashbooks(recordsFrom(response.data));
  }, []);

  const loadCashIn = useCallback(async () => {
    const response = await GETREQUEST<unknown>("/api/cash-in");
    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to fetch cash in"));
      setCashIns([]);
      return;
    }
    setCashIns(recordsFrom(response.data));
  }, []);

  const loadCashOut = useCallback(async () => {
    const response = await GETREQUEST<unknown>("/api/cash-out");
    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to fetch cash out"));
      setCashOuts([]);
      return;
    }
    setCashOuts(recordsFrom(response.data));
  }, []);

  const loadExpenses = useCallback(async () => {
    const response = await GETREQUEST<unknown>("/api/expenses");
    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to fetch expenses"));
      setExpenses([]);
      return;
    }
    setExpenses(recordsFrom(response.data));
  }, []);

  const loadExpenseSettings = useCallback(async () => {
    const [categoriesResponse, typesResponse] = await Promise.all([
      GETREQUEST<unknown>("/api/expenses/categories"),
      GETREQUEST<unknown>("/api/expenses/types"),
    ]);

    if (!categoriesResponse.ok || !successFrom(categoriesResponse.data)) {
      toast.error(categoriesResponse.error || messageFrom(categoriesResponse.data, "Unable to fetch expense categories"));
      setExpenseCategories([]);
    } else {
      setExpenseCategories(recordsFrom(categoriesResponse.data));
    }

    if (!typesResponse.ok || !successFrom(typesResponse.data)) {
      toast.error(typesResponse.error || messageFrom(typesResponse.data, "Unable to fetch expense types"));
      setExpenseTypes([]);
    } else {
      setExpenseTypes(recordsFrom(typesResponse.data));
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadAgents(), loadCashbooks(), loadCashIn(), loadCashOut(), loadExpenses(), loadExpenseSettings()]);
    setLoading(false);
  }, [loadAgents, loadCashbooks, loadCashIn, loadCashOut, loadExpenses, loadExpenseSettings]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  async function saveMovement(kind: "cash-in" | "cash-out") {
    if (!movementForm.branch_id || !movementForm.amount) {
      toast.error("Branch and amount are required");
      return;
    }

    setSaving(true);
    const endpoint = kind === "cash-in" ? "/api/cash-in/store" : "/api/cash-out/store";
    const response = await POSTREQUEST<unknown>(endpoint, movementForm);
    setSaving(false);

    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "An Error occured!"));
      return;
    }

    toast.success(kind === "cash-in" ? "CashIn saved!" : "CashOut saved!");
    closeModal();
    await (kind === "cash-in" ? loadCashIn() : loadCashOut());
  }

  async function saveExpense() {
    if (!expenseForm.expense_type_id || !expenseForm.branch_id || !expenseForm.amount) {
      toast.error("Expense, branch, and amount are required");
      return;
    }

    setSaving(true);
    const response = await POSTREQUEST<unknown>("/api/expenses/store", expenseForm);
    setSaving(false);

    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "An Error occured!"));
      return;
    }

    toast.success("Transaction was successful");
    closeModal();
    await loadExpenses();
  }

  async function saveExpenseCategory() {
    if (!expenseCategoryForm.title) {
      toast.error("Category title is required");
      return;
    }

    setSaving(true);
    const response = await POSTREQUEST<unknown>("/api/expenses/categories/store", expenseCategoryForm);
    setSaving(false);

    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to save category"));
      return;
    }

    toast.success("Expense category saved");
    closeModal();
    await loadExpenseSettings();
  }

  async function saveExpenseType() {
    if (!expenseTypeForm.title || !expenseTypeForm.category_id || !expenseTypeForm.amount) {
      toast.error("Title, category, and amount are required");
      return;
    }

    setSaving(true);
    const response = await POSTREQUEST<unknown>("/api/expenses/types/store", expenseTypeForm);
    setSaving(false);

    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to save expense type"));
      return;
    }

    toast.success("Expense type saved");
    closeModal();
    await loadExpenseSettings();
  }

  async function updateCashIn(id: unknown, status: "approve" | "reject", row: ApiRecord) {
    if (!window.confirm("You will not be able to undo this action")) return;

    setLoading(true);
    const response = await POSTREQUEST<unknown>(`api/cash-in/update/${id}/${status}`, row);
    setLoading(false);

    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to update item"));
      return;
    }

    toast.success("Item has been updated");
    await loadCashIn();
  }

  async function updateExpense(id: unknown, status: "approve" | "reject") {
    if (!window.confirm("You will not be able to undo this action")) return;

    setLoading(true);
    const response = await POSTREQUEST<unknown>(`/api/expenses/update/${id}/${status}`, {});
    setLoading(false);

    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to update expense"));
      return;
    }

    toast.success("Transaction was successful");
    await loadExpenses();
  }

  async function deleteRow(kind: "cash-in" | "cash-out" | "expense", id: unknown) {
    if (!window.confirm("You will not be able to recover this item")) return;

    const endpoints = {
      "cash-in": `/api/cash-in/delete/${id}`,
      "cash-out": `/api/cash-out/delete/${id}`,
      expense: `/api/expenses/delete/${id}`,
    };

    setLoading(true);
    const response = await DELETEREQUEST<unknown>(endpoints[kind]);
    setLoading(false);

    if (!response.ok || !successFrom(response.data)) {
      toast.error(response.error || messageFrom(response.data, "Unable to delete item"));
      return;
    }

    toast.success("Item has been removed");
    if (kind === "cash-in") await loadCashIn();
    if (kind === "cash-out") await loadCashOut();
    if (kind === "expense") await loadExpenses();
  }

  function openMovementModal(kind: "cash-in" | "cash-out") {
    setMovementForm(createBlankMovementForm());
    setModalType(kind);
  }

  function closeModal() {
    setModalType(null);
    setMovementForm(createBlankMovementForm());
    setExpenseForm(createBlankExpenseForm());
    setExpenseTypeForm(createBlankExpenseTypeForm());
    setExpenseCategoryForm(createBlankExpenseCategoryForm());
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle={breadcrumbTitle[activeTab]} />

      <div className="flex justify-end">
        <Button type="button" variant="outline" startIcon={<RefreshCw size={16} />} onClick={() => void refreshAll()} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </Button>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-2 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const selected = activeTab === tab.value;
            return (
              <Link
                key={tab.value}
                href={tab.href}
                className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                  selected
                    ? "bg-brand-500 text-white"
                    : "border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </section>

      {activeTab === "cashbooks" ? (
        <div className="space-y-4">
          <CashbookFilters filters={filters} agents={agentOptions} onChange={setFilters} onApply={() => void loadCashbooks()} />
          <Section title="Cashbooks">
            <Table
              columns={["Date", "Branch", "Normal Sales", "Normal Payout", "Virtual Sales", "Virtual Payout", "Closing Balance", "Status"]}
              rows={cashbooks.map((row) => [
                filters.date,
                rowValue(row, ["username", "name"], branchName(row)),
                money(asRecord(row.report).normal_sales),
                money(asRecord(row.report).normal_payout),
                money(asRecord(row.report).virtual_sales),
                money(asRecord(row.report).virtual_payout),
                money(asRecord(row.report).closing_balance),
                "",
              ])}
              loading={loading}
            />
          </Section>
        </div>
      ) : null}

      {activeTab === "cash-in" ? (
        <div className="space-y-4">
          <MovementToolbar filters={filters} agents={agentOptions} title="Cash In" onChange={setFilters} onAdd={() => openMovementModal("cash-in")} onApply={() => void loadCashIn()} />
          <Section title="Cash In">
            <Table
              columns={["Date", "Branch", "Amount", "Comment", "Status", "Action"]}
              rows={cashIns.map((row) => [
                formatDate(row.created_at),
                branchName(row),
                money(row.amount),
                String(row.comment || "No Comment"),
                <StatusBadge key="status" value={row.status} />,
                <RowActions key="actions" pendingOnly status={row.status} onApprove={() => void updateCashIn(row.id, "approve", row)} onReject={() => void updateCashIn(row.id, "reject", row)} onDelete={() => void deleteRow("cash-in", row.id)} />,
              ])}
              loading={loading}
            />
          </Section>
        </div>
      ) : null}

      {activeTab === "cash-out" ? (
        <div className="space-y-4">
          <MovementToolbar filters={filters} agents={agentOptions} title="Cash Out" onChange={setFilters} onAdd={() => openMovementModal("cash-out")} onApply={() => void loadCashOut()} />
          <Section title="Cash Out">
            <Table
              columns={["Date", "Branch", "Amount", "Comment", "Status", "Action"]}
              rows={cashOuts.map((row) => [
                formatDate(row.created_at),
                branchName(row),
                money(row.amount),
                String(row.comment || "No Comment"),
                <StatusBadge key="status" value={row.status} />,
                <div key="actions" className="flex justify-end gap-2">
                  {String(row.status ?? "0") === "0" ? (
                    <button className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 dark:border-gray-700 dark:text-gray-200" onClick={() => void deleteRow("cash-out", row.id)}>
                      Delete
                    </button>
                  ) : null}
                </div>,
              ])}
              loading={loading}
            />
          </Section>
        </div>
      ) : null}

      {activeTab === "expenses" ? (
        <div className="space-y-4">
          <MovementToolbar filters={filters} agents={agentOptions} title="Expenses" onChange={setFilters} onAdd={() => setModalType("expense")} onApply={() => void loadExpenses()} />
          <Section title="Expenses">
            <Table
              columns={["Expense", "Branch", "Requested By", "Amount", "Status", "Approved By", "Action"]}
              rows={expenses.map((row) => [
                String(rowValue(asRecord(row.expense_type), ["title"], row.expense_type_id)),
                branchName(row),
                String(rowValue(asRecord(row.branch), ["username"], row.branch_id)),
                money(row.amount),
                <StatusBadge key="status" value={row.status} />,
                String(rowValue(asRecord(row.approved_by), ["username"], "-")),
                <RowActions key="actions" pendingOnly status={row.status} onApprove={() => void updateExpense(row.id, "approve")} onReject={() => void updateExpense(row.id, "reject")} onDelete={() => void deleteRow("expense", row.id)} />,
              ])}
              loading={loading}
            />
          </Section>
        </div>
      ) : null}

      <CashflowModal
        modalType={modalType}
        agents={agentOptions}
        expenseTypes={expenseTypes}
        expenseCategories={expenseCategories}
        movementForm={movementForm}
        expenseForm={expenseForm}
        expenseTypeForm={expenseTypeForm}
        expenseCategoryForm={expenseCategoryForm}
        saving={saving}
        onClose={closeModal}
        onMovementChange={setMovementForm}
        onExpenseChange={setExpenseForm}
        onExpenseTypeChange={setExpenseTypeForm}
        onExpenseCategoryChange={setExpenseCategoryForm}
        onSaveMovement={saveMovement}
        onSaveExpense={saveExpense}
        onSaveExpenseType={saveExpenseType}
        onSaveExpenseCategory={saveExpenseCategory}
      />
    </div>
  );
}

function CashbookFilters({
  filters,
  agents,
  onChange,
  onApply,
}: {
  filters: FilterState;
  agents: AgentOption[];
  onChange: StateSetter<FilterState>;
  onApply: () => void;
}) {
  return (
    <FilterShell>
      <SelectField label="Branch" value={filters.branch_id} onChange={(branch_id) => onChange((prev) => ({ ...prev, branch_id }))} options={agents} />
      <TextField label="Date" value={filters.date} onChange={(date) => onChange((prev) => ({ ...prev, date }))} />
      <SelectField label="Status" value={filters.status} onChange={(status) => onChange((prev) => ({ ...prev, status }))} options={statusOptions} />
      <div className="flex items-end">
        <Button type="button" onClick={onApply}>Apply</Button>
      </div>
    </FilterShell>
  );
}

function MovementToolbar({
  filters,
  agents,
  title,
  onChange,
  onAdd,
  onApply,
}: {
  filters: FilterState;
  agents: AgentOption[];
  title: string;
  onChange: StateSetter<FilterState>;
  onAdd: () => void;
  onApply: () => void;
}) {
  return (
    <FilterShell>
      <div className="flex items-end">
        <Button type="button" variant="outline" startIcon={<Plus size={16} />} onClick={onAdd}>Add</Button>
      </div>
      <SelectField label="Branch" value={filters.branch_id} onChange={(branch_id) => onChange((prev) => ({ ...prev, branch_id }))} options={agents} />
      <DateRangeFields
        startValue={filters.start_date}
        endValue={filters.end_date}
        format="dmy-date"
        onChange={({ startValue, endValue }) =>
          onChange((prev) => ({ ...prev, start_date: startValue, end_date: endValue }))
        }
        className="xl:col-span-2"
      />
      <SelectField label="Status" value={filters.status} onChange={(status) => onChange((prev) => ({ ...prev, status }))} options={statusOptions} />
      <div className="flex items-end">
        <Button type="button" onClick={onApply}>Apply {title}</Button>
      </div>
    </FilterShell>
  );
}

function FilterShell({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">{children}</div>
    </section>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
      <Input value={value} onChange={(event) => onChange(event.target.value)} className="mt-2" />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        <option value="">Select ...</option>
        {options.map((option) => {
          const optionValue = String(option.id ?? option.value ?? "");
          return (
            <option key={optionValue || String(option.name ?? option.label)} value={optionValue}>
              {option.name ?? option.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Table({ columns, rows, loading }: { columns: string[]; rows: React.ReactNode[][]; loading: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
        <thead className="bg-gray-50 dark:bg-gray-900">
          <tr>
            {columns.map((column) => (
              <th key={column} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
          {loading ? (
            <tr><td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
          ) : rows.length ? (
            rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr><td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500">No record found</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadge({ value }: { value: unknown }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(value)}`}>{statusLabel(value)}</span>;
}

function RowActions({
  status,
  pendingOnly,
  onApprove,
  onReject,
  onDelete,
}: {
  status: unknown;
  pendingOnly?: boolean;
  onApprove: () => void;
  onReject: () => void;
  onDelete: () => void;
}) {
  const isPending = String(status ?? "0") === "0" || statusLabel(status) === "Pending";
  return (
    <div className="flex justify-end gap-2">
      {!pendingOnly || isPending ? (
        <>
          <button className="rounded-md border border-green-200 px-3 py-1.5 text-xs font-medium text-green-700 dark:border-green-500/30 dark:text-green-300" onClick={onApprove}>Approve</button>
          <button className="rounded-md border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-700 dark:border-amber-500/30 dark:text-amber-300" onClick={onReject}>Reject</button>
        </>
      ) : null}
      <button className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 dark:border-red-500/30 dark:text-red-300" onClick={onDelete}>
        <Trash2 size={14} />
      </button>
    </div>
  );
}

function CashflowModal({
  modalType,
  agents,
  expenseTypes,
  expenseCategories,
  movementForm,
  expenseForm,
  expenseTypeForm,
  expenseCategoryForm,
  saving,
  onClose,
  onMovementChange,
  onExpenseChange,
  onExpenseTypeChange,
  onExpenseCategoryChange,
  onSaveMovement,
  onSaveExpense,
  onSaveExpenseType,
  onSaveExpenseCategory,
}: {
  modalType: ModalType;
  agents: AgentOption[];
  expenseTypes: ApiRecord[];
  expenseCategories: ApiRecord[];
  movementForm: MovementFormState;
  expenseForm: ExpenseFormState;
  expenseTypeForm: ExpenseTypeFormState;
  expenseCategoryForm: ExpenseCategoryFormState;
  saving: boolean;
  onClose: () => void;
  onMovementChange: StateSetter<MovementFormState>;
  onExpenseChange: StateSetter<ExpenseFormState>;
  onExpenseTypeChange: StateSetter<ExpenseTypeFormState>;
  onExpenseCategoryChange: StateSetter<ExpenseCategoryFormState>;
  onSaveMovement: (kind: "cash-in" | "cash-out") => void;
  onSaveExpense: () => void;
  onSaveExpenseType: () => void;
  onSaveExpenseCategory: () => void;
}) {
  const title =
    modalType === "cash-in" ? "New Cash In" :
    modalType === "cash-out" ? "New Cash Out" :
    modalType === "expense" ? "New Expense" :
    modalType === "expense-type" ? "New Expense Type" :
    modalType === "expense-category" ? "New Expense Category" : "";

  return (
    <Modal isOpen={Boolean(modalType)} onClose={onClose} size="lg" closeOnBackdrop={false}>
      <ModalHeader>{title}</ModalHeader>
      <ModalBody>
        {modalType === "cash-in" || modalType === "cash-out" ? (
          <div className="space-y-4">
            <FormInput label="Date" value={movementForm.date} onChange={(date) => onMovementChange((prev) => ({ ...prev, date }))} />
            <FormSelect label="Branch" value={movementForm.branch_id} options={agents} onChange={(branch_id) => onMovementChange((prev) => ({ ...prev, branch_id }))} />
            <FormInput label="Amount" value={movementForm.amount} onChange={(amount) => onMovementChange((prev) => ({ ...prev, amount }))} />
            <FormTextArea label="Comment" value={movementForm.comment} onChange={(comment) => onMovementChange((prev) => ({ ...prev, comment }))} />
          </div>
        ) : null}

        {modalType === "expense" ? (
          <div className="space-y-4">
            <FormSelect
              label="Expense"
              value={expenseForm.expense_type_id}
              options={expenseTypes.map((type) => ({ id: String(type.id ?? ""), name: String(type.title ?? "Untitled") }))}
              onChange={(expense_type_id) => onExpenseChange((prev) => ({ ...prev, expense_type_id }))}
            />
            <FormSelect label="Branch" value={expenseForm.branch_id} options={agents} onChange={(branch_id) => onExpenseChange((prev) => ({ ...prev, branch_id }))} />
            <FormInput label="Amount" value={expenseForm.amount} onChange={(amount) => onExpenseChange((prev) => ({ ...prev, amount }))} />
            <FormTextArea label="Comment" value={expenseForm.comment} onChange={(comment) => onExpenseChange((prev) => ({ ...prev, comment }))} />
          </div>
        ) : null}

        {modalType === "expense-type" ? (
          <div className="space-y-4">
            <FormInput label="Title" value={expenseTypeForm.title} onChange={(title) => onExpenseTypeChange((prev) => ({ ...prev, title }))} />
            <FormSelect
              label="Category"
              value={expenseTypeForm.category_id}
              options={expenseCategories.map((category) => ({ id: String(category.id ?? ""), name: String(category.title ?? "Untitled") }))}
              onChange={(category_id) => onExpenseTypeChange((prev) => ({ ...prev, category_id }))}
            />
            <FormInput label="Amount" value={expenseTypeForm.amount} onChange={(amount) => onExpenseTypeChange((prev) => ({ ...prev, amount }))} />
          </div>
        ) : null}

        {modalType === "expense-category" ? (
          <div className="space-y-4">
            <FormInput label="Title" value={expenseCategoryForm.title} onChange={(title) => onExpenseCategoryChange((prev) => ({ ...prev, title }))} />
            <FormTextArea label="Description" value={expenseCategoryForm.description} onChange={(description) => onExpenseCategoryChange((prev) => ({ ...prev, description }))} />
          </div>
        ) : null}
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button
          type="button"
          disabled={saving}
          onClick={() => {
            if (modalType === "cash-in" || modalType === "cash-out") onSaveMovement(modalType);
            if (modalType === "expense") onSaveExpense();
            if (modalType === "expense-type") onSaveExpenseType();
            if (modalType === "expense-category") onSaveExpenseCategory();
          }}
        >
          {saving ? "Submitting..." : "Submit"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

function FormInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function FormTextArea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <TextArea value={value} onChange={(value) => onChange(value)} rows={3} />
    </div>
  );
}

function FormSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ id: string; name: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        <option value="">Select ...</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>{option.name}</option>
        ))}
      </select>
    </div>
  );
}
