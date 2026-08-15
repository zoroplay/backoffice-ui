"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import {
  Ban,
  Check,
  ChevronDown,
  ChevronRight,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import type { Agency } from "@/app/(admin)/network/agency-list/columns";
import EditTicketModal from "@/app/(admin)/tickets/components/EditTicketModal";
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
} from "@/app/(admin)/tickets/components/ticketApiHelpers";
import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";
import { useAuth } from "@/context/AuthContext";
import { PermissionName } from "@/utils/rbac";

type Period =
  | "today"
  | "yesterday"
  | "current_week"
  | "last_week"
  | "current_month"
  | "last_month"
  | "last_30_days"
  | "date_range";

type AgentBetHistoryFilter = {
  period: Period;
  username: string;
  from: string;
  to: string;
  bet_type: string;
  event_type: string;
  sport: string;
  league: string;
  market: string;
  state: string;
  group_type: string;
  amount_range: string;
  status: string;
};

type AgentBetHistoryRow = {
  id: string;
  betslipId: string;
  betCategory: string;
  betCategoryDesc: string;
  eventType: string;
  created: string;
  userId: string;
  username: string;
  statusCode: number;
  statusDescription: string;
  totalOdd: string;
  stake: number;
  winnings: number;
  sports: string;
  tournaments: string;
  events: string;
  markets: string;
  totalSelections: number;
  source: string;
  bonus: number;
  settledAt: string;
  cashoutAmount: number;
  raw: AnyRecord;
};

type TicketEditSeed = {
  id: string;
  stake?: number | string;
  totalOdd?: string;
  odds?: number | string;
  bonus?: number | string;
  possibleWin?: number | string;
  winnings?: number | string;
  pot_winnings?: number | string;
};

interface BetHistoryTabProps {
  agentId: string;
  agent: Agency;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function agentDate(date: Date, endOfDay = false) {
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${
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

function defaultFilter(): AgentBetHistoryFilter {
  const now = new Date();
  return {
    period: "today",
    username: "",
    from: agentDate(now),
    to: agentDate(now, true),
    bet_type: "",
    event_type: "",
    sport: "",
    league: "",
    market: "",
    state: "",
    group_type: "",
    amount_range: "",
    status: "settled",
  };
}

function applyPeriod(
  filter: AgentBetHistoryFilter,
  period: Period
): AgentBetHistoryFilter {
  const now = new Date();

  if (period === "date_range") return { ...filter, period };
  if (period === "yesterday") {
    const yesterday = addDays(now, -1);
    return {
      ...filter,
      period,
      from: agentDate(yesterday),
      to: agentDate(yesterday, true),
    };
  }
  if (period === "current_week") {
    const start = startOfIsoWeek(now);
    return {
      ...filter,
      period,
      from: agentDate(start),
      to: agentDate(addDays(start, 6), true),
    };
  }
  if (period === "last_week") {
    const start = addDays(startOfIsoWeek(now), -7);
    return {
      ...filter,
      period,
      from: agentDate(start),
      to: agentDate(addDays(start, 6), true),
    };
  }
  if (period === "current_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { ...filter, period, from: agentDate(start), to: agentDate(end, true) };
  }
  if (period === "last_month") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return { ...filter, period, from: agentDate(start), to: agentDate(end, true) };
  }
  if (period === "last_30_days") {
    return {
      ...filter,
      period,
      from: agentDate(addDays(now, -30)),
      to: agentDate(now, true),
    };
  }

  return { ...filter, period, from: agentDate(now), to: agentDate(now, true) };
}

function toApiDateTime(value: string) {
  const match = value.match(
    /^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (!match) return value;

  const [, day, month, year, hour, minute] = match;
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

function mapBet(value: unknown, index: number): AgentBetHistoryRow {
  const bet = asRecord(value);
  const betCategory = String(rowValue(bet, ["betCategory", "bet_category"]));
  const statusCode = toNumber(rowValue(bet, ["status", "statusCode"], -99));

  return {
    id: String(rowValue(bet, ["id", "betId"], `agent-bet-history-${index}`)),
    betslipId: String(rowValue(bet, ["betslipId", "betslip_id"])),
    betCategory,
    betCategoryDesc: String(
      rowValue(bet, ["betCategoryDesc", "bet_type"], betCategory)
    ),
    eventType: String(rowValue(bet, ["eventType", "event_type"])),
    created: String(rowValue(bet, ["created", "created_at"], "")),
    userId: String(rowValue(bet, ["userId", "user_id"], "")),
    username: String(rowValue(bet, ["username"], "-")),
    statusCode,
    statusDescription: String(
      rowValue(bet, ["statusDescription", "status_description"], "-")
    ),
    totalOdd: String(
      betCategory === "Combo"
        ? `${rowValue(bet, ["minOdds"], "-")}/${rowValue(bet, ["totalOdd", "total_odd"], "-")}`
        : rowValue(bet, ["totalOdd", "total_odd", "odds"], "-")
    ),
    stake: toNumber(bet.stake),
    winnings: toNumber(bet.winnings ?? bet.possibleWin ?? bet.pot_winnings),
    sports: String(rowValue(bet, ["sports", "sport"])),
    tournaments: String(rowValue(bet, ["tournaments", "league"])),
    events: String(rowValue(bet, ["events", "event"])),
    markets: String(rowValue(bet, ["markets", "market"])),
    totalSelections: toNumber(bet.totalSelections ?? bet.selections_count),
    source: String(rowValue(bet, ["source", "channel"])),
    bonus: toNumber(bet.bonus),
    settledAt: String(rowValue(bet, ["settled_at", "settledAt"], "")),
    cashoutAmount: toNumber(bet.cashoutAmount ?? bet.cashout_amount),
    raw: bet,
  };
}

function toEditTicketSeed(bet: AgentBetHistoryRow): TicketEditSeed {
  return {
    id: bet.id,
    stake: bet.raw.stake ?? bet.stake,
    totalOdd: String(bet.raw.totalOdd ?? bet.raw.total_odd ?? bet.totalOdd),
    odds: bet.raw.odds,
    bonus: bet.raw.bonus ?? bet.bonus,
    possibleWin: bet.raw.possibleWin ?? bet.raw.pot_winnings ?? bet.winnings,
    winnings: bet.raw.winnings ?? bet.winnings,
    pot_winnings: bet.raw.pot_winnings ?? bet.winnings,
  };
}

function winLoss(bet: AgentBetHistoryRow) {
  if (bet.statusCode === 1 || bet.statusCode === 4) {
    const value = bet.winnings - bet.stake;
    return `-${money(value.toFixed(2))}`;
  }

  if (bet.statusCode === 2) {
    return money(bet.stake);
  }

  return "0";
}

function statusTone(code: number) {
  if (code === 1) return "text-emerald-600 dark:text-emerald-400";
  if (code === 3) return "text-slate-600 dark:text-slate-300";
  if (code === 4 || code === 5) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

export default function BetHistoryTab({ agentId, agent }: BetHistoryTabProps) {
  const { can } = useAuth();
  const [filter, setFilter] = useState<AgentBetHistoryFilter>(() => defaultFilter());
  const [rows, setRows] = useState<AgentBetHistoryRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>(emptyPagination);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [totalTickets, setTotalTickets] = useState(0);
  const [amountPlayed, setAmountPlayed] = useState(0);
  const [paging, setPaging] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [editingTicket, setEditingTicket] = useState<TicketEditSeed | null>(null);

  const canAct = (permission: string) => can(permission);

  async function getResults(page = 1, nextFilter = filter) {
    setLoading(true);
    const payload = {
      ...nextFilter,
      from: toApiDateTime(nextFilter.from),
      to: toApiDateTime(nextFilter.to),
    };

    const response = await POSTREQUEST<any>(
      `/admin/retail/${clientId()}/agent/${agentId}/bet-list?page=${page}&limit=100`,
      payload
    );
    setLoading(false);

    const body = asRecord(response.data);
    const data = asRecord(body.data);
    if (!response.ok || body.success === false) {
      toast.error(response.error || body.message || "An error occured");
      return;
    }

    const tickets = Array.isArray(data.tickets) ? data.tickets : [];
    const mappedRows = tickets.map(mapBet);
    const meta = asRecord(data.meta);

    setRows(mappedRows);
    setTotalTickets(toNumber(data.totalSalesNo, mappedRows.length));
    setAmountPlayed(toNumber(data.totalSales));
    setPagination(
      paginationFrom(
        {
          total: meta.total,
          per_page: 100,
          current_page: page,
          last_page: meta.lastPage,
          from: mappedRows.length ? (page - 1) * 100 + 1 : 0,
          to: mappedRows.length ? (page - 1) * 100 + mappedRows.length : 0,
        },
        page,
        mappedRows.length
      )
    );
  }

  async function updateTicket(id: string, status: "lost" | "void" | "won") {
    if (!window.confirm("Are you sure?")) return;

    setUpdatingId(id);
    const response = await POSTREQUEST<any>(`/bets/update-bet/${clientId()}`, {
      betId: id,
      status,
      entityType: "bet",
    });
    setUpdatingId(null);

    const body = asRecord(response.data);
    if (!response.ok || body.success === false) {
      toast.error(response.error || body.message || "An error occured");
      return;
    }

    toast.success(body.message || "Ticket updated");
    await getResults(pagination.current_page);
  }

  async function deleteTicket(id: string) {
    if (!window.confirm("You will not be able to recover this item")) return;

    setUpdatingId(id);
    const response = await GETREQUEST<any>(`api/admin/sport/delete/${id}`);
    setUpdatingId(null);

    const body = asRecord(response.data);
    if (!response.ok || body.success === false) {
      toast.error(response.error || body.message || "An error occured");
      return;
    }

    toast.success(body.message || "Item has been removed");
    setRows((current) => current.filter((row) => row.id !== id));
  }

  function updateFilter<K extends keyof AgentBetHistoryFilter>(
    key: K,
    value: AgentBetHistoryFilter[K]
  ) {
    setFilter((current) => ({ ...current, [key]: value }));
  }

  function resetFilter() {
    setFilter(defaultFilter());
    setRows([]);
    setPagination(emptyPagination);
    setTotalTickets(0);
    setAmountPlayed(0);
    setPaging(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
        <span>Agent bet history for</span>
        <span className="font-medium text-gray-700 dark:text-gray-200">
          {agent.username || agent.name || agentId}
        </span>
      </div>

      <form
        className="space-y-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950"
        onSubmit={(event) => {
          event.preventDefault();
          void getResults(1);
        }}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <select
            value={filter.period}
            onChange={(event) =>
              setFilter((current) => applyPeriod(current, event.target.value as Period))
            }
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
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
          <input type="date" value={filter.from ? filter.from.split(" ")[0].split("-").reverse().join("-") : ""} onChange={(event) => updateFilter("from", event.target.value ? `${event.target.value.split("-").reverse().join("-")} 00:00:00` : "")}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <input type="date" value={filter.to ? filter.to.split(" ")[0].split("-").reverse().join("-") : ""} onChange={(event) => updateFilter("to", event.target.value ? `${event.target.value.split("-").reverse().join("-")} 23:59:59` : "")}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <select
            value={filter.bet_type}
            onChange={(event) => updateFilter("bet_type", event.target.value)}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">Bet Type</option>
            <option value="single">Single Bet</option>
            <option value="multiple">Combo Bet</option>
          </select>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <select
            value={filter.event_type}
            onChange={(event) => updateFilter("event_type", event.target.value)}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">Pre Match/Live</option>
            <option value="pre_match">Pre-Match</option>
            <option value="live">Live</option>
          </select>
          <select
            value={filter.sport}
            onChange={(event) => updateFilter("sport", event.target.value)}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">Sport</option>
          </select>
          <select
            value={filter.league}
            onChange={(event) => updateFilter("league", event.target.value)}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">League</option>
          </select>
          <select
            value={filter.market}
            onChange={(event) => updateFilter("market", event.target.value)}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">Markets</option>
          </select>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <input
            value={filter.username}
            onChange={(event) => updateFilter("username", event.target.value)}
            placeholder="Username"
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <select
            value={filter.group_type}
            onChange={(event) => updateFilter("group_type", event.target.value)}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="">Stake/Winnings</option>
            <option value="stake">Stake</option>
            <option value="pot_winnings">Winnings</option>
          </select>
          <input
            value={filter.amount_range}
            onChange={(event) => updateFilter("amount_range", event.target.value)}
            placeholder="=> 1000"
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
          <select
            value={filter.status}
            onChange={(event) => updateFilter("status", event.target.value)}
            className="h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            <option value="settled">Status</option>
            <option value="2">Lost</option>
            <option value="1">Won</option>
            <option value="3">Cancelled</option>
            <option value="4">CUT1 (stake)</option>
            <option value="5">CUT1 (5%)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700 dark:text-gray-300">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={paging}
              onChange={(event) => setPaging(event.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            Enable Paging
          </label>
          <span>No. of Tickets: {totalTickets.toLocaleString()}</span>
          <span>Amount Played: {money(amountPlayed)}</span>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-brand-500 px-4 font-medium text-white hover:bg-brand-600 disabled:opacity-50"
          >
            <Search size={16} />
            Search
          </button>
          <button
            type="button"
            onClick={resetFilter}
            className="h-10 rounded-md border border-gray-300 px-4 font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
          >
            Clear all filters
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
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
                "Sport",
                "League",
                "Event",
                "Market",
                "Lost Events",
                "Client Type",
                "Bonus",
                "Bet Settled Date & Time",
                "Actions",
              ].map((head) => (
                <th
                  key={head}
                  className="whitespace-nowrap px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
            {rows.map((bet) => (
              <Fragment key={bet.id}>
                <tr>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-brand-600 dark:text-brand-300">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((current) => (current === bet.id ? null : bet.id))
                      }
                      className="inline-flex items-center gap-1"
                    >
                      {expandedId === bet.id ? (
                        <ChevronDown size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )}
                      {bet.betslipId}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.betCategoryDesc} (
                    {bet.eventType === "pre" || bet.eventType === "prematch" ? "P" : "L"})
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {formatDate(bet.created)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-brand-600 dark:text-brand-300">
                    {bet.userId ? (
                      <Link href={`/player-management/player-info/${bet.userId}`}>
                        {bet.username}
                      </Link>
                    ) : (
                      bet.username
                    )}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 font-medium ${statusTone(
                      bet.statusCode
                    )}`}
                  >
                    {bet.statusDescription}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.totalOdd}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(bet.stake)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(bet.winnings)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-3 font-medium ${statusTone(
                      bet.statusCode
                    )}`}
                  >
                    {winLoss(bet)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.sports}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.tournaments}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.events}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.markets}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.totalSelections} Events
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.source}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {money(bet.bonus)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">
                    {bet.settledAt || "-"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {canAct(PermissionName.EDIT_TICKET) ? (
                        <button
                          type="button"
                          onClick={() => setEditingTicket(toEditTicketSeed(bet))}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-info-500 text-white"
                        >
                          <Pencil size={14} />
                        </button>
                      ) : null}
                      {canAct(PermissionName.DELETE_TICKET) ? (
                        <button
                          type="button"
                          disabled={updatingId === bet.id}
                          onClick={() => void deleteTicket(bet.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-rose-600 text-white disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      ) : null}
                      {canAct(PermissionName.CANCEL_TICKET) && bet.statusCode !== 2 ? (
                        <button
                          type="button"
                          disabled={updatingId === bet.id}
                          onClick={() => void updateTicket(bet.id, "lost")}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-rose-600 text-white disabled:opacity-50"
                        >
                          <X size={14} />
                        </button>
                      ) : null}
                      {canAct(PermissionName.VOID_TICKET) && bet.statusCode !== 3 ? (
                        <button
                          type="button"
                          disabled={updatingId === bet.id}
                          onClick={() => void updateTicket(bet.id, "void")}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-rose-700 text-white disabled:opacity-50"
                        >
                          <Ban size={14} />
                        </button>
                      ) : null}
                      {canAct(PermissionName.MARK_AS_WON) &&
                      bet.statusCode !== 1 &&
                      bet.statusCode !== 5 ? (
                        <button
                          type="button"
                          disabled={updatingId === bet.id}
                          onClick={() => void updateTicket(bet.id, "won")}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-emerald-600 text-white disabled:opacity-50"
                        >
                          <Check size={14} />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
                {expandedId === bet.id ? (
                  <tr>
                    <td colSpan={18} className="bg-gray-50 px-4 py-4 dark:bg-gray-900">
                      <BetDetailsPanel bet={bet.raw} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={18} className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  {loading ? "Loading bet history" : "No record found"}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>

        {paging ? (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 px-5 py-4 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
            <span>
              Showing{" "}
              {pagination.total
                ? `${pagination.from} to ${pagination.to} of ${pagination.total}`
                : rows.length}{" "}
              entries
            </span>
            <button
              type="button"
              disabled={pagination.current_page <= 1 || loading}
              onClick={() => void getResults(pagination.current_page - 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 disabled:opacity-40 dark:border-gray-700"
            >
              Previous
            </button>
            <span>
              Page {pagination.current_page} of {pagination.last_page ?? 1}
            </span>
            <button
              type="button"
              disabled={
                pagination.current_page >= (pagination.last_page ?? 1) || loading
              }
              onClick={() => void getResults(pagination.current_page + 1)}
              className="rounded-md border border-gray-300 px-3 py-1.5 disabled:opacity-40 dark:border-gray-700"
            >
              Next
            </button>
          </div>
        ) : null}
      </div>

      <EditTicketModal
        ticket={editingTicket}
        onClose={() => setEditingTicket(null)}
        onSaved={() => getResults(pagination.current_page)}
      />
    </div>
  );
}
