"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";
import { withAuth } from "@/utils/withAuth";

import {
  BankingMetrics,
  BankingPageShell,
  BankingSection,
  money,
} from "../../components/BankingPageShell";

type AnyRecord = Record<string, any>;

const cashflowTabs = [
  { label: "CashBooks", href: "/banking/cashflow/cash-books" },
  { label: "Cash In", href: "/banking/cashflow/cash-in" },
  { label: "Cash Out", href: "/banking/cashflow/cash-out" },
  { label: "Expenses", href: "/banking/cashflow/expenses" },
  { label: "Deductions", href: "/banking/cashflow/deductions" },
  { label: "Standings", href: "/banking/cashflow/standings" },
  { label: "Settings", href: "/banking/cashflow/settings" },
] as const;

const months = [
  { number: "01", name: "January" },
  { number: "02", name: "February" },
  { number: "03", name: "March" },
  { number: "04", name: "April" },
  { number: "05", name: "May" },
  { number: "06", name: "June" },
  { number: "07", name: "July" },
  { number: "08", name: "August" },
  { number: "09", name: "September" },
  { number: "10", name: "October" },
  { number: "11", name: "November" },
  { number: "12", name: "December" },
] as const;

const years = ["2018", "2017", "2016", "2015", "2014", "2013", "2012", "2011", "2010"] as const;

function clientId() {
  return process.env.NEXT_PUBLIC_CLIENT_ID ?? "";
}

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

function branchName(value: unknown) {
  const branch = asRecord(value);
  const first = String(branch.first_name ?? "").trim();
  const last = String(branch.last_name ?? "").trim();
  const username = String(branch.username ?? branch.name ?? "").trim();
  return [first, last].filter(Boolean).join(" ") || username || "Not Available";
}

function formatPeriod(value: unknown) {
  if (!value) return "-";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-GB").format(date);
}

function DeductionsPage() {
  const [results, setResults] = useState<AnyRecord[]>([]);
  const [agents, setAgents] = useState<AnyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filterData, setFilterData] = useState({
    branch_id: "",
    month: "",
    year: "",
  });
  const [formData, setFormData] = useState({
    branch_id: "",
    month: "",
    year: "",
    amount: "",
    description: "",
  });

  const metrics = useMemo(() => {
    const total = results.reduce((sum, item) => sum + toNumber(item.amount), 0);

    return [
      { label: "Deductions", value: money(total), detail: "Listed amount" },
      { label: "Records", value: String(results.length), detail: "Visible rows" },
      { label: "Branches", value: String(new Set(results.map((item) => branchName(item.branch))).size), detail: "Matched branches" },
      { label: "Workflow", value: "Live", detail: "List, filter, create" },
    ];
  }, [results]);

  async function loadAgents() {
    const response = await POSTREQUEST<unknown>(`/admin/retail/${clientId()}/agents`, {});
    if (!response.ok || !successFrom(response.data)) {
      throw new Error(response.error || messageFrom(response.data, "Unable to fetch branches"));
    }
    setAgents(recordsFrom(response.data));
  }

  async function loadDeductions() {
    const response = await GETREQUEST<unknown>("/api/admin/list/deduction?page=1");
    if (!response.ok || !successFrom(response.data)) {
      throw new Error(response.error || messageFrom(response.data, "Unable to fetch deductions"));
    }
    setResults(recordsFrom(response.data));
  }

  async function refreshAll() {
    setLoading(true);
    try {
      await Promise.all([loadAgents(), loadDeductions()]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load deductions");
      setAgents([]);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshAll();
  }, []);

  async function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await POSTREQUEST<unknown>("/api/admin/filter/deduction", filterData);
      if (!response.ok || !successFrom(response.data)) {
        throw new Error(response.error || messageFrom(response.data, "Unable to filter deductions"));
      }
      setResults(recordsFrom(response.data));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to filter deductions");
    } finally {
      setLoading(false);
    }
  }

  async function saveDeduction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!formData.branch_id || !formData.month || !formData.year || !formData.amount) {
      toast.error("Branch, month, year, and amount are required");
      return;
    }

    setSaving(true);
    try {
      const response = await POSTREQUEST<unknown>("/api/admin/create/deduction", formData);
      if (!response.ok || !successFrom(response.data)) {
        throw new Error(response.error || messageFrom(response.data, "Unable to create deduction"));
      }

      toast.success("Deduction added");
      setFormData({
        branch_id: "",
        month: "",
        year: "",
        amount: "",
        description: "",
      });
      await loadDeductions();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create deduction");
    } finally {
      setSaving(false);
    }
  }

  return (
    <BankingPageShell
      title="Deductions"
      description="Manage the live deductions list, filters, and create form used by the Nuxt cashflow workflow."
    >
      <CashflowNav activeHref="/banking/cashflow/deductions" />
      <BankingMetrics metrics={metrics} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <div className="space-y-6">
          <BankingSection title="Filters">
            <form className="grid gap-4 md:grid-cols-4" onSubmit={applyFilters}>
              <SelectField
                label="Branch"
                value={filterData.branch_id}
                onChange={(value) => setFilterData((current) => ({ ...current, branch_id: value }))}
                options={agents.map((agent) => ({
                  value: String(agent.id ?? ""),
                  label: String(agent.name ?? agent.username ?? agent.email ?? "Unnamed branch"),
                }))}
                emptyLabel="Select ..."
              />
              <SelectField
                label="Month"
                value={filterData.month}
                onChange={(value) => setFilterData((current) => ({ ...current, month: value }))}
                options={months.map((month) => ({ value: month.number, label: month.name }))}
                emptyLabel="Select..."
              />
              <SelectField
                label="Year"
                value={filterData.year}
                onChange={(value) => setFilterData((current) => ({ ...current, year: value }))}
                options={years.map((year) => ({ value: year, label: year }))}
                emptyLabel="Select..."
              />
              <div className="flex items-end">
                <button
                  type="submit"
                  className="h-10 w-full rounded-md bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
                >
                  Apply
                </button>
              </div>
            </form>
          </BankingSection>

          <BankingSection title="Deductions">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    {["Period", "Branch", "Description", "Amount", "Action"].map((column) => (
                      <th
                        key={column}
                        className={`px-4 py-3 font-semibold text-gray-700 dark:text-gray-200 ${
                          column === "Amount" || column === "Action" ? "text-right" : "text-left"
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
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        Loading...
                      </td>
                    </tr>
                  ) : results.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                        No record found
                      </td>
                    </tr>
                  ) : (
                    results.map((result, index) => (
                      <tr key={String(result.id ?? index)}>
                        <td className="px-4 py-3">{formatPeriod(result.created_at)}</td>
                        <td className="px-4 py-3">{branchName(result.branch)}</td>
                        <td className="px-4 py-3">{String(result.description || "No Comment")}</td>
                        <td className="px-4 py-3 text-right">{money(toNumber(result.amount))}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled
                            className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-400 dark:border-gray-700 dark:text-gray-500"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </BankingSection>
        </div>

        <BankingSection title="New Deduction">
          <form className="space-y-4" onSubmit={saveDeduction}>
            <SelectField
              label="Branch"
              value={formData.branch_id}
              onChange={(value) => setFormData((current) => ({ ...current, branch_id: value }))}
              options={agents.map((agent) => ({
                value: String(agent.id ?? ""),
                label: String(agent.name ?? agent.username ?? agent.email ?? "Unnamed branch"),
              }))}
              emptyLabel="Select ..."
            />
            <SelectField
              label="Year"
              value={formData.year}
              onChange={(value) => setFormData((current) => ({ ...current, year: value }))}
              options={years.map((year) => ({ value: year, label: year }))}
            />
            <SelectField
              label="Month"
              value={formData.month}
              onChange={(value) => setFormData((current) => ({ ...current, month: value }))}
              options={months.map((month) => ({ value: month.number, label: month.name }))}
            />
            <TextField
              label="Amount"
              value={formData.amount}
              onChange={(value) => setFormData((current) => ({ ...current, amount: value }))}
              placeholder="Enter amount"
            />
            <TextAreaField
              label="Description"
              value={formData.description}
              onChange={(value) => setFormData((current) => ({ ...current, description: value }))}
              placeholder="Enter something..."
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Submitting..." : "Submit"}
              </button>
            </div>
          </form>
        </BankingSection>
      </div>
    </BankingPageShell>
  );
}

function CashflowNav({ activeHref }: { activeHref: string }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-2 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex flex-wrap gap-2">
        {cashflowTabs.map((tab) => {
          const selected = tab.href === activeHref;
          return (
            <Link
              key={tab.href}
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
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  emptyLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  emptyLabel?: string;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-gray-700 dark:text-gray-200">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClassName}
      >
        {emptyLabel ? <option value="">{emptyLabel}</option> : null}
        {options.map((option) => (
          <option key={`${label}-${option.value}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-gray-700 dark:text-gray-200">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={inputClassName}
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-gray-700 dark:text-gray-200">{label}</span>
      <textarea
        rows={3}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`${inputClassName} h-auto py-3`}
      />
    </label>
  );
}

const inputClassName =
  "h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white";

export default withAuth(DeductionsPage);
