"use client";

import { POSTREQUEST, PUTREQUEST, GETREQUEST } from "@/utils/base_request";
import {
  asRecord,
  clientId,
  emptyPagination,
  paginationFrom,
  toNumber,
  type Pagination,
} from "@/app/(admin)/tickets/components/ticketApiHelpers";

export type PlayerTransactionFilters = {
  startDate: string;
  endDate: string;
  search: string;
};

export type PlayerTransactionRow = {
  id: string;
  date: string;
  transactionId: string;
  type: string;
  operationType: string;
  description: string;
  amount: number;
  balance: number;
  wallet: string;
  status: string;
};

export type PlayerGamingActivityFilters = {
  period: "today" | "yesterday" | "7d" | "30d" | "ytd" | "date_range";
  username: string;
  from: string;
  to: string;
  bet_type: string;
  product_type: string;
  source: string;
  status: string;
  group_by: "day" | "month" | "year";
};

export type PlayerGamingActivityRow = {
  groupValue: string;
  source: string;
  betType: string;
  product: string;
  totalTickets: number;
  turnover: number;
  payout: number;
  ggr: number;
};

export type PlayerGamingActivityTotals = {
  totalTickets: number;
  totalStake: number;
  totalWinnings: number;
};

export type PlayerBettingParametersForm = {
  period: "day" | "night";
  min_withdrawal: string;
  max_withdrawal: string;
  max_payout: string;
  single_odd_length: string;
  combi_odd_length: string;
  live_size_min: string;
  live_size_max: string;
  single_min: string;
  single_max: string;
  combi_min: string;
  combi_max: string;
  size_min: string;
  size_max: string;
  max_time_to_cancel: string;
  daily_cancel_limit: string;
  single_max_winning: string;
  max_duplicate_ticket: string;
  min_bonus_odd: string;
  hold_bets_from: string;
  enable_cashout: number;
  enable_cut_x: number;
  accept_prematch_bets: number;
  accept_live_bets: number;
  accept_system_bet: number;
  accept_split_bet: number;
  client_id: string;
};

function responseFailed(value: unknown) {
  const body = asRecord(value);
  return body.success === false || body.status === false;
}

function responseMessage(value: unknown, fallback: string) {
  const body = asRecord(value);
  return (
    body.message ||
    body.error ||
    asRecord(body.data).message ||
    asRecord(body.data).error ||
    fallback
  );
}

function mapTransaction(value: unknown, index: number): PlayerTransactionRow {
  const row = asRecord(value);
  return {
    id: String(row.id ?? row.transactionId ?? row.transaction_id ?? `transaction-${index}`),
    date: String(row.date ?? row.created_at ?? row.createdAt ?? ""),
    transactionId: String(row.transactionId ?? row.transaction_id ?? row.reference ?? "-"),
    type: String(row.type ?? ""),
    operationType: String(row.operationType ?? row.operation_type ?? row.subject ?? "-"),
    description: String(row.description ?? "-"),
    amount: toNumber(row.amount),
    balance: toNumber(row.balance),
    wallet: String(row.wallet ?? row.wallet_type ?? "-"),
    status: String(row.status ?? ""),
  };
}

function formatApiDate(value: string) {
  if (!value) return "";
  const normalized = value.replace("T", " ");
  return normalized.length === 10 ? `${normalized} 00:00:00` : normalized;
}

export async function fetchPlayerTransactions(
  playerId: string,
  page: number,
  filters: PlayerTransactionFilters
) {
  const params = new URLSearchParams({
    clientId: String(Number(clientId()) || clientId()),
    page: String(page),
    limit: "100",
  });

  if (filters.startDate) params.set("startDate", formatApiDate(filters.startDate));
  if (filters.endDate) params.set("endDate", formatApiDate(filters.endDate));
  if (filters.search) params.set("search", filters.search);

  const response = await GETREQUEST<unknown>(
    `/admin/players/${encodeURIComponent(playerId)}/transactions?${params.toString()}`
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load transactions"));
  }

  const body = asRecord(response.data);
  const rows = (Array.isArray(body.data) ? body.data : []).map(mapTransaction);
  const meta = asRecord(body.meta ?? body.pagination);

  return {
    rows,
    pagination: rows.length
      ? paginationFrom(
          {
            total: meta.total,
            per_page: meta.perPage ?? meta.per_page,
            current_page: meta.page ?? meta.currentPage ?? meta.current_page ?? page,
            last_page: meta.lastPage ?? meta.last_page,
          },
          page,
          rows.length
        )
      : {
          ...emptyPagination,
          current_page: page,
        } satisfies Pagination,
  };
}

export function defaultPlayerGamingActivityFilters(username: string): PlayerGamingActivityFilters {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const value = `${yyyy}-${mm}-${dd}`;

  return {
    period: "today",
    username,
    from: value,
    to: value,
    bet_type: "all",
    product_type: "sports",
    source: "all",
    status: "all",
    group_by: "day",
  };
}

function compactGamingFilters(filters: PlayerGamingActivityFilters) {
  const payload: Record<string, unknown> = {
    username: filters.username,
    from: filters.from,
    to: filters.to,
    bet_type: filters.bet_type,
    product_type: filters.product_type,
    source: filters.source,
    status: filters.status,
    group_by: filters.group_by,
  };

  Object.keys(payload).forEach((key) => {
    const value = payload[key];
    if (value === "" || value === "all" || value === null || value === undefined) {
      delete payload[key];
    }
  });

  return payload;
}

function mapGamingActivityRow(value: unknown): PlayerGamingActivityRow {
  const row = asRecord(value);
  const turnover = toNumber(row.turnover);
  const payout = toNumber(row.payout);
  const ggr = row.ggr === undefined ? turnover - payout : toNumber(row.ggr);

  return {
    groupValue: String(row.period ?? row.date ?? row.source ?? row.betType ?? row.product ?? ""),
    source: String(row.source ?? "-"),
    betType: String(row.betType ?? row.bet_type ?? "-"),
    product: String(row.product ?? row.product_type ?? "-"),
    totalTickets: toNumber(row.totalTickets),
    turnover,
    payout,
    ggr,
  };
}

export async function fetchPlayerGamingActivity(
  playerId: string,
  filters: PlayerGamingActivityFilters,
  page = 1
) {
  const response = await POSTREQUEST<unknown>(
    `/api/admin/player-management/gaming-activity?id=${encodeURIComponent(playerId)}&page=${page}`,
    compactGamingFilters(filters)
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to load gaming activity")
    );
  }

  const body = asRecord(response.data);
  const data = asRecord(body.data ?? body);
  const rowsSource = Array.isArray(data.activity)
    ? data.activity
    : Array.isArray(data.bets)
      ? data.bets
      : Array.isArray(data.data)
        ? data.data
        : [];
  const rows = rowsSource.map(mapGamingActivityRow);

  return {
    rows,
    totals: {
      totalTickets: toNumber(
        data.totalTickets,
        rows.reduce((sum, row) => sum + row.totalTickets, 0)
      ),
      totalStake: toNumber(
        data.turnover ?? data.totalStake,
        rows.reduce((sum, row) => sum + row.turnover, 0)
      ),
      totalWinnings: toNumber(
        data.payout ?? data.totalWinnings,
        rows.reduce((sum, row) => sum + row.payout, 0)
      ),
    } satisfies PlayerGamingActivityTotals,
  };
}

export function defaultPlayerBettingParameters(period: "day" | "night"): PlayerBettingParametersForm {
  return {
    period,
    min_withdrawal: "1000",
    max_withdrawal: "10000000",
    max_payout: "10000000",
    single_odd_length: "1000000",
    combi_odd_length: "10000000",
    live_size_min: "1",
    live_size_max: "40",
    single_min: "100",
    single_max: "1000000",
    combi_min: "100",
    combi_max: "1000000",
    size_min: "0",
    size_max: "50",
    max_time_to_cancel: "300",
    daily_cancel_limit: "",
    single_max_winning: "3000000",
    max_duplicate_ticket: "4",
    min_bonus_odd: "1.18",
    hold_bets_from: "10000",
    enable_cashout: 0,
    enable_cut_x: 0,
    accept_prematch_bets: 1,
    accept_live_bets: 1,
    accept_system_bet: 1,
    accept_split_bet: 1,
    client_id: clientId(),
  };
}

export async function savePlayerBettingParameters(
  playerId: string,
  form: PlayerBettingParametersForm
) {
  const response = await PUTREQUEST<unknown>(
    `/admin/bets/${encodeURIComponent(playerId)}/betting-parameters/save`,
    form
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to save betting parameters")
    );
  }

  return response.data;
}
