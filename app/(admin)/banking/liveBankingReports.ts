"use client";

import {
  asRecord,
  clientId,
  emptyPagination,
  toNumber,
  type AnyRecord,
  type Pagination,
} from "@/app/(admin)/tickets/components/ticketApiHelpers";
import { rangeForPeriod, type Period } from "@/app/(admin)/report/liveReportApi";
import { GETREQUEST, POSTREQUEST, PUTREQUEST } from "@/utils/base_request";

export type DepositWithdrawalFilter = {
  period: Period;
  from: string;
  to: string;
  status: string;
  paymentMethod: string;
  username: string;
  transactionId: string;
};

export type PaymentMethodOption = {
  value: string;
  label: string;
};

export type WithdrawalRecord = {
  id: string;
  created: string;
  userId: string;
  username: string;
  amount: number;
  accountNumber: string;
  accountName: string;
  bankName: string;
  updatedBy: string;
  status: number;
  raw: AnyRecord;
};

export type DepositRecord = {
  id: string;
  createdAt: string;
  updatedAt: string;
  transactionNo: string;
  paymentMethod: string;
  userId: string;
  username: string;
  amount: number;
  status: number;
  clientType: string;
  raw: AnyRecord;
};

export type PaginatedBankingResult<T> = {
  rows: T[];
  totalAmount: number;
  pagination: Pagination;
};

export type RetailCashFilter = {
  period: Period;
  from: string;
  to: string;
};

export type CashbookRow = {
  agentId: string;
  agentUsername: string;
  onlineSales: number;
  totalOnlineSales: number;
  onlineWithdrawal: number;
  totalOnlineWithdrawal: number;
  availableBalance: number;
  raw: AnyRecord;
};

export function defaultDepositWithdrawalFilter(): DepositWithdrawalFilter {
  return {
    period: "today",
    ...rangeForPeriod("today", "legacy"),
    status: "",
    paymentMethod: "",
    username: "",
    transactionId: "",
  };
}

export function defaultRetailCashFilter(): RetailCashFilter {
  const today = new Date();
  const dd = String(today.getDate()).padStart(2, "0");
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const yyyy = today.getFullYear();

  return {
    period: "today",
    from: `${dd}-${mm}-${yyyy}`,
    to: `${dd}-${mm}-${yyyy}`,
  };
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
  const nestedData = asRecord(body.data).data;
  if (Array.isArray(body.data)) return body.data.map(asRecord);
  if (Array.isArray(nestedData)) return nestedData.map(asRecord);
  if (Array.isArray(body.rows)) return body.rows.map(asRecord);
  if (Array.isArray(value)) return value.map(asRecord);
  return [];
}

function paymentMethodLabel(value: unknown) {
  if (typeof value === "string") return value;
  const record = asRecord(value);
  return String(
    record.name ??
      record.provider ??
      record.title ??
      record.value ??
      record.channel ??
      ""
  ).trim();
}

function normalizePagination(
  value: unknown,
  page: number,
  count: number,
  fallbackPerPage = 100
): Pagination {
  const record = asRecord(value);
  const perPage = toNumber(
    record.per_page ?? record.perPage ?? record.limit,
    fallbackPerPage || count || emptyPagination.per_page
  );
  const total = toNumber(record.total ?? record.count, count);
  const currentPage = toNumber(record.current_page ?? record.currentPage ?? record.page, page);
  const lastPage = toNumber(
    record.last_page ?? record.lastPage,
    perPage ? Math.max(1, Math.ceil(total / Math.max(perPage, 1))) : 1
  );

  return {
    total,
    per_page: perPage,
    from: total ? (currentPage - 1) * perPage + 1 : 0,
    to: total ? Math.min(currentPage * perPage, total) : 0,
    current_page: currentPage,
    last_page: lastPage,
  };
}

function apiDateTimeFromLegacy(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(
    /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}))?(?::(\d{2}))?(?::(\d{2}))?$/
  );

  if (match) {
    const [, day, month, year, hour = "00", minute = "00", second = "00"] = match;
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;

  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const dd = String(parsed.getDate()).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const mi = String(parsed.getMinutes()).padStart(2, "0");
  const ss = String(parsed.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}

function mapWithdrawal(record: AnyRecord): WithdrawalRecord {
  return {
    id: String(record.id ?? record.withdrawalId ?? ""),
    created: String(record.created ?? record.created_at ?? ""),
    userId: String(record.userId ?? record.user_id ?? ""),
    username: String(record.username ?? ""),
    amount: toNumber(record.amount),
    accountNumber: String(record.accountNumber ?? record.account_number ?? ""),
    accountName: String(record.accountName ?? record.account_name ?? ""),
    bankName: String(record.bankName ?? record.bank_name ?? ""),
    updatedBy: String(record.updatedBy ?? record.updated_by ?? ""),
    status: toNumber(record.status),
    raw: record,
  };
}

function mapDeposit(record: AnyRecord): DepositRecord {
  return {
    id: String(record.id ?? record.transaction_no ?? ""),
    createdAt: String(record.created_at ?? record.created ?? ""),
    updatedAt: String(record.updated_at ?? record.updated ?? ""),
    transactionNo: String(record.transaction_no ?? record.transactionId ?? record.id ?? ""),
    paymentMethod: String(record.channel ?? record.paymentMethod ?? ""),
    userId: String(record.user_id ?? record.userId ?? ""),
    username: String(record.username ?? ""),
    amount: toNumber(record.amount),
    status: toNumber(record.status),
    clientType: String(record.channel ?? record.clientType ?? ""),
    raw: record,
  };
}

function mapCashbookRow(record: AnyRecord): CashbookRow {
  const report = asRecord(record.report);
  return {
    agentId: String(record.agent_id ?? report.agent_id ?? ""),
    agentUsername: String(
      record.agent_username ?? report.agent_username ?? report.username ?? report.agentName ?? ""
    ),
    onlineSales: toNumber(report.online_sales),
    totalOnlineSales: toNumber(report.total_online_sales),
    onlineWithdrawal: toNumber(report.online_withdrawal),
    totalOnlineWithdrawal: toNumber(report.total_online_withdrawal),
    availableBalance: toNumber(report.available_balance),
    raw: record,
  };
}

export async function fetchPaymentMethods() {
  const response = await GETREQUEST<unknown>(
    `/admin/wallet/payment-methods/${encodeURIComponent(clientId())}`
  );

  if (!response.ok || !successFrom(response.data)) {
    throw new Error(response.error || messageFrom(response.data, "Unable to fetch payment methods"));
  }

  const body = asRecord(response.data);
  const rows = Array.isArray(body.data)
    ? body.data
    : Array.isArray(response.data)
      ? response.data
      : [];

  return rows
    .map((item) => paymentMethodLabel(item))
    .filter(Boolean)
    .map((label) => ({ value: label, label }));
}

export async function fetchWithdrawals(
  filter: DepositWithdrawalFilter,
  page: number
): Promise<PaginatedBankingResult<WithdrawalRecord>> {
  const payload: Record<string, unknown> = {
    ...filter,
    type: "Withdrawal",
    clientId: clientId(),
  };

  if (!payload.status) delete payload.status;

  const response = await POSTREQUEST<unknown>(`/admin/wallet/withdrawals?page=${page}`, payload);
  const body = asRecord(response.data);
  const data = asRecord(body.data);

  if (!response.ok || !successFrom(response.data)) {
    throw new Error(response.error || messageFrom(response.data, "Unable to fetch withdrawals"));
  }

  const rows = recordsFrom(data.data).map(mapWithdrawal);
  return {
    rows,
    totalAmount: toNumber(data.totalAmount),
    pagination: normalizePagination(
      {
        total: data.total,
        limit: data.limit,
        page: data.page,
      },
      page,
      rows.length
    ),
  };
}

export async function fetchDeposits(
  filter: DepositWithdrawalFilter,
  page: number
): Promise<PaginatedBankingResult<DepositRecord>> {
  const payload: Record<string, unknown> = {
    ...filter,
    type: "Deposit",
    clientId: clientId(),
    startDate: apiDateTimeFromLegacy(filter.from),
    endDate: apiDateTimeFromLegacy(filter.to),
  };

  if (!payload.status) delete payload.status;

  const response = await POSTREQUEST<unknown>(`/admin/wallet/deposits?page=${page}`, payload);
  const body = asRecord(response.data);
  const data = asRecord(body.data);

  if (!response.ok || !successFrom(response.data)) {
    throw new Error(response.error || messageFrom(response.data, "Unable to fetch deposits"));
  }

  const rows = recordsFrom(data.rows).map(mapDeposit);
  return {
    rows,
    totalAmount: toNumber(data.totalAmount),
    pagination: normalizePagination(
      {
        count: data.count,
        page: data.page,
        lastPage: data.lastPage,
      },
      page,
      rows.length
    ),
  };
}

export async function updateWithdrawalStatus(
  withdrawalId: string,
  action: "approve" | "reject",
  comment = ""
) {
  const response = await PUTREQUEST<unknown>("/admin/wallet/withdrawals/update", {
    withdrawalId,
    action,
    comment,
    clientId: clientId(),
  });

  if (!response.ok || !successFrom(response.data)) {
    throw new Error(response.error || messageFrom(response.data, "Unable to update withdrawal"));
  }

  return messageFrom(response.data, "Withdrawal updated");
}

function cashbookQuery(filter: RetailCashFilter) {
  const query = new URLSearchParams({
    from: filter.from,
    to: filter.to,
  });
  return query.toString();
}

export async function fetchRetailCashTransactions(filter: RetailCashFilter) {
  const response = await GETREQUEST<unknown>(`/shop/cashbook/report?${cashbookQuery(filter)}`);

  if (!response.ok || !successFrom(response.data)) {
    throw new Error(
      response.error || messageFrom(response.data, "Unable to fetch retail cash transactions")
    );
  }

  return recordsFrom(response.data).map(mapCashbookRow);
}

export async function fetchCashierTransactions(agentId: string, filter: RetailCashFilter) {
  const response = await GETREQUEST<unknown>(
    `/shop/cashbook/${encodeURIComponent(agentId)}/cashiers/report?${cashbookQuery(filter)}`
  );

  if (!response.ok || !successFrom(response.data)) {
    throw new Error(
      response.error || messageFrom(response.data, "Unable to fetch cashier transactions")
    );
  }

  return recordsFrom(response.data).map(mapCashbookRow);
}
