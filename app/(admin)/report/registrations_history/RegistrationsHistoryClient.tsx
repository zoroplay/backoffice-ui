"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Calendar, Download, Search, X } from "lucide-react";

import { POSTREQUEST } from "@/utils/base_request";
import { periodOptions, rangeForPeriod, type Period } from "../liveReportApi";

type GroupBy = "day" | "month" | "state" | "player" | "product" | "client_type";

type FilterState = {
  period: Period;
  state: string;
  productType: string;
  from: string;
  to: string;
  clientType: string;
  deposited: string;
  verified: string;
  groupBy: GroupBy;
};

type RegistrationRow = {
  id: string;
  playerId: string;
  username: string;
  date: string;
  month: string;
  state: string;
  productType: string;
  clientType: string;
  deposited: string;
  verified: string;
  count: number;
  registeredDeposited: number;
  firstDepositors: number;
  totalDeposit: number;
  turnover: number;
  winnings: number;
  awufBonus: number;
  bonus: number;
  total: number;
  average: number;
};

const groupOptions: { value: GroupBy; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "month", label: "Month" },
  { value: "state", label: "State" },
  { value: "player", label: "Player" },
  { value: "product", label: "Product" },
  { value: "client_type", label: "Client Type" },
];

function defaultFilters(): FilterState {
  return {
    period: "today",
    state: "",
    productType: "",
    ...rangeForPeriod("today", "legacy"),
    clientType: "",
    deposited: "",
    verified: "",
    groupBy: "day",
  };
}

function groupLabel(row: RegistrationRow, groupBy: GroupBy) {
  switch (groupBy) {
    case "month":
      return row.month;
    case "state":
      return row.state;
    case "product":
      return row.productType;
    case "client_type":
      return row.clientType;
    case "day":
    default:
      return row.date;
  }
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, any> : {};
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function money(value: number) {
  return `NGN ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function monthLabel(value: string) {
  if (!value) return "-";
  const monthNumber = Number(value);
  if (Number.isInteger(monthNumber) && monthNumber >= 1 && monthNumber <= 12) {
    return new Date(2026, monthNumber - 1, 1).toLocaleString("en", { month: "short" });
  }
  return value;
}

function calcGgr(row: RegistrationRow) {
  return row.turnover - row.winnings;
}

function calcNgr(row: RegistrationRow) {
  return row.turnover - row.winnings - row.awufBonus - row.bonus;
}

function margin(row: RegistrationRow) {
  return row.turnover > 0 ? (calcGgr(row) / row.turnover) * 100 : 0;
}

function mapRegistrationRow(itemValue: unknown, index: number): RegistrationRow {
  const item = asRecord(itemValue);
  const turnover = toNumber(item.turnover);
  const winnings = toNumber(item.winnings);
  const total = toNumber(item.total ?? item.noOfBets ?? item.total_bets);
  return {
    id: String(item.id ?? item.user_id ?? item.userId ?? item.playerId ?? item.username ?? `registration-${index}`),
    playerId: String(item.user_id ?? item.userId ?? item.playerId ?? item.id ?? ""),
    username: String(item.username ?? item.userName ?? "-"),
    date: String(item.date ?? item.day ?? "-"),
    month: String(item.month ?? "-"),
    state: String(item.state ?? "-"),
    productType: String(item.product_type ?? item.productType ?? "-"),
    clientType: String(item.channel ?? item.client_type ?? item.clientType ?? "-"),
    deposited: String(item.deposited ?? "-"),
    verified: String(item.verified ?? "-"),
    count: toNumber(item.total_registered ?? item.totalRegistered ?? item.registrations ?? item.count ?? item.total, 0),
    registeredDeposited: toNumber(item.registered_deposited ?? item.registeredDeposited),
    firstDepositors: toNumber(item.first_depositors ?? item.firstDepositors),
    totalDeposit: toNumber(item.total_deposit ?? item.totalDeposit),
    turnover,
    winnings,
    awufBonus: toNumber(item.awuf_bonus ?? item.awufBonus),
    bonus: toNumber(item.bonus),
    total,
    average: toNumber(item.average, total > 0 ? turnover / total : 0),
  };
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function groupedExportLabel(groupBy: GroupBy) {
  switch (groupBy) {
    case "month":
      return "Month";
    case "state":
      return "State";
    case "client_type":
      return "Client Type";
    case "product":
      return "Product";
    case "day":
    default:
      return "Day";
  }
}

function exportGroupedRows(rows: RegistrationRow[], groupBy: GroupBy) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = [
    groupedExportLabel(groupBy),
    "Registrations",
    "Registered and Deposited",
    "First Depositors",
    "Conversation Ratio",
    "Total Deposit Amount",
    "Turnover",
    "NGR",
    "Bonus Spent",
  ];

  const body = rows.map((row) => [
    groupBy === "month" ? monthLabel(row.month) : groupLabel(row, groupBy),
    row.count,
    row.registeredDeposited,
    row.firstDepositors,
    "0%",
    money(row.totalDeposit),
    money(row.turnover),
    money(calcGgr(row)),
    money(row.bonus),
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "registrations_history_grouped.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function exportPlayerRows(rows: RegistrationRow[]) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = [
    "Username",
    "Total Deposit",
    "# of Bets",
    "Turnover",
    "Avg. Bet Amount",
    "GGR",
    "Margin (%)",
    "NGR",
    "Bonus Spent",
  ];

  const body = rows.map((row) => [
    row.username,
    row.totalDeposit ? money(row.totalDeposit) : "-",
    row.total,
    money(row.turnover),
    money(row.average),
    money(calcGgr(row)),
    `${margin(row).toFixed(2)}%`,
    money(calcNgr(row)),
    money(row.bonus + row.awufBonus),
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "registrations_history_players.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function RegistrationsHistoryClient() {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [paging, setPaging] = useState(true);
  const [activeGroupBy, setActiveGroupBy] = useState<GroupBy>("day");
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [loading, setLoading] = useState(false);

  function updatePeriod(period: Period) {
    setFilters((current) => ({ ...current, period, ...rangeForPeriod(period, "legacy") }));
  }

  async function search(page = 1) {
    setLoading(true);
    const payload = {
      period: filters.period,
      state: filters.state,
      product_type: filters.productType,
      from: filters.from,
      to: filters.to,
      client_type: filters.clientType,
      deposited: filters.deposited,
      verified: filters.verified,
      group_by: filters.groupBy,
    };
    const response = await POSTREQUEST<unknown>(`/api/admin/reporting/login-history?page=${page}`, payload);
    setLoading(false);

    const body = asRecord(response.data);
    if (!response.ok || body.success === false) {
      toast.error(response.error || body.message || "An error occured");
      return;
    }

    const rawRows = Array.isArray(body.data) ? body.data : Array.isArray(body.histories) ? body.histories : [];
    setRows(rawRows.map(mapRegistrationRow));
    setActiveGroupBy(filters.groupBy);
  }

  function resetFilter() {
    setFilters(defaultFilters());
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
            <select value={filters.state} onChange={(event) => setFilters((current) => ({ ...current, state: event.target.value }))} className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
              <option value="">State</option>
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <select value={filters.deposited} onChange={(event) => setFilters((current) => ({ ...current, deposited: event.target.value }))} className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
              <option value="">Deposited / Didn't Deposit</option>
              <option value="yes">Deposited</option>
              <option value="no">Didn't Deposit</option>
            </select>
            <select value={filters.productType} onChange={(event) => setFilters((current) => ({ ...current, productType: event.target.value }))} className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
              <option value="">Product Type</option>
              <option value="sports">Sports</option>
              <option value="casino">Casino</option>
              <option value="games">Games</option>
              <option value="Virtual">Virtual Sport</option>
            </select>
            <select value={filters.clientType} onChange={(event) => setFilters((current) => ({ ...current, clientType: event.target.value }))} className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
              <option value="">Client Type</option>
              <option value="website">Website</option>
              <option value="mobile">Mobile</option>
              <option value="cashier">Cashier</option>
            </select>
            <select value={filters.verified} onChange={(event) => setFilters((current) => ({ ...current, verified: event.target.value }))} className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white">
              <option value="">Email / Mobile Verification</option>
              <option value="email_verified">Email Verified</option>
              <option value="email_not_verified">Email Not Verified</option>
              <option value="mobile_verified">Mobile Phone Verified</option>
              <option value="mobile_not_verified">Mobile Phone Not Verified</option>
            </select>
          </div>

          <div className="space-y-3 rounded-md border border-gray-200 p-3 dark:border-gray-800">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300">Group By</div>
            <div className="flex flex-wrap gap-3">
              {groupOptions.map((option) => (
                <label key={option.value} className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="radio"
                    checked={filters.groupBy === option.value}
                    onChange={() => setFilters((current) => ({ ...current, groupBy: option.value }))}
                    className="h-4 w-4 border-gray-300 text-brand-500"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={paging} onChange={(event) => setPaging(event.target.checked)} className="h-4 w-4 rounded border-gray-300 text-brand-500" />
              Enable Paging
            </label>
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

      {activeGroupBy === "player" ? (
        <PlayerResults rows={rows} loading={loading} />
      ) : (
        <GroupedResults groupBy={activeGroupBy} rows={rows} loading={loading} />
      )}
    </div>
  );
}

function GroupedResults({
  groupBy,
  rows,
  loading,
}: {
  groupBy: GroupBy;
  rows: RegistrationRow[];
  loading: boolean;
}) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
        <button
          type="button"
          onClick={() => exportGroupedRows(rows, groupBy)}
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
              {[
                groupedExportLabel(groupBy),
                "Registrations",
                "Registered and Deposited",
                "First Depositors",
                "Conversation Ratio",
                "Total Deposit Amount",
                "Turnover",
                "NGR",
                "Bonus Spent",
              ].map((head) => (
                <th key={head} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{groupBy === "month" ? monthLabel(row.month) : groupLabel(row, groupBy)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{row.count.toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{row.registeredDeposited.toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{row.firstDepositors.toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">0%</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.totalDeposit)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.turnover)}</td>
                <td className={`px-4 py-3 ${calcNgr(row) < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{money(calcGgr(row))}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.bonus)}</td>
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-500">{loading ? "Loading report" : "No record found"}</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PlayerResults({
  rows,
  loading,
}: {
  rows: RegistrationRow[];
  loading: boolean;
}) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Results</h2>
        <button
          type="button"
          onClick={() => exportPlayerRows(rows)}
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
              {["Username", "Total Deposit", "# of Bets", "Turnover", "Avg. Bet Amount", "GGR", "Margin (%)", "NGR", "Bonus Spent"].map((head) => (
                <th key={head} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300">{head}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="whitespace-nowrap px-4 py-3"><Link href={`/player-management/player-info/${row.playerId}`} className="font-medium text-brand-600 dark:text-brand-300">{row.username}</Link></td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{row.totalDeposit ? money(row.totalDeposit) : "-"}</td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{row.total.toLocaleString()}</td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.turnover)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.average)}</td>
                <td className={`whitespace-nowrap px-4 py-3 ${calcGgr(row) < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{money(calcGgr(row))}</td>
                <td className={`whitespace-nowrap px-4 py-3 ${calcGgr(row) < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{margin(row).toFixed(2)}%</td>
                <td className={`whitespace-nowrap px-4 py-3 ${calcNgr(row) < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{money(calcNgr(row))}</td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.bonus + row.awufBonus)}</td>
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-500">{loading ? "Loading report" : "No record found"}</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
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
