"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Calendar, Download, Search, X } from "lucide-react";

import { POSTREQUEST } from "@/utils/base_request";
import { periodOptions, rangeForPeriod, type Period } from "../liveReportApi";

type ClientType = "" | "website" | "mobile" | "cashier";

type FilterState = {
  period: Period;
  from: string;
  to: string;
  clientType: ClientType;
};

type PayoutReportRow = {
  id: string;
  agentId: string;
  username: string;
  clientType: string;
  noOfBets: number;
  winnings: number;
  payouts: number;
  balance: number;
};

type Totals = {
  tickets: number;
  winnings: number;
  payouts: number;
  balance: number;
};

function defaultFilters(): FilterState {
  return {
    period: "today",
    ...rangeForPeriod("today", "legacy"),
    clientType: "",
  };
}

function money(value: number) {
  return `NGN ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, any> : {};
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function mapRow(itemValue: unknown, index: number): PayoutReportRow {
  const item = asRecord(itemValue);
  return {
    id: String(item.id ?? item.agent_id ?? item.agentId ?? item.username ?? `payout-${index}`),
    agentId: String(item.agent_id ?? item.agentId ?? item.user_id ?? item.userId ?? item.id ?? ""),
    username: String(item.username ?? item.agentUserName ?? item.agentName ?? "-"),
    clientType: String(item.client_type ?? item.clientType ?? item.channel ?? "-"),
    noOfBets: toNumber(item.no_of_bets ?? item.noOfBets ?? item.totalBets),
    winnings: toNumber(item.winnings ?? item.totalWinnings),
    payouts: toNumber(item.payouts ?? item.totalPayouts),
    balance: toNumber(item.balance),
  };
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function exportRows(rows: PayoutReportRow[]) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = [
    "Username",
    "No of Bets",
    "Total Winning",
    "Total Payout",
    "Pending Payout",
    "Available Balance",
  ];

  const body = rows.map((row) => [
    row.username,
    row.noOfBets,
    money(row.winnings),
    money(row.payouts),
    money(row.winnings - row.payouts),
    money(row.balance),
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "payout_transactions_report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function PayoutTransactionsClient() {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [changedOnly, setChangedOnly] = useState(false);
  const [paging, setPaging] = useState(true);
  const [rows, setRows] = useState<PayoutReportRow[]>([]);
  const [totals, setTotals] = useState<Totals>({ tickets: 0, winnings: 0, payouts: 0, balance: 0 });
  const [loading, setLoading] = useState(false);

  function updatePeriod(period: Period) {
    setFilters((current) => ({ ...current, period, ...rangeForPeriod(period, "legacy") }));
  }

  async function search(page = 1) {
    setLoading(true);
    const payload = {
      period: filters.period,
      from: filters.from,
      to: filters.to,
      client_type: filters.clientType,
    };
    const response = await POSTREQUEST<unknown>(`api/admin/reporting/payout-report?page=${page}`, payload);
    setLoading(false);

    const body = asRecord(response.data);
    if (!response.ok || body.success === false) {
      toast.error(response.error || body.message || "An error occured");
      return;
    }

    const results = asRecord(body.results);
    const rawRows = Array.isArray(results.data) ? results.data : Array.isArray(body.data) ? body.data : [];
    const mapped = rawRows.map(mapRow);
    setRows(mapped);
    setTotals({
      tickets: toNumber(body.totalTicket, mapped.reduce((sum, row) => sum + row.noOfBets, 0)),
      winnings: toNumber(body.totalWinnings, mapped.reduce((sum, row) => sum + row.winnings, 0)),
      payouts: toNumber(body.totalPayouts, mapped.reduce((sum, row) => sum + row.payouts, 0)),
      balance: toNumber(body.totalBalance, mapped.reduce((sum, row) => sum + row.balance, 0)),
    });
  }

  function resetFilter() {
    setFilters(defaultFilters());
    setChangedOnly(false);
    setPaging(true);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void search(1); }}>
          <div className="grid gap-3 md:grid-cols-4">
            <select
              value={filters.period}
              onChange={(event) => updatePeriod(event.target.value as Period)}
              className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <DateInput value={filters.from} onChange={(value) => setFilters((current) => ({ ...current, from: value, period: "date_range" }))} />
            <DateInput value={filters.to} onChange={(value) => setFilters((current) => ({ ...current, to: value, period: "date_range" }))} />
            <select
              value={filters.clientType}
              onChange={(event) => setFilters((current) => ({ ...current, clientType: event.target.value as ClientType }))}
              className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="">Client Type</option>
              <option value="website">Website</option>
              <option value="mobile">Mobile</option>
              <option value="cashier">Cashier</option>
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] md:items-center">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={changedOnly} onChange={(event) => setChangedOnly(event.target.checked)} className="h-4 w-4 rounded border-gray-300 text-brand-500" />
              Show only changed balances
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={paging} onChange={(event) => setPaging(event.target.checked)} className="h-4 w-4 rounded border-gray-300 text-brand-500" />
              Enable Paging
            </label>
            <div />
            <button type="submit" disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-info-500 px-4 text-sm font-medium text-white hover:bg-info-600 disabled:opacity-60">
              <Search size={16} />
              {loading ? "Searching" : "Search"}
            </button>
            <button type="button" onClick={resetFilter} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-gray-300 px-4 text-sm font-medium dark:border-gray-700">
              <X size={16} />
              Clear all filters
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
          <button
            type="button"
            onClick={() => exportRows(rows)}
            className="inline-flex items-center gap-2 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900"
          >
            <Download size={14} />
            Excel export
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {["Username", "No of Bets", "Total Winning", "Total Payout", "Pending Payout", "Available Balance"].map((head) => (
                  <th key={head} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link href={`/network/agent/${row.agentId}`} className="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300">
                      {row.username}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{row.noOfBets.toLocaleString()}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.winnings)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.payouts)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.winnings - row.payouts)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.balance)}</td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                    {loading ? "Loading report" : "No record found"}
                  </td>
                </tr>
              ) : null}
            </tbody>
            <tfoot className="bg-gray-50 font-semibold dark:bg-gray-900">
              <tr>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">Total</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{totals.tickets.toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totals.winnings)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totals.payouts)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totals.winnings - totals.payouts)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totals.balance)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}


// Helper: convert any date string (DD-MM-YYYY or YYYY-MM-DD with optional time) to YYYY-MM-DD
function toInputDate(value: string): string {
  if (!value) return "";
  const datePart = value.split(" ")[0];
  const parts = datePart.split("-");
  if (parts.length !== 3) return "";
  if (parts[0].length === 4) return datePart; // already YYYY-MM-DD
  return `${parts[2]}-${parts[1]}-${parts[0]}`; // DD-MM-YYYY → YYYY-MM-DD
}

function DateInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="relative block">
      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
      <input
        type="date"
        value={toInputDate(value)}
        onChange={(event) => {
          const ymd = event.target.value; // YYYY-MM-DD
          if (!ymd) { onChange(""); return; }
          // Preserve existing time part or use start-of-day default
          const existingTime = value.includes(" ") ? value.split(" ")[1] : "00:00:00";
          // Detect state format from existing value
          const existingDate = value.split(" ")[0];
          const existingParts = existingDate.split("-");
          if (existingParts.length === 3 && existingParts[0].length === 4) {
            // State stores YYYY-MM-DD (possibly with time)
            onChange(value.includes(" ") ? `${ymd} ${existingTime}` : ymd);
          } else {
            // State stores DD-MM-YYYY HH:mm:ss
            const [y, m, d] = ymd.split("-");
            onChange(`${d}-${m}-${y} ${existingTime}`);
          }
        }}
        className="h-10 w-full rounded-md border border-gray-300 pl-9 pr-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}
