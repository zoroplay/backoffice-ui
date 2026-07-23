import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";
import {
  asRecord,
  clientId,
  emptyPagination,
  paginationFrom,
  toNumber,
  type Pagination,
} from "@/app/(admin)/tickets/components/ticketApiHelpers";

export type PlayerSearchRow = {
  id: string;
  code: string;
  username: string;
  fullName: string;
  statusCode: number;
  statusLabel: string;
  email: string;
  phoneNumber: string;
  registered: string;
  lastLogin: string;
  country: string;
  currency: string;
  verified: boolean;
  availableBalance: number;
  bonusBalance: number;
};

export type PlayerAccountDetail = {
  user: Record<string, unknown>;
  wallet: Record<string, unknown>;
  country: string;
};

export type ActiveBonusRow = {
  id: string;
  bonusId: string;
  name: string;
  bonusType: string;
  amount: number;
  balance: number;
  expiryDate: string;
  created: string;
  rolledAmount: number;
  pendingAmount: number;
  totalRolloverCount: number;
  completedRolloverCount: number;
  userId: string;
  username: string;
  promoCode: string;
  status: string;
};

export type PlayerSearchFilters = {
  searchKey: string;
};

export type PlayerLiabilityReport = {
  balances: {
    sportRealBalance: number;
    casinoRealBalance: number;
    virtualRealBalance: number;
    sportBonusBalance: number;
    casinoBonusBalance: number;
    virtualBonusBalance: number;
    totalPlayerBalances: number;
  };
  fundsInTransit: {
    pendingWithdrawals: number;
    pendingDeposits: number;
    total: number;
  };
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

function fullName(row: Record<string, unknown>) {
  const name = `${String(row.firstName ?? "")} ${String(row.lastName ?? "")}`.trim();
  return name || String(row.fullName ?? "-");
}

function playerStatusLabel(status: unknown) {
  const code = toNumber(status, 0);
  if (code === 1) return "Active";
  if (code === 2) return "Inactive";
  if (code === 3) return "Frozen";
  if (code === 4) return "Terminated";
  return code ? "Active" : "Inactive";
}

function normalizeSearchRow(value: unknown): PlayerSearchRow {
  const row = asRecord(value);

  return {
    id: String(row.id ?? row.user_id ?? ""),
    code: String(row.code ?? "-"),
    username: String(row.username ?? "-"),
    fullName: fullName(row),
    statusCode: toNumber(row.status, 0),
    statusLabel: playerStatusLabel(row.status),
    email: String(row.email ?? "-"),
    phoneNumber: String(row.phoneNumber ?? row.phone ?? "-"),
    registered: String(row.registered ?? row.created_at ?? row.createdAt ?? ""),
    lastLogin: String(row.lastLogin ?? row.last_login ?? row.registered ?? ""),
    country: String(row.country ?? "-"),
    currency: String(row.currency ?? "-"),
    verified:
      row.verified === true ||
      toNumber(row.verified, 0) === 1 ||
      String(row.verified ?? "")
        .trim()
        .toLowerCase() === "yes",
    availableBalance: toNumber(row.available_balance ?? row.balance),
    bonusBalance: toNumber(row.bonusBalance ?? row.bonus_balance ?? row.bonus),
  };
}

function normalizePagination(
  payload: Record<string, unknown>,
  fallbackPage: number,
  rowCount: number,
  pageSize: number,
  previousLastPage: number
) {
  const safeRowCount = Number.isFinite(Number(rowCount)) ? Number(rowCount) : 0;
  const hasServerPagination = [
    "total",
    "totalItems",
    "count",
    "per_page",
    "perPage",
    "itemsPerPage",
    "current_page",
    "currentPage",
    "page",
    "last_page",
    "lastPage",
    "totalPages",
  ].some((key) => payload[key] !== undefined && payload[key] !== null);

  let total = Number(payload.total ?? payload.totalItems ?? payload.count ?? 0);
  const perPage = Number(payload.per_page ?? payload.perPage ?? payload.itemsPerPage ?? pageSize);
  let currentPage = Number(payload.current_page ?? payload.currentPage ?? payload.page ?? fallbackPage);
  let lastPage = Number(
    payload.last_page ??
      payload.lastPage ??
      payload.totalPages ??
      (perPage > 0 ? Math.ceil(total / perPage) : 1) ??
      1
  );
  let from = Number(payload.from);
  let to = Number(payload.to);

  if (!Number.isFinite(total) || total < 0) total = 0;
  if (!Number.isFinite(currentPage) || currentPage < 1) currentPage = 1;
  if (!Number.isFinite(lastPage) || lastPage < 1) lastPage = 1;
  if (!Number.isFinite(from)) from = safeRowCount > 0 ? (currentPage - 1) * perPage + 1 : 0;
  if (!Number.isFinite(to) || to <= 0) to = safeRowCount > 0 ? from + safeRowCount - 1 : 0;

  if (!hasServerPagination) {
    const hasMore = safeRowCount === perPage;
    currentPage = Math.max(1, fallbackPage);
    from = safeRowCount > 0 ? (currentPage - 1) * perPage + 1 : 0;
    to = safeRowCount > 0 ? (currentPage - 1) * perPage + safeRowCount : 0;
    lastPage = Math.max(previousLastPage || 1, currentPage + (hasMore ? 1 : 0));
    total = !hasMore && currentPage === lastPage ? to : lastPage * perPage;
  } else {
    if (currentPage === 1 && safeRowCount > 0 && safeRowCount < perPage) {
      total = safeRowCount;
      lastPage = 1;
      from = 1;
      to = safeRowCount;
    }

    if (total === 0 && safeRowCount > 0) {
      total = safeRowCount;
      lastPage = 1;
      from = 1;
      to = safeRowCount;
    }
  }

  if (currentPage > lastPage) currentPage = lastPage;
  if (total > 0) to = Math.min(to, total);

  return {
    total,
    per_page: perPage,
    from,
    to,
    current_page: currentPage,
    last_page: lastPage,
  } satisfies Pagination;
}

export async function fetchPlayerSearchPage(
  filters: PlayerSearchFilters,
  page: number,
  previousLastPage = 1,
  pageSize = 50
) {
  const payload = {
    searchKey: filters.searchKey,
    clientId: clientId(),
    page,
    limit: pageSize,
  };

  const response = await POSTREQUEST<unknown>("/admin/players/search", payload);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load players"));
  }

  const body = asRecord(response.data);
  const rowsSource = Array.isArray(body.data) ? body.data : [];
  const paginationSource = asRecord(body.pagination ?? body.meta ?? body);
  const rows = rowsSource.map(normalizeSearchRow);

  return {
    rows,
    pagination: normalizePagination(paginationSource, page, rows.length, pageSize, previousLastPage),
  };
}

export async function fetchPlayerDetails(playerId: string) {
  const response = await GETREQUEST<unknown>(
    `/admin/players/${encodeURIComponent(playerId)}/details?clientId=${clientId()}`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to fetch player"));
  }

  const body = asRecord(response.data);
  const candidate = asRecord(body.data ?? body);
  const payload =
    candidate.user || candidate.wallet
      ? candidate
      : asRecord(candidate.data ?? candidate.payload ?? asRecord(candidate.data).payload);

  return {
    user: asRecord(payload.user),
    wallet: asRecord(payload.wallet),
    country: String(payload.country ?? ""),
  } satisfies PlayerAccountDetail;
}

export async function fetchPlayerActiveBonuses(playerId: string) {
  const response = await GETREQUEST<unknown>(
    `/admin/bonus/user-active-bonus?userId=${encodeURIComponent(playerId)}&clientId=${clientId()}`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to fetch active bonuses")
    );
  }

  const body = asRecord(response.data);
  const source = Array.isArray(body.data)
    ? body.data
    : Array.isArray(asRecord(body.data).data)
      ? asRecord(body.data).data
      : body.data && typeof body.data === "object"
        ? [body.data]
        : [];

  return source.map((item: unknown, index: number) => {
    const bonus = asRecord(item);
    return {
      id: String(bonus.id ?? `${bonus.name ?? "bonus"}-${index}`),
      bonusId: String(bonus.bonusId ?? bonus.bonus_id ?? bonus.id ?? ""),
      name: String(bonus.name ?? "-"),
      bonusType: String(bonus.bonusType ?? bonus.bonus_type ?? "-"),
      amount: toNumber(bonus.amount),
      balance: toNumber(bonus.balance ?? bonus.amount),
      expiryDate: String(bonus.expiryDate ?? bonus.expiry_date ?? ""),
      created: String(bonus.created ?? ""),
      rolledAmount: toNumber(bonus.rolledAmount ?? bonus.rolled_amount),
      pendingAmount: toNumber(bonus.pendingAmount ?? bonus.pending_amount),
      totalRolloverCount: toNumber(bonus.totalRolloverCount ?? bonus.rollover_count),
      completedRolloverCount: toNumber(
        bonus.completedRolloverCount ?? bonus.completed_rollover_count
      ),
      userId: String(bonus.userId ?? bonus.user_id ?? playerId),
      username: String(bonus.username ?? ""),
      promoCode: String(bonus.promoCode ?? bonus.promocode ?? ""),
      status: String(bonus.status ?? ""),
    } satisfies ActiveBonusRow;
  });
}

export async function awardCompletedBonus(bonus: ActiveBonusRow, playerId: string) {
  const payload = {
    clientId: Number(clientId()),
    userId: Number(bonus.userId || playerId),
  };

  const response = await POSTREQUEST<unknown>("/admin/bonus/award-completed-bonus", payload);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to award bonus"));
  }

  return response.data;
}

export async function deactivateActiveBonus(bonus: ActiveBonusRow, playerId: string, username: string) {
  const payload = {
    clientId: Number(clientId()),
    bonusId: Number(bonus.bonusId || bonus.id),
    userId: String(bonus.userId || playerId),
    username: bonus.username || username,
    amount: Number(bonus.amount || 0),
    baseValue: Number(bonus.balance || bonus.amount || 0),
    promoCode: bonus.promoCode || "",
    status: Number(bonus.status || 1),
  };

  const response = await POSTREQUEST<unknown>(
    `/admin/bonus/deactivate-bonus?client_id=${clientId()}`,
    payload
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to deactivate bonus"));
  }

  return response.data;
}

export async function fetchPlayerLiabilityReport() {
  const response = await POSTREQUEST<unknown>("/api/admin/player-management/liability-report", {});
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to fetch player liability report")
    );
  }

  const body = asRecord(response.data);
  const balances = asRecord(body.player_balances);
  const funds = asRecord(body.funds_in_transit);
  const sportRealBalance = toNumber(balances.sport_balances);

  return {
    balances: {
      sportRealBalance,
      casinoRealBalance: toNumber(balances.casino_balance),
      virtualRealBalance: toNumber(balances.virtual_balance),
      sportBonusBalance: toNumber(balances.sport_bonus_balance),
      casinoBonusBalance: toNumber(balances.casino_bonus_balance),
      virtualBonusBalance: toNumber(balances.virtual_bonus_balance),
      totalPlayerBalances:
        sportRealBalance +
        toNumber(balances.casino_balance) +
        toNumber(balances.virtual_balance) +
        toNumber(balances.sport_bonus_balance) +
        toNumber(balances.casino_bonus_balance) +
        toNumber(balances.virtual_bonus_balance),
    },
    fundsInTransit: {
      pendingWithdrawals: toNumber(funds.total_withdrawal),
      pendingDeposits: toNumber(funds.total_deposit),
      total: toNumber(funds.total),
    },
  } satisfies PlayerLiabilityReport;
}

export function playerProfitLoss(wallet: Record<string, unknown>) {
  const deposits = toNumber(wallet.totalDeposits ?? wallet.total_deposit);
  const withdrawals = toNumber(wallet.totalWithdrawals ?? wallet.total_withdrawals);
  const pending = toNumber(wallet.pendingWithdrawals ?? wallet.pending_withdrawals);
  return deposits - withdrawals - pending;
}

export function activeBonusCount(bonuses: ActiveBonusRow[]) {
  return bonuses.filter((bonus) => isBonusActive(bonus.status)).length;
}

export function isBonusActive(status: string) {
  const value = String(status).trim().toLowerCase();
  return value === "1" || value === "true" || value === "active" || value === "activated" || value === "enabled";
}

export function bonusStatusLabel(status: string) {
  if (!status) return "Inactive";
  return isBonusActive(status) ? "Active" : status;
}

export function detailValue(record: Record<string, unknown>, keys: string[], fallback = "-") {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined && value !== null && value !== "") {
      return String(value);
    }
  }
  return fallback;
}
