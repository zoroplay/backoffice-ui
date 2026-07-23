"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { toast } from "sonner";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  fetchPlayerBonusReport,
  type PlayerBonusReportFilter,
  type PlayerBonusReportRecord,
} from "../api";

type Option = { value: string; label: string };

const bonusTypeOptions: Option[] = [
  { value: "", label: "Bonus Type" },
  { value: "registration", label: "Registration" },
  { value: "first_deposit", label: "First Deposit" },
  { value: "deposit", label: "Deposit Bonus" },
  { value: "referral", label: "Referral" },
  { value: "cashback", label: "Cashback" },
  { value: "freebet", label: "Freebet" },
  { value: "sharebet", label: "Sharebet" },
];

const transactionTypeOptions: Option[] = [
  { value: "", label: "Transaction Type" },
  { value: "bonus_achieved", label: "Bonus Achieved" },
  { value: "bonus_lost", label: "Bonus Lost" },
  { value: "bonus_redeemed", label: "Bonus Redeemed" },
];

const referralSourceOptions: Option[] = [
  { value: "", label: "Referral Source" },
  { value: "all", label: "All" },
  { value: "other", label: "Other" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "twitter", label: "Twitter" },
  { value: "organic", label: "Organic" },
];

const playerAgentTypeOptions: Option[] = [
  { value: "", label: "Player Agent Type" },
  { value: "all", label: "All" },
  { value: "under_agent", label: "Under Agent" },
  { value: "not_under_agent", label: "Not Under" },
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function defaultFilter(): PlayerBonusReportFilter {
  const today = todayIso();
  return {
    from: today,
    to: today,
    bonusType: "",
    bonusTransactionType: "",
    referralSource: "",
    playerAgentType: "",
  };
}

function money(value: number) {
  return value.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });
}

function displayDate(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function PlayerBonusesReportPage() {
  const [filters, setFilters] = useState<PlayerBonusReportFilter>(defaultFilter);
  const [rows, setRows] = useState<PlayerBonusReportRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const totals = useMemo(
    () =>
      rows.reduce(
        (summary, row) => ({
          totalWon: summary.totalWon + row.amount,
          awarded: summary.awarded + row.amount,
          requirement: summary.requirement + row.wageringRequirement,
          remaining: summary.remaining + row.wageringRequirementRemaining,
          achieved: summary.achieved + row.wageringRequirementAchieved,
        }),
        { totalWon: 0, awarded: 0, requirement: 0, remaining: 0, achieved: 0 }
      ),
    [rows]
  );

  async function loadReport(nextFilters: PlayerBonusReportFilter) {
    setLoading(true);
    try {
      setRows(await fetchPlayerBonusReport(nextFilters));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load player bonus report");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReport(filters);
  }, []);

  function updateFilter<Key extends keyof PlayerBonusReportFilter>(
    key: Key,
    value: PlayerBonusReportFilter[Key]
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function resetFilters() {
    const next = defaultFilter();
    setFilters(next);
    void loadReport(next);
  }

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Player Bonus Report" />

      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void loadReport(filters);
          }}
        >
          <div className="grid gap-3 md:grid-cols-5">
            <Field label="From">
              <input
                type="date"
                value={filters.from}
                onChange={(event) => updateFilter("from", event.target.value)}
                className={inputClassName}
              />
            </Field>

            <Field label="To">
              <input
                type="date"
                value={filters.to}
                onChange={(event) => updateFilter("to", event.target.value)}
                className={inputClassName}
              />
            </Field>

            <Field label="Bonus Type">
              <select
                value={filters.bonusType}
                onChange={(event) => updateFilter("bonusType", event.target.value)}
                className={inputClassName}
              >
                {bonusTypeOptions.map((option) => (
                  <option key={option.value || option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Transaction Type">
              <select
                value={filters.bonusTransactionType}
                onChange={(event) => updateFilter("bonusTransactionType", event.target.value)}
                className={inputClassName}
              >
                {transactionTypeOptions.map((option) => (
                  <option key={option.value || option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Referral Source">
              <select
                value={filters.referralSource}
                onChange={(event) => updateFilter("referralSource", event.target.value)}
                className={inputClassName}
              >
                {referralSourceOptions.map((option) => (
                  <option key={option.value || option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Player Agent Type">
              <select
                value={filters.playerAgentType}
                onChange={(event) => updateFilter("playerAgentType", event.target.value)}
                className={inputClassName}
              >
                {playerAgentTypeOptions.map((option) => (
                  <option key={option.value || option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={loading} startIcon={<Search className="h-4 w-4" />}>
              {loading ? "Searching..." : "Search"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              startIcon={<X className="h-4 w-4" />}
              onClick={resetFilters}
            >
              Clear all filters
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead>
              <tr>
                {[
                  "Username",
                  "Player ID",
                  "Bonus Type",
                  "Total Won",
                  "Date",
                  "Amount Awarded",
                  "Wagering Requirement",
                  "Wagering Requirement Remaining",
                  "Wagering Requirement Achieved",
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
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    Loading report...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No Data Available
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap px-4 py-3">{row.username}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.userId}</td>
                    <td className="whitespace-nowrap px-4 py-3">{row.bonusType}</td>
                    <td className="whitespace-nowrap px-4 py-3">NGN {money(row.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{displayDate(row.created)}</td>
                    <td className="whitespace-nowrap px-4 py-3">NGN {money(row.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      NGN {money(row.wageringRequirement)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      NGN {money(row.wageringRequirementRemaining)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      NGN {money(row.wageringRequirementAchieved)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {rows.length > 0 ? (
              <tfoot className="border-t border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                <tr>
                  <td className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-200" colSpan={3}>
                    Totals
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">NGN {money(totals.totalWon)}</td>
                  <td className="px-4 py-3" />
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">NGN {money(totals.awarded)}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    NGN {money(totals.requirement)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    NGN {money(totals.remaining)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold">
                    NGN {money(totals.achieved)}
                  </td>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </section>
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

const inputClassName =
  "h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default withAuth(PlayerBonusesReportPage);
