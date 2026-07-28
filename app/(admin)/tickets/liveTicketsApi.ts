import { GETREQUEST } from "@/utils/base_request";
import { bettingApiUrl, clientId as runtimeClientId } from "@/utils/runtimeConfig";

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

function externalUrl(base: string, path: string) {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export async function fetchBetHistoryPage(
  filter: BetHistorySearchFilter,
  page = 1
): Promise<TicketSearchResult> {
  // Use runtimeConfig which has staging fallbacks built in
  const bettingBase = bettingApiUrl();
  const clientId = filter.clientId || runtimeClientId();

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
