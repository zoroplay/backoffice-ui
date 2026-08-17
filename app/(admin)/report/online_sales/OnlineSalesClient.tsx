"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Calendar, Download, Search, X } from "lucide-react";

import { POSTREQUEST } from "@/utils/base_request";
import { periodOptions, rangeForPeriod, type Period } from "../liveReportApi";

type Product = "sports" | "casino" | "games" | "virtual";

type FilterState = {
  period: Period;
  from: string;
  to: string;
  product: Product;
};

type OnlineSaleRow = {
  id: string;
  userId: string;
  username: string;
  noOfBets: number;
  turnover: number;
  winnings: number;
  ggr: number;
  margin: number;
};

type Totals = {
  bets: number;
  turnover: number;
  winnings: number;
  ggr: number;
};

function defaultFilters(): FilterState {
  return {
    period: "today",
    ...rangeForPeriod("today", "legacy"),
    product: "sports",
  };
}

function toApiDate(value: string) {
  const [date] = value.split(" ");
  const [day, month, year] = date.split("-");
  return year && month && day ? `${year}-${month}-${day}` : "";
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

function mapRow(itemValue: unknown, index: number): OnlineSaleRow {
  const item = asRecord(itemValue);
  const turnover = toNumber(item.turnover ?? item.totalStake);
  const winnings = toNumber(item.winnings ?? item.totalWinnings);
  const ggr = toNumber(item.ggr, turnover - winnings);
  const marginValue =
    item.margin !== undefined && item.margin !== null && item.margin !== ""
      ? toNumber(item.margin)
      : turnover > 0
        ? (ggr / turnover) * 100
        : 0;

  return {
    id: String(item.id ?? item.userId ?? item.playerId ?? item.username ?? `online-sale-${index}`),
    userId: String(item.userId ?? item.playerId ?? item.id ?? ""),
    username: String(item.username ?? item.userName ?? "-"),
    noOfBets: toNumber(item.noOfBets ?? item.totalBets ?? item.betCount),
    turnover,
    winnings,
    ggr,
    margin: marginValue,
  };
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function exportRows(rows: OnlineSaleRow[]) {
  if (!rows.length) {
    toast.error("No record found");
    return;
  }

  const header = ["Name", "# of Bets", "Turnover", "Winnings", "GGR", "Margin (%)"];
  const body = rows.map((row) => [
    row.username,
    row.noOfBets,
    money(row.turnover),
    money(row.winnings),
    money(row.ggr),
    `${row.margin.toFixed(2)}%`,
  ]);

  const csv = [header, ...body]
    .map((line) => line.map((value) => escapeCsv(value)).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "online_sales_report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function OnlineSalesClient() {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [paging, setPaging] = useState(true);
  const [rows, setRows] = useState<OnlineSaleRow[]>([]);
  const [totals, setTotals] = useState<Totals>({ bets: 0, turnover: 0, winnings: 0, ggr: 0 });
  const [loading, setLoading] = useState(false);

  const totalMargin = totals.turnover > 0 ? (totals.ggr / totals.turnover) * 100 : 0;

  function updatePeriod(period: Period) {
    setFilters((current) => ({ ...current, period, ...rangeForPeriod(period, "legacy") }));
  }

  async function search() {
    setLoading(true);
    const payload = {
      from: toApiDate(filters.from),
      to: toApiDate(filters.to),
      product: filters.product || "sports",
    };
    const response = await POSTREQUEST<unknown>("/admin/players/online-sales-report", payload);
    setLoading(false);

    const body = asRecord(response.data);
    const responseData = body.data && typeof body.data === "object" && !Array.isArray(body.data) ? body.data : body;

    if (!response.ok || body.success === false) {
      toast.error(response.error || body.message || "An error occured");
      return;
    }

    const resultRows = Array.isArray(responseData.data) ? responseData.data : Array.isArray(body.data) ? body.data : [];
    const total = asRecord(responseData.total);
    const mapped = resultRows.map(mapRow);

    setRows(mapped);
    setTotals({
      bets: toNumber(total.noOfBets, mapped.reduce((sum, row) => sum + row.noOfBets, 0)),
      turnover: toNumber(total.totalStake, mapped.reduce((sum, row) => sum + row.turnover, 0)),
      winnings: toNumber(total.totalWinnings, mapped.reduce((sum, row) => sum + row.winnings, 0)),
      ggr: toNumber(total.ggr, mapped.reduce((sum, row) => sum + row.ggr, 0)),
    });
  }

  function resetFilter() {
    setFilters(defaultFilters());
    setPaging(true);
    setRows([]);
    setTotals({ bets: 0, turnover: 0, winnings: 0, ggr: 0 });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void search(); }}>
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
              value={filters.product}
              onChange={(event) => setFilters((current) => ({ ...current, product: event.target.value as Product }))}
              className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="sports">Sports</option>
              <option value="casino">Casino</option>
              <option value="games">Games</option>
              <option value="virtual">Virtual Sport</option>
            </select>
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
                {["Name", "# of Bets", "Turnover", "Winnings", "GGR", "Margin (%)"].map((head) => (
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
                    <span className="mr-2 text-gray-400">&gt;</span>
                    <Link href={`/network/agent/${row.userId}`} className="font-medium text-brand-600 dark:text-brand-300">
                      {row.username}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{row.noOfBets.toLocaleString()}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.turnover)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{money(row.winnings)}</td>
                  <td className={`whitespace-nowrap px-4 py-3 ${row.ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>
                    {money(row.ggr)}
                  </td>
                  <td className={`whitespace-nowrap px-4 py-3 ${row.ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>
                    {row.margin.toFixed(2)}%
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">
                    {loading ? "Loading report" : "No record found"}
                  </td>
                </tr>
              ) : null}
            </tbody>
            <tfoot className="bg-gray-50 font-semibold dark:bg-gray-900">
              <tr>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">Total</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{totals.bets.toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totals.turnover)}</td>
                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{money(totals.winnings)}</td>
                <td className={`px-4 py-3 ${totals.ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{money(totals.ggr)}</td>
                <td className={`px-4 py-3 ${totals.ggr < 0 ? "text-red-600 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{totalMargin.toFixed(2)}%</td>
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
