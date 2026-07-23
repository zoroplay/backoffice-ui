import { GETREQUEST, POSTREQUEST } from "@/utils/base_request";

export type Period =
  | "today"
  | "yesterday"
  | "current_week"
  | "last_week"
  | "current_month"
  | "last_month"
  | "last_30_days"
  | "date_range";

export type Pagination = {
  total: number;
  per_page: number;
  from: number;
  to: number;
  current_page: number;
  last_page: number;
};

export const periodOptions: Array<{ value: Period; label: string }> = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "current_week", label: "Current Week" },
  { value: "last_week", label: "Last Week" },
  { value: "current_month", label: "Current Month" },
  { value: "last_month", label: "Last Month" },
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "date_range", label: "Date Range" },
];

export const emptyPagination: Pagination = {
  total: 0,
  per_page: 10,
  from: 0,
  to: 0,
  current_page: 1,
  last_page: 1,
};

type DateFormatStyle = "legacy" | "api";

type NetCashApiFilter = {
  period: Period;
  from: string;
  to: string;
  payment_method: string;
  client_type: string;
  group_by: string;
};

type NetworkSalesApiFilter = {
  period: Period;
  username: string;
  from: string;
  to: string;
  product: string;
};

type TaxApiFilter = {
  period: Period;
  from: string;
  to: string;
  client_type: string;
};

type RetailCashApiFilter = {
  period: Period;
  from: string;
  to: string;
};

export type NetCashOverview = {
  no_of_deposits: number;
  total_deposit: number;
  avg_deposit: number;
  no_of_withdrawals: number;
  total_withdrawal: number;
  avg_withdrawal: number;
  net_cash: number;
};

export type NetCashRow = NetCashOverview & {
  id: string;
  label: string;
};

export type RetailCashRow = {
  id: string;
  username: string;
  numberOfDeposits: number;
  totalDeposits: number;
  numberOfWithdrawals: number;
  totalWithdrawals: number;
};

export type NetworkSalesRow = {
  id: string;
  userId: string;
  username: string;
  noOfBets: number;
  totalStake: number;
  totalWinnings: number;
};

export type NetworkSalesTotals = {
  totalTickets: number;
  totalStake: number;
  totalWinnings: number;
};

export type TaxSummary = {
  totalStake: number;
  stakeAfterTax: number;
  taxOnStake: number;
  taxOnWinnings: number;
};

export type TaxRow = {
  id: string;
  username: string;
  betslipId: string;
  stake: number;
  stakeAfterTax: number;
  taxOnStake: number;
  totalOdd: string;
  created: string;
  possibleWin: number;
  taxOnWinning: number;
};

function clientId() {
  return process.env.NEXT_PUBLIC_CLIENT_ID ?? "";
}

export function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, any>)
    : {};
}

export function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function money(value: unknown) {
  return `NGN ${toNumber(value).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })}`;
}

export function displayDate(value: unknown, withTime = false) {
  if (!value) return "-";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  if (!withTime) return `${day}/${month}/${year}`;

  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatWithStyle(date: Date, style: DateFormatStyle, time: "start" | "end") {
  const value = new Date(date);
  if (time === "start") {
    value.setHours(0, 0, 0, 0);
  } else {
    value.setHours(23, 59, 59, 999);
  }

  const day = pad(value.getDate());
  const month = pad(value.getMonth() + 1);
  const year = value.getFullYear();
  const hours = pad(value.getHours());
  const minutes = pad(value.getMinutes());
  const seconds = pad(value.getSeconds());

  if (style === "api") {
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
}

function startOfIsoWeek(date: Date) {
  const value = new Date(date);
  const day = value.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  value.setDate(value.getDate() + diff);
  value.setHours(0, 0, 0, 0);
  return value;
}

function endOfIsoWeek(date: Date) {
  const start = startOfIsoWeek(date);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

export function rangeForPeriod(period: Period, style: DateFormatStyle) {
  const today = new Date();
  let start = new Date(today);
  let end = new Date(today);

  switch (period) {
    case "yesterday": {
      start.setDate(today.getDate() - 1);
      end.setDate(today.getDate() - 1);
      break;
    }
    case "current_week": {
      start = startOfIsoWeek(today);
      end = endOfIsoWeek(today);
      break;
    }
    case "last_week": {
      const previousWeek = new Date(today);
      previousWeek.setDate(today.getDate() - 7);
      start = startOfIsoWeek(previousWeek);
      end = endOfIsoWeek(previousWeek);
      break;
    }
    case "current_month": {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      break;
    }
    case "last_month": {
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      end = new Date(today.getFullYear(), today.getMonth(), 0);
      break;
    }
    case "last_30_days": {
      start = new Date(today);
      start.setDate(today.getDate() - 30);
      end = new Date(today);
      break;
    }
    case "date_range":
    case "today":
    default:
      break;
  }

  return {
    from: formatWithStyle(start, style, "start"),
    to: formatWithStyle(end, style, "end"),
  };
}

export function defaultNetCashFilter(): NetCashApiFilter {
  return {
    period: "today",
    ...rangeForPeriod("today", "legacy"),
    payment_method: "",
    client_type: "",
    group_by: "shop",
  };
}

export function defaultRetailCashFilter(): RetailCashApiFilter {
  return {
    period: "today",
    ...rangeForPeriod("today", "legacy"),
  };
}

export function defaultNetworkSalesFilter(): NetworkSalesApiFilter {
  return {
    period: "today",
    username: "",
    ...rangeForPeriod("today", "legacy"),
    product: "sports",
  };
}

export function defaultTaxFilter(): TaxApiFilter {
  return {
    period: "today",
    ...rangeForPeriod("today", "api"),
    client_type: "",
  };
}

export function paginationFrom(value: unknown, page: number, count: number, fallbackPerPage = 10): Pagination {
  const record = asRecord(value);
  const perPage = toNumber(record.per_page ?? record.perPage, count || fallbackPerPage);
  const total = toNumber(record.total ?? record.count, count);
  const currentPage = toNumber(record.current_page ?? record.currentPage, page);

  return {
    total,
    per_page: perPage,
    from: toNumber(record.from, total ? (currentPage - 1) * perPage + 1 : 0),
    to: toNumber(record.to, total ? Math.min(currentPage * perPage, total) : count),
    current_page: currentPage,
    last_page: toNumber(
      record.last_page ?? record.lastPage,
      perPage ? Math.max(1, Math.ceil(total / perPage)) : 1
    ),
  };
}

function responseFailed(data: unknown) {
  const body = asRecord(data);
  return body.success === false || body.status === false;
}

function responseMessage(data: unknown, fallback: string) {
  const body = asRecord(data);
  return body.message || body.description || body.error || fallback;
}

export function marginPercent(numerator: unknown, denominator: unknown) {
  const top = toNumber(numerator);
  const bottom = toNumber(denominator);
  if (!bottom) return "0.00%";
  return `${((top * 100) / bottom).toFixed(2)}%`;
}

export async function fetchNetCashReport(page: number, filter: NetCashApiFilter) {
  const response = await POSTREQUEST<unknown>(`/api/admin/reporting/get-net-cash-report?page=${page}`, filter);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load net cash report"));
  }

  const body = asRecord(response.data);
  const reportsPayload = body.reports;
  const reportRecord = asRecord(reportsPayload);
  const reportRows = Array.isArray(reportRecord.data)
    ? reportRecord.data
    : Array.isArray(reportsPayload)
      ? reportsPayload
      : [];
  const groupBy = filter.group_by;

  const rows = reportRows.map((itemValue, index) => {
    const item = asRecord(itemValue);
    let label = "";
    switch (groupBy) {
      case "day":
        label = String(item.date ?? "-");
        break;
      case "month":
        label = String(item.month ?? "-");
        break;
      case "payment_method":
        label = String(item.payment_method ?? "-");
        break;
      case "client_type":
        label = String(item.channel ?? "-");
        break;
      case "state":
        label = String(item.state ?? "-");
        break;
      case "shop":
      default:
        label = String(item.shopname ?? "-");
        break;
    }

    return {
      id: String(item.id ?? `${groupBy}-${index}`),
      label,
      no_of_deposits: toNumber(item.no_of_deposits),
      total_deposit: toNumber(item.total_deposit),
      avg_deposit: toNumber(item.avg_deposit),
      no_of_withdrawals: toNumber(item.no_of_withdrawals),
      total_withdrawal: toNumber(item.total_withdrawal),
      avg_withdrawal: toNumber(item.avg_withdrawal),
      net_cash: toNumber(item.net_cash),
    } satisfies NetCashRow;
  });

  const overviewSource = asRecord(body.total_netcash);
  const overview: NetCashOverview = {
    no_of_deposits: toNumber(overviewSource.no_of_deposits),
    total_deposit: toNumber(overviewSource.total_deposit),
    avg_deposit: toNumber(overviewSource.avg_deposit),
    no_of_withdrawals: toNumber(overviewSource.no_of_withdrawals),
    total_withdrawal: toNumber(overviewSource.total_withdrawal),
    avg_withdrawal: toNumber(overviewSource.avg_withdrawal),
    net_cash: toNumber(overviewSource.net_cash),
  };

  return {
    rows,
    overview,
    pagination: paginationFrom(reportRecord, page, rows.length),
  };
}

export async function fetchRetailCashReport() {
  const response = await GETREQUEST<unknown>(`/admin/retail/net-cash/${encodeURIComponent(clientId())}`);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load retail cash report"));
  }

  const body = asRecord(response.data);
  const rawRows = Array.isArray(body.data)
    ? body.data
    : Array.isArray(response.data)
      ? response.data
      : [];

  return rawRows.map((itemValue, index) => {
    const item = asRecord(itemValue);
    return {
      id: String(item.id ?? item.username ?? `retail-cash-${index}`),
      username: String(item.username ?? "-"),
      numberOfDeposits: toNumber(item.numberOfDeposits),
      totalDeposits: toNumber(item.totalDeposits),
      numberOfWithdrawals: toNumber(item.numberOfWithdrawals),
      totalWithdrawals: toNumber(item.totalWithdrawals),
    } satisfies RetailCashRow;
  });
}

export async function fetchNetworkSales(filter: NetworkSalesApiFilter) {
  const response = await POSTREQUEST<unknown>(
    `/admin/retail/${encodeURIComponent(clientId())}/get-network-sales`,
    filter
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load network sales report"));
  }

  const body = asRecord(response.data);
  const data = asRecord(body.data);
  const rawRows = Array.isArray(data.data)
    ? data.data
    : Array.isArray(body.data)
      ? body.data
      : [];
  const totals = asRecord(data.total);

  return {
    rows: rawRows.map((itemValue, index) => {
      const item = asRecord(itemValue);
      return {
        id: String(item.id ?? item.userId ?? item.username ?? `network-sales-${index}`),
        userId: String(item.userId ?? item.id ?? ""),
        username: String(item.username ?? "-"),
        noOfBets: toNumber(item.noOfBets),
        totalStake: toNumber(item.totalStake),
        totalWinnings: toNumber(item.totalWinnings),
      } satisfies NetworkSalesRow;
    }),
    totals: {
      totalTickets: toNumber(totals.noOfBets),
      totalStake: toNumber(totals.totalStake),
      totalWinnings: toNumber(totals.totalWinnings),
    } satisfies NetworkSalesTotals,
  };
}

export async function fetchTaxReport(page: number, filter: TaxApiFilter) {
  const payload = {
    ...filter,
    product_type: filter.client_type,
  };

  const response = await POSTREQUEST<unknown>(
    `/bets/reporting/${encodeURIComponent(clientId())}/tax-report?page=${page}`,
    payload
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load tax report"));
  }

  const body = asRecord(response.data);
  const data = asRecord(body.data);
  const rawRows = Array.isArray(data.data) ? data.data : [];
  const totals = asRecord(data.totals);

  return {
    rows: rawRows.map((itemValue, index) => {
      const item = asRecord(itemValue);
      return {
        id: String(item.id ?? item.betslip_id ?? `tax-${index}`),
        username: String(item.username ?? "-"),
        betslipId: String(item.betslip_id ?? "-"),
        stake: toNumber(item.stake),
        stakeAfterTax: toNumber(item.stake_after_tax),
        taxOnStake: toNumber(item.tax_on_stake),
        totalOdd: String(item.total_odd ?? "-"),
        created: String(item.created ?? ""),
        possibleWin: toNumber(item.possible_win),
        taxOnWinning: toNumber(item.tax_on_winning),
      } satisfies TaxRow;
    }),
    summary: {
      totalStake: toNumber(totals.totalStake),
      stakeAfterTax: toNumber(totals.stakeAfterTax),
      taxOnStake: toNumber(totals.taxOnStake),
      taxOnWinnings: toNumber(totals.taxOnWinnings),
    } satisfies TaxSummary,
    pagination: {
      total: toNumber(data.count),
      per_page: 100,
      from: rawRows.length ? 1 : 0,
      to: rawRows.length,
      current_page: toNumber(data.currentPage, page),
      last_page: toNumber(data.lastPage, 1),
    } satisfies Pagination,
  };
}
