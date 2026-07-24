import { GETREQUEST } from "@/utils/base_request";

type AnyRecord = Record<string, any>;

export type BetHistorySearchFilter = {
  clientId: string;
  period?: string;
  username?: string;
  from?: string;
  to?: string;
  bet_type?: string;
  source?: string;
  is_booked?: number | string;
  id?: string;
  share_code?: string;
  status?: number | string;
  event_type?: string;
  perPage?: number;
};

export type TicketSearchResult = {
  rows: AnyRecord[];
  total: number;
  perPage: number;
  currentPage: number;
  lastPage: number;
  raw: AnyRecord;
};

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function numberValue(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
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

function externalUrl(base: string, path: string) {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export async function fetchBetHistoryPage(
  filter: BetHistorySearchFilter,
  page = 1
): Promise<TicketSearchResult> {
  const bettingBase = envBase(
    "NEXT_PUBLIC_BETTING_API",
    "NEXT_PUBLIC_BETTING_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );
  const clientId = filter.clientId || process.env.NEXT_PUBLIC_CLIENT_ID || "";

  if (!bettingBase || !clientId) {
    throw new Error("Betting API or client ID is not configured.");
  }

  const query = new URLSearchParams();
  query.set("page", String(page));

  Object.entries(filter).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (key === "clientId" || key === "period") return;
    query.set(key, String(value));
  });

  const response = await GETREQUEST<any>(
    externalUrl(bettingBase, `${clientId}/admin/bet?${query.toString()}`)
  );
  if (!response.ok) {
    throw new Error(response.error || "Unable to load bet history.");
  }

  const root = asRecord(response.data);
  const dataNode = asRecord(root.data);
  const meta = asRecord(root.meta);
  const rows = Array.isArray(dataNode.data)
    ? dataNode.data
    : Array.isArray(root.data)
      ? root.data
      : Array.isArray(response.data)
        ? response.data
        : [];
  const total = numberValue(
    meta.count ?? dataNode.count ?? dataNode.total ?? root.count ?? rows.length,
    rows.length
  );
  const perPage = numberValue(
    meta.perPage ?? meta.per_page ?? dataNode.perPage ?? dataNode.per_page ?? filter.perPage,
    rows.length || filter.perPage || 100
  );
  const currentPage = numberValue(
    meta.current_page ?? meta.currentPage ?? dataNode.currentPage ?? page,
    page
  );
  const lastPage = numberValue(
    meta.last_page ?? meta.lastPage ?? dataNode.lastPage,
    perPage ? Math.max(1, Math.ceil(total / perPage)) : 1
  );

  return {
    rows,
    total,
    perPage,
    currentPage,
    lastPage,
    raw: root,
  };
}
