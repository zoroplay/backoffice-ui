import { GETREQUEST } from "@/utils/base_request";

type AnyRecord = Record<string, any>;

export type DashboardFilter = {
  period: string;
  from: string;
  to: string;
};

export type DashboardProductRow = {
  product: string;
  turnover: number;
  winnings: number;
  marginDisplay: string;
  ggr: number;
  bonusGiven: number;
  bonusSpent: number;
  ngr: number;
};

export type DashboardStatsSnapshot = {
  realtime: AnyRecord;
  openBets: {
    single: number;
    combo: number;
  };
  poolRow: DashboardProductRow | null;
};

export type DashboardRealtimeSnapshot = {
  onlinePlayers: number;
  newPlayers: number;
  totalPlayers: number;
  todayBets: number;
  totalBets: number;
};

export type DashboardFinancialSnapshot = {
  totalDeposit: number;
  totalWithdrawal: number;
};

export type DashboardPlayerBalanceSnapshot = {
  totalOnlinePlayerBalance: number;
  totalOnlinePlayerBonus: number;
  totalRetailBalance: number;
  totalRetailTrustBalance: number;
};

export type DashboardChartPoint = {
  month: string;
  [key: string]: string | number;
};

export type DashboardChartSeries = {
  key: string;
  label: string;
  color: string;
  type: "bar" | "area";
};

type ApiBody<T = unknown> = {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
  meta?: AnyRecord;
};

const productColorMap: Record<string, string> = {
  games: "#16a34a",
  casino: "#7c3aed",
  sport: "#2563eb",
  sportsbook: "#2563eb",
  virtual: "#f97316",
  pool: "#0f766e",
};

function clientId() {
  return String(process.env.NEXT_PUBLIC_CLIENT_ID ?? "");
}

function envBase(...keys: string[]) {
  for (const key of keys) {
    const value = process.env[key as keyof NodeJS.ProcessEnv];
    if (typeof value === "string" && value.trim()) {
      return value.replace(/\/+$/, "");
    }
  }

  return "";
}

function newApiBase() {
  return envBase(
    "NEXT_PUBLIC_NEW_API",
    "NEXT_PUBLIC_NEW_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );
}

function bettingBase() {
  return envBase(
    "NEXT_PUBLIC_BETTING_API",
    "NEXT_PUBLIC_BETTING_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );
}

function externalUrl(base: string, path: string) {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function newApiUrl(path: string) {
  const base = newApiBase();
  if (!base) throw new Error("New API base URL is not configured.");
  return externalUrl(base, path);
}

function bettingUrl(path: string) {
  const base = bettingBase();
  if (!base) throw new Error("Betting API base URL is not configured.");
  return externalUrl(base, path);
}

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function listFrom(value: unknown): AnyRecord[] {
  if (Array.isArray(value)) return value as AnyRecord[];

  const record = asRecord(value);
  if (Array.isArray(record.data)) return record.data as AnyRecord[];
  return [];
}

function numberValue(value: unknown, fallback = 0) {
  if (value === null || value === undefined || value === "") return fallback;

  const parsed =
    typeof value === "string"
      ? Number(value.replace(/[^0-9.-]+/g, ""))
      : Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
}

function stringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function requestError(
  response: { ok: boolean; error?: string; data: unknown },
  fallback: string
) {
  const body = asRecord(response.data);
  return response.error || body.message || body.error || fallback;
}

function filterQuery(filter: DashboardFilter) {
  const query = new URLSearchParams();

  if (filter.from && filter.to) {
    query.set("from", filter.from);
    query.set("to", filter.to);
  } else {
    query.set("period", filter.period || "today");
  }

  return query.toString();
}

function normalizeMargin(value: unknown) {
  const raw = stringValue(value, "0");
  return raw.includes("%") ? raw : `${numberValue(raw)}%`;
}

function mapProductRow(value: unknown): DashboardProductRow {
  const row = asRecord(value);

  return {
    product: stringValue(row.product, "Unknown"),
    turnover: numberValue(row.turnover),
    winnings: numberValue(row.winnings),
    marginDisplay: normalizeMargin(row.margin),
    ggr: numberValue(row.ggr),
    bonusGiven: numberValue(row.bonusGiven ?? row.bonus_given),
    bonusSpent: numberValue(row.bonusSpent ?? row.bonus_spent),
    ngr: numberValue(row.ngr),
  };
}

function chartKey(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
}

export function chartColor(label: string, index: number) {
  const normalized = label.toLowerCase();
  const mapped = productColorMap[normalized];
  if (mapped) return mapped;

  const fallback = ["#2563eb", "#7c3aed", "#16a34a", "#f97316", "#0f766e"];
  return fallback[index % fallback.length];
}

export async function fetchDashboardStatistics(): Promise<{
  chartPoints: DashboardChartPoint[];
  chartSeries: DashboardChartSeries[];
}> {
  const response = await GETREQUEST<ApiBody<AnyRecord[]>>(
    newApiUrl(`/admin/dashboard/statistics/${clientId()}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load dashboard statistics."));
  }

  const rows = listFrom(response.data);
  const monthMap = new Map<string, DashboardChartPoint>();
  const chartSeries: DashboardChartSeries[] = [];

  rows.forEach((product, index) => {
    const label = stringValue(product.product, `Series ${index + 1}`);
    const key = chartKey(label);
    chartSeries.push({
      key,
      label,
      color: chartColor(label, index),
      type: index === 0 ? "bar" : "area",
    });

    const monthlyData = Array.isArray(product.monthlyData) ? product.monthlyData : [];
    monthlyData.forEach((item: AnyRecord) => {
      const month = stringValue(item.month, "Unknown");
      const existing = monthMap.get(month) ?? { month };
      existing[key] = numberValue(item.turnover);
      monthMap.set(month, existing);
    });
  });

  return {
    chartPoints: Array.from(monthMap.values()),
    chartSeries,
  };
}

export async function fetchDashboardProductRows(
  path: string,
  filter: DashboardFilter
): Promise<DashboardProductRow[]> {
  const response = await GETREQUEST<ApiBody<AnyRecord[]>>(
    newApiUrl(`${path}?${filterQuery(filter)}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load dashboard product data."));
  }

  return listFrom(response.data).map(mapProductRow);
}

export async function fetchDashboardStats(
  filter: DashboardFilter
): Promise<DashboardStatsSnapshot> {
  const response = await GETREQUEST<ApiBody<AnyRecord>>(
    bettingUrl(`/${clientId()}/admin/stats?${filterQuery(filter)}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load dashboard betting stats."));
  }

  const root = asRecord(response.data);
  const data = asRecord(root.data);
  const realtime = asRecord(data.realtime);
  const openBets = asRecord(data.open_bets);
  const pool = asRecord(data.pool);

  return {
    realtime,
    openBets: {
      single: numberValue(openBets.single_bets),
      combo: numberValue(openBets.combo_bets),
    },
    poolRow:
      Object.keys(pool).length > 0
        ? mapProductRow({
            product: stringValue(pool.product, "Pool"),
            turnover: pool.turnover,
            winnings: pool.winnings,
            margin: normalizeMargin(pool.margin),
            ggr: pool.ggr,
            bonusGiven: pool.bonus_given,
            bonusSpent: pool.bonus_spent,
            ngr: pool.ngr,
          })
        : null,
  };
}

export async function fetchDashboardRealtime(): Promise<DashboardRealtimeSnapshot> {
  const response = await GETREQUEST<ApiBody<AnyRecord>>(
    newApiUrl(`/admin/dashboard/realtime-data?clientId=${clientId()}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load realtime dashboard data."));
  }

  const root = asRecord(response.data);
  const data = asRecord(root.data);

  return {
    onlinePlayers: numberValue(data.onlinePlayers),
    newPlayers: numberValue(data.newPlayers),
    totalPlayers: numberValue(data.totalPlayers),
    todayBets: 0,
    totalBets: 0,
  };
}

export async function fetchDashboardFinancial(): Promise<DashboardFinancialSnapshot> {
  const response = await GETREQUEST<AnyRecord>(
    newApiUrl(`/admin/dashboard/financial-performance/${clientId()}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load financial performance."));
  }

  const data = asRecord(response.data);

  return {
    totalDeposit: numberValue(data.totalDeposit),
    totalWithdrawal: numberValue(data.totalWithdrawal),
  };
}

export async function fetchDashboardPlayerBalances(): Promise<DashboardPlayerBalanceSnapshot> {
  const response = await GETREQUEST<AnyRecord>(
    newApiUrl(`/admin/dashboard/player-balance/${clientId()}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load player balances."));
  }

  const data = asRecord(response.data);

  return {
    totalOnlinePlayerBalance: numberValue(data.totalOnlinePlayerBalance),
    totalOnlinePlayerBonus: numberValue(data.totalOnlinePlayerBonus),
    totalRetailBalance: numberValue(data.totalRetailBalance),
    totalRetailTrustBalance: numberValue(data.totalRetailTrustBalance),
  };
}
