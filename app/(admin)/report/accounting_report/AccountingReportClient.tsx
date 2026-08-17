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

type AccountingRow = {
  id: string;
  playerId: string;
  username: string;
  fullName: string;
  channel: Exclude<ClientType, "">;
  totalStake: number;
  totalGain: number;
  companyProfit: number;
  balance: number;
};

type Totals = {
  stake: number;
  winnings: number;
  profit: number;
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

function mapRow(itemValue: unknown, index: number): AccountingRow {
  const item = asRecord(itemValue);
  return {
    id: String(item.id ?? item.user_id ?? item.userId ?? item.username ?? `accounting-${index}`),
    playerId: String(item.user_id ?? item.userId ?? item.playerId ?? item.id ?? ""),
    username: String(item.username ?? "-"),
    fullName: String(item.full_name ?? item.fullName ?? item.name ?? "-"),
    channel: (item.channel ?? item.client_type ?? item.clientType ?? "-") as AccountingRow["channel"],
    totalStake: toNumber(item.total_stake ?? item.totalStake),
    totalGain: toNumber(item.total_gain ?? item.totalGain ?? item.totalWinnings),
    companyProfit: toNumber(item.company_profit ?? item.companyProfit),
    balance: toNumber(item.balance),
  };
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function exportRows(rows: AccountingRow[]) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = [
    "Username",
    "Full Name",
    "Client Type",
    "Total Stake",
    "Total Winnings",
    "Profit",
    "Available Balance",
  ];

  const body = rows.map((row) => [
    row.username,
    row.fullName,
    row.channel,
    money(row.totalStake),
    money(row.totalGain),
    money(row.companyProfit),
    money(row.balance),
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "accounting_report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function AccountingReportClient() {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [changedOnly, setChangedOnly] = useState(false);
  const [paging, setPaging] = useState(true);
  const [rows, setRows] = useState<AccountingRow[]>([]);
  const [totals, setTotals] = useState<Totals>({ stake: 0, winnings: 0, profit: 0, balance: 0 });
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
    const response = await POSTREQUEST<unknown>(`api/admin/reporting/get-accounting-report?page=${page}`, payload);
    setLoading(false);

    const body = asRecord(response.data);
    if (!response.ok || body.success === false) {
      toast.error(response.error || body.message || "An error occured");
      return;
    }

    const bets = asRecord(body.bets);
    const rawRows = Array.isArray(bets.data) ? bets.data : Array.isArray(body.data) ? body.data : [];
    const mapped = rawRows.map(mapRow);

    setRows(mapped);
    setTotals({
      stake: toNumber(body.totalStake, mapped.reduce((sum, row) => sum + row.totalStake, 0)),
      winnings: toNumber(body.totalWinnings, mapped.reduce((sum, row) => sum + row.totalGain, 0)),
      profit: toNumber(body.totalCoProfit, mapped.reduce((sum, row) => sum + row.companyProfit, 0)),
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
            <select value={filters.period} onChange={(event) => updatePeriod(event.target.value as Period)} className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
              {periodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <DateInput value={filters.from} onChange={(value) => setFilters((current) => ({ ...current, from: value, period: "date_range" }))} />
            <DateInput value={filters.to} onChange={(value) => setFilters((current) => ({ ...current, to: value, period: "date_range" }))} />
            <select value={filters.clientType} onChange={(event) => setFilters((current) => ({ ...current, clientType: event.target.value as ClientType }))} className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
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
                {["Username", "Full Name", "Client Type", "Total Stake", "Total Winnings", "Profit", "Available Balance"].map((head) => (
                  <th key={head} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-4 py-3"><Link href={`/player-management/player-info/${row.playerId}`} className="font-medium text-brand-600 dark:text-brand-300">{row.username}</Link></td>
                  <td className="whitespace-nowrap px-4 py-3"><Link href={`/player-management/player-info/${row.playerId}`} className="font-medium text-brand-600 dark:text-brand-300">{row.fullName}</Link></td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{row.channel}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.totalStake)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.totalGain)}</td>
                  <td className={`whitespace-nowrap px-4 py-3 ${row.companyProfit < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{money(row.companyProfit)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.balance)}</td>
                </tr>
              ))}
              {!rows.length ? <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-500">{loading ? "Loading report" : "No record found"}</td></tr> : null}
            </tbody>
            <tfoot className="bg-gray-50 font-semibold dark:bg-gray-900">
              <tr>
                <td colSpan={3} className="px-4 py-3 text-gray-700 dark:text-gray-300">Total</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totals.stake)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totals.winnings)}</td>
                <td className={`px-4 py-3 ${totals.profit < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{money(totals.profit)}</td>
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
