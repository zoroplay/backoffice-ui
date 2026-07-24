"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";
import { withAuth } from "@/utils/withAuth";

import {
  TicketBadge,
  TicketMetrics,
  TicketOpsShell,
  TicketSection,
} from "../components/TicketOpsShell";
import {
  asRecord,
  BetDetailsPanel,
  clientId,
  emptyPagination,
  formatDate,
  money,
  paginationFrom,
  rowValue,
  toNumber,
  type AnyRecord,
  type Pagination,
} from "../components/ticketApiHelpers";
import {
  fetchBetHistoryPage,
  type BetHistorySearchFilter,
} from "../liveTicketsApi";

type Period =
  | "today"
  | "yesterday"
  | "current_week"
  | "last_week"
  | "current_month"
  | "last_month"
  | "last_30_days"
  | "date_range";

type BetsHistoryFilter = {
  period: Period;
  username: string;
  from: string;
  to: string;
  bet_type: string;
  source: string;
  is_booked: number;
  id: string;
  status: string;
  event_type: string;
};

type BetsHistoryRow = {
  id: string;
  betslipId: string;
  shareCode: string;
  betType: string;
  created: string;
  username: string;
  statusCode: number;
  statusDescription: string;
  totalOdd: string;
  stake: number;
  possibleWin: number;
  totalSelections: number;
  source: string;
  cashoutAmount: number;
  raw: AnyRecord;
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function apiDate(date: Date, endOfDay = false) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${
    endOfDay ? "23:59:59" : "00:00:00"
  }`;
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function startOfIsoWeek(date: Date) {
  const copy = new Date(date);
  const day = copy.getDay() || 7;
  copy.setDate(copy.getDate() - day + 1);
  return copy;
}

function defaultFilter(): BetsHistoryFilter {
  const now = new Date();

  return {
    period: "today",
    username: "",
    from: apiDate(now),
    to: apiDate(now, true),
    bet_type: "",
    source: "",
    is_booked: 0,
    id: "",
    status: "",
    event_type: "",
  };
}

function applyPeriod(filter: BetsHistoryFilter, period: Period): BetsHistoryFilter {
  const now = new Date();

  if (period === "date_range") return { ...filter, period };
  if (period === "yesterday") {
    const yesterday = addDays(now, -1);
    return { ...filter, period, from: apiDate(yesterday), to: apiDate(yesterday, true) };
  }
  if (period === "current_week") {
    const start = startOfIsoWeek(now);
    return { ...filter, period, from: apiDate(start), to: apiDate(addDays(start, 6), true) };
  }
  if (period === "last_week") {
    const start = addDays(startOfIsoWeek(now), -7);
    return { ...filter, period, from: apiDate(start), to: apiDate(addDays(start, 6), true) };
  }
  if (period === "current_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { ...filter, period, from: apiDate(start), to: apiDate(end, true) };
  }
  if (period === "last_month") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { ...filter, period, from: apiDate(start), to: apiDate(end, true) };
  }
  if (period === "last_30_days") {
    return { ...filter, period, from: apiDate(addDays(now, -30)), to: apiDate(now, true) };
  }

  return { ...filter, period, from: apiDate(now), to: apiDate(now, true) };
}

function mapBet(value: unknown, index: number): BetsHistoryRow {
  const bet = asRecord(value);

  return {
    id: String(rowValue(bet, ["id", "betId", "betslipId"], `bet-${index}`)),
    betslipId: String(rowValue(bet, ["id", "betslipId", "betslip_id"], "")),
    shareCode: String(rowValue(bet, ["shareCode", "share_code"], "")),
    betType: String(rowValue(bet, ["betType", "bet_type"], "-")),
    created: String(rowValue(bet, ["created", "created_at"], "")),
    username: String(rowValue(bet, ["username"], "-")),
    statusCode: toNumber(rowValue(bet, ["status"], -99)),
    statusDescription: String(rowValue(bet, ["statusDescription", "status_description"], "-")),
    totalOdd: String(rowValue(bet, ["totalOdd", "total_odd", "odds"], "-")),
    stake: toNumber(rowValue(bet, ["stake"])),
    possibleWin: toNumber(rowValue(bet, ["possibleWin", "pot_winnings", "winnings"])),
    totalSelections: toNumber(rowValue(bet, ["totalSelections", "selections_count"])),
    source: String(rowValue(bet, ["source", "channel"], "-")),
    cashoutAmount: toNumber(rowValue(bet, ["cashoutAmount", "cashout_amount"])),
    raw: bet,
  };
}

function winLoss(bet: BetsHistoryRow) {
  if (bet.statusCode === 1) {
    if (bet.possibleWin < bet.stake) return `+${money(bet.stake - bet.possibleWin)}`;
    return `-${money(bet.possibleWin - bet.stake)}`;
  }

  if (bet.statusCode === 4 || bet.statusCode === 5) {
    if (bet.cashoutAmount < bet.stake) return `+${money(bet.stake - bet.cashoutAmount)}`;
    return `-${money(bet.cashoutAmount - bet.stake)}`;
  }

  if (bet.statusCode === 0) {
    return `+${money(bet.stake)}`;
  }

  return "0";
}

function statusTone(code: number) {
  if (code === -1) return "warning" as const;
  if (code === 1) return "success" as const;
  if (code === 4 || code === 5) return "info" as const;
  if (code === 6 || code === 7) return "neutral" as const;
  return "danger" as const;
}

function buildExportCsv(rows: BetsHistoryRow[]) {
  const header = [
    "Betslip ID",
    "Bet Type",
    "Placed on",
    "By",
    "Bet Status",
    "Odds",
    "Stake",
    "Return",
    "Win/Loss",
    "Lost Events",
    "Client Type",
  ];

  const body = rows.map((bet) => [
    bet.betslipId || bet.shareCode,
    bet.betType,
    formatDate(bet.created),
    bet.username,
    bet.statusDescription,
    bet.totalOdd,
    money(bet.stake),
    money(bet.possibleWin),
    winLoss(bet),
    `${bet.totalSelections} Events`,
    bet.source,
  ]);

  return [header, ...body]
    .map((line) =>
      line
        .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\n");
}

function downloadCsv(rows: BetsHistoryRow[]) {
  const csv = buildExportCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sports_tickets.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function BetsHistoryPage() {
  const [filter, setFilter] = useState<BetsHistoryFilter>(() => defaultFilter());
  const [rows, setRows] = useState<BetsHistoryRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [totalTickets, setTotalTickets] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const metrics = useMemo(
    () => [
      {
        label: "No. of Tickets",
        value: Number(totalTickets || 0).toLocaleString(),
        detail: loaded ? "Current filtered count" : "Loading live history",
      },
      {
        label: "Visible Rows",
        value: String(rows.length),
        detail: loaded ? "Current page results" : "Waiting for first load",
      },
      {
        label: "Pending",
        value: String(rows.filter((row) => row.statusCode === -1).length),
        detail: "Tickets still pending settlement",
      },
      {
        label: "Booked / Simulated",
        value: String(rows.filter((row) => row.source.toLowerCase().includes("retail")).length),
        detail: "Visible retail/client-type rows",
      },
    ],
    [loaded, rows, totalTickets]
  );

  async function getResults(page = 1, nextFilter = filter) {
    setLoading(true);
    setLoaded(true);

    try {
      const payload: BetHistorySearchFilter = {
        clientId: clientId(),
        username: nextFilter.username,
        from: nextFilter.from,
        to: nextFilter.to,
        bet_type: nextFilter.bet_type,
        source: nextFilter.source,
        is_booked: nextFilter.is_booked,
        status: nextFilter.status,
        event_type: nextFilter.event_type,
        perPage: 100,
      };

      const ticketId = nextFilter.id.trim();
      if (ticketId) {
        if (Number.isNaN(Number(ticketId))) {
          payload.share_code = ticketId;
        } else {
          payload.id = ticketId;
        }
      }

      const result = await fetchBetHistoryPage(payload, page);
      const mappedRows = result.rows.map(mapBet);

      setRows(mappedRows);
      setExpandedId(null);
      setTotalTickets(result.total);
      setPagination(
        paginationFrom(
          {
            total: result.total,
            per_page: result.perPage,
            current_page: result.currentPage,
            last_page: result.lastPage,
          },
          result.currentPage,
          mappedRows.length
        )
      );
    } catch (error) {
      setRows([]);
      setTotalTickets(0);
      setPagination({ ...emptyPagination, current_page: page });
      toast.error(error instanceof Error ? error.message : "An error occured");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void getResults(1);
  }, []);

  return (
    <TicketOpsShell
      title="Bet History"
      description="Review live sports ticket history using the same filters and betting API route as the Nuxt page, including share-code lookup, status filtering, and paged expandable rows."
    >
      <TicketMetrics metrics={metrics} />

      <TicketSection title="Filters">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void getResults(1);
          }}
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            <select
              value={filter.period}
              onChange={(event) =>
                setFilter((current) => applyPeriod(current, event.target.value as Period))
              }
              className={inputClassName}
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="current_week">Current Week</option>
              <option value="last_week">Last Week</option>
              <option value="current_month">Current Month</option>
              <option value="last_month">Last Month</option>
              <option value="last_30_days">Last 30 Days</option>
              <option value="date_range">Date Range</option>
            </select>
            <input
              value={filter.from}
              onChange={(event) =>
                setFilter((current) => ({
                  ...current,
                  from: event.target.value,
                  period: "date_range",
                }))
              }
              placeholder="YYYY-MM-DD HH:mm:ss"
              className={inputClassName}
            />
            <input
              value={filter.to}
              onChange={(event) =>
                setFilter((current) => ({
                  ...current,
                  to: event.target.value,
                  period: "date_range",
                }))
              }
              placeholder="YYYY-MM-DD HH:mm:ss"
              className={inputClassName}
            />
            <select
              value={filter.source}
              onChange={(event) => setFilter((current) => ({ ...current, source: event.target.value }))}
              className={inputClassName}
            >
              <option value="">Client Type</option>
              <option value="web">Website</option>
              <option value="mobile">Mobile</option>
              <option value="retail">Retail</option>
            </select>
            <select
              value={filter.status}
              onChange={(event) => setFilter((current) => ({ ...current, status: event.target.value }))}
              className={inputClassName}
            >
              <option value="">Status</option>
              <option value="-1">Pending</option>
              <option value="0">Lost</option>
              <option value="1">Won</option>
              <option value="4">Cashout</option>
              <option value="5">Partial Cashout</option>
              <option value="6">Canceled</option>
              <option value="7">Voided</option>
            </select>
            <select
              value={filter.bet_type}
              onChange={(event) => setFilter((current) => ({ ...current, bet_type: event.target.value }))}
              className={inputClassName}
            >
              <option value="">Bet Type</option>
              <option value="single">Single Bet</option>
              <option value="multi">Multiple Bet</option>
              <option value="system">System Bet</option>
              <option value="pool">Pool</option>
              <option value="flex">Flex</option>
              <option value="cut_one">Cut One</option>
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            <select
              value={String(filter.is_booked)}
              onChange={(event) =>
                setFilter((current) => ({
                  ...current,
                  is_booked: Number(event.target.value),
                }))
              }
              className={inputClassName}
            >
              <option value="0">Normal</option>
              <option value="1">Booked</option>
              <option value="2">Simulated</option>
            </select>
            <input
              value={filter.id}
              onChange={(event) => setFilter((current) => ({ ...current, id: event.target.value }))}
              placeholder="Ticket/Betslip ID"
              className={inputClassName}
            />
            <input
              value={filter.username}
              onChange={(event) => setFilter((current) => ({ ...current, username: event.target.value }))}
              placeholder="Username"
              className={inputClassName}
            />
            <select
              value={filter.event_type}
              onChange={(event) =>
                setFilter((current) => ({ ...current, event_type: event.target.value }))
              }
              className={inputClassName}
            >
              <option value="">Event Type</option>
              <option value="prematch">Prematch</option>
              <option value="live">Live</option>
            </select>
            <div className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300">
              No. of Tickets: {Number(totalTickets || 0).toLocaleString()}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="submit" disabled={loading}>
                {loading ? "Searching..." : "Search"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={loading || !rows.length}
                onClick={() => downloadCsv(rows)}
              >
                Export
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const next = defaultFilter();
                  setFilter(next);
                  setRows([]);
                  setPagination(emptyPagination);
                  setTotalTickets(0);
                  setLoaded(false);
                  void getResults(1, next);
                }}
              >
                Clear
              </Button>
            </div>
          </div>
        </form>
      </TicketSection>

      <TicketSection
        title="Sports Tickets"
        description={`Calls GET {bettingAPI}/${clientId()}/admin/bet?page=${pagination.current_page} with the Nuxt bet-history filter contract.`}
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                {[
                  "Betslip ID",
                  "Bet Type",
                  "Placed on",
                  "By",
                  "Bet Status",
                  "Odds",
                  "Stake",
                  "Return",
                  "Win/Loss",
                  "Lost Events",
                  "Client Type",
                ].map((header) => (
                  <th
                    key={header}
                    className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
              {rows.map((bet) => {
                const expanded = expandedId === bet.id;

                return (
                  <Fragment key={bet.id}>
                    <tr>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-brand-600 dark:text-brand-300">
                        <button
                          type="button"
                          onClick={() => setExpandedId((current) => (current === bet.id ? null : bet.id))}
                          className="inline-flex items-center gap-1"
                        >
                          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          {bet.betslipId || bet.shareCode || "-"}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 capitalize text-gray-700 dark:text-gray-300">
                        {bet.betType}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {formatDate(bet.created)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {bet.username}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <TicketBadge tone={statusTone(bet.statusCode)}>
                          {bet.statusDescription}
                        </TicketBadge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {bet.totalOdd}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {money(bet.stake)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {money(bet.possibleWin)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <TicketBadge tone={statusTone(bet.statusCode)}>{winLoss(bet)}</TicketBadge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                        {bet.totalSelections} Events
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 capitalize text-gray-700 dark:text-gray-300">
                        {bet.source}
                      </td>
                    </tr>
                    {expanded ? (
                      <tr>
                        <td colSpan={11} className="bg-gray-50 px-4 py-4 dark:bg-gray-900">
                          <BetDetailsPanel bet={bet.raw} />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}

              {!rows.length ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    {loading ? "Loading ticket history..." : loaded ? "No data" : "Loading live history..."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {rows.length ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600 dark:text-gray-300">
            <span>
              Showing {pagination.from} to {pagination.to} of {pagination.total} entries
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={loading || pagination.current_page <= 1}
                onClick={() => void getResults(pagination.current_page - 1)}
              >
                Prev
              </Button>
              <span className="inline-flex items-center px-2">
                Page {pagination.current_page} of {pagination.last_page ?? 1}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={loading || pagination.current_page >= (pagination.last_page ?? 1)}
                onClick={() => void getResults(pagination.current_page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </TicketSection>
    </TicketOpsShell>
  );
}

const inputClassName =
  "h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

export default withAuth(BetsHistoryPage);
