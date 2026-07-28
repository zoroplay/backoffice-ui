"use client";

import { DELETEREQUEST, GETREQUEST, POSTREQUEST, PUTREQUEST } from "@/utils/base_request";
import { apiBaseUrl, casinoApiUrl, clientId } from "@/utils/runtimeConfig";

type AnyRecord = Record<string, any>;

type ApiBody<T = unknown> = {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
};

// ── URL helpers ────────────────────────────────────────────────────────────────

function joinUrl(base: string, path: string) {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function adminUrl(path: string) {
  return joinUrl(apiBaseUrl(), path);
}

function casinoUrl(path: string) {
  return joinUrl(casinoApiUrl(), path);
}

// ── Shared helpers ─────────────────────────────────────────────────────────────

function dataArray<T>(body: ApiBody<T[]> | null | undefined): T[] {
  return Array.isArray(body?.data) ? (body!.data as T[]) : [];
}

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function buildQuery(params: AnyRecord): string {
  const q = new URLSearchParams(
    Object.fromEntries(
      Object.entries(params)
        .filter(([, v]) => v !== undefined && v !== "")
        .map(([k, v]) => [k, String(v)])
    )
  );
  return q.toString();
}

// ── Types ──────────────────────────────────────────────────────────────────────

export type CasinoApiGame = {
  id: string | number;
  title?: string;
  name?: string;
  type?: string;
  category?: string;
  image_path?: string;
  thumbnail?: string;
  status?: string | number;
  provider?: string;
  provider_id?: string | number;
  sub_provider_slug?: string;
  rtp?: number;
  priority?: number;
};

export type CasinoApiCategory = {
  id: string | number;
  name: string;
  slug?: string;
  provider_id?: string | number;
  priority?: number;
  status?: string | number;
};

export type CasinoApiProvider = {
  id: string | number;
  name: string;
  slug?: string;
  status?: string | number;
  total_games?: number;
};

export type CasinoReportRow = {
  game_code?: string;
  game_name?: string;
  gameName?: string;
  username?: string;
  provider?: string;
  stake?: number | string;
  turnover?: number | string;
  winnings?: number | string;
  payout?: number | string;
  won?: number | string;
  ggr?: number | string;
  totalTickets?: number | string;
  tickets_count?: number | string;
  tickets?: number | string;
  date_played?: string;
  created_at?: string;
};

export type CasinoReportFilters = {
  from: string;
  to: string;
  provider?: string;
  category_slug?: string;
  username?: string;
  page?: number;
};

export type GamingActivityFilters = {
  from?: string;
  to?: string;
  period?: string;
  provider?: string;
  product_type?: string;
};

// ── Game APIs ──────────────────────────────────────────────────────────────────

/** GET /admin/games/get-games — full catalogue */
export async function fetchCasinoGames(
  params: Record<string, string | number> = {}
): Promise<CasinoApiGame[]> {
  const qs = buildQuery(params);
  const url = adminUrl(`/admin/games/get-games${qs ? `?${qs}` : ""}`);
  const response = await GETREQUEST<ApiBody<CasinoApiGame[]>>(url);
  return dataArray(response.data as ApiBody<CasinoApiGame[]>);
}

/** GET /admin/games/{clientId}/game-list?gameName= — search */
export async function searchCasinoGames(gameName: string): Promise<CasinoApiGame[]> {
  const url = adminUrl(
    `/admin/games/${clientId()}/game-list?gameName=${encodeURIComponent(gameName)}`
  );
  const response = await GETREQUEST<ApiBody<CasinoApiGame[]>>(url);
  return dataArray(response.data as ApiBody<CasinoApiGame[]>);
}

/** PUT /admin/games/update-game */
export async function updateCasinoGame(
  payload: Partial<CasinoApiGame> & { id: string | number }
) {
  const response = await PUTREQUEST<ApiBody>(`/admin/games/update-game`, payload);
  if (!response.ok)
    throw new Error(asRecord(response.data).message || "Failed to update game");
  return response.data;
}

/** GET /api/admin/casino/games?page=&sub_provider_slug=&provider= */
export async function fetchGamesByFilter(params: {
  page?: number;
  provider?: string;
  sub_provider_slug?: string;
  status?: number;
  paginate?: 0 | 1;
}): Promise<CasinoApiGame[]> {
  const qs = buildQuery(params as AnyRecord);
  const response = await GETREQUEST<ApiBody<CasinoApiGame[]>>(
    `/api/admin/casino/games${qs ? `?${qs}` : ""}`
  );
  return dataArray(response.data as ApiBody<CasinoApiGame[]>);
}

/** DELETE /api/admin/casino/games/{id} */
export async function deleteCasinoGame(id: string | number) {
  const response = await DELETEREQUEST<ApiBody>(`/api/admin/casino/games/${id}`);
  if (!response.ok)
    throw new Error(asRecord(response.data).message || "Failed to delete game");
  return response.data;
}

/** GET /api/admin/casino/games/top */
export async function fetchTopGames(): Promise<CasinoApiGame[]> {
  const response = await GETREQUEST<ApiBody<CasinoApiGame[]>>(
    `/api/admin/casino/games/top`
  );
  return dataArray(response.data as ApiBody<CasinoApiGame[]>);
}

// ── Category APIs ──────────────────────────────────────────────────────────────

/** GET /api/admin/casino/categories?paginate=0|1&provider_id= */
export async function fetchCasinoCategories(
  params: { paginate?: 0 | 1; provider_id?: string | number } = {}
): Promise<CasinoApiCategory[]> {
  const qs = buildQuery(params as AnyRecord) || "paginate=0";
  const response = await GETREQUEST<ApiBody<CasinoApiCategory[]>>(
    `/api/admin/casino/categories?${qs}`
  );
  return dataArray(response.data as ApiBody<CasinoApiCategory[]>);
}

/** POST /admin/games/add-category */
export async function addCasinoCategory(data: Partial<CasinoApiCategory>) {
  const url = adminUrl(`/admin/games/add-category`);
  const response = await POSTREQUEST<ApiBody>(url, { clientId: clientId(), ...data });
  if (!response.ok)
    throw new Error(asRecord(response.data).message || "Failed to add category");
  return response.data;
}

/** PUT /admin/games/update-category */
export async function updateCasinoCategory(
  data: Partial<CasinoApiCategory> & { id: string | number }
) {
  const url = adminUrl(`/admin/games/update-category`);
  const response = await PUTREQUEST<ApiBody>(url, { clientId: clientId(), ...data });
  if (!response.ok)
    throw new Error(asRecord(response.data).message || "Failed to update category");
  return response.data;
}

/** DELETE /admin/games/category?id= */
export async function deleteCasinoCategory(id: string | number) {
  const url = adminUrl(`/admin/games/category?id=${id}`);
  const response = await DELETEREQUEST<ApiBody>(url);
  if (!response.ok)
    throw new Error(asRecord(response.data).message || "Failed to delete category");
  return response.data;
}

// ── Provider APIs ──────────────────────────────────────────────────────────────

/** GET {casinoAPI}/client/casino_dropdown/providers */
export async function fetchCasinoProviders(): Promise<CasinoApiProvider[]> {
  const url = casinoUrl(`/client/casino_dropdown/providers`);
  const response = await GETREQUEST<{ providers?: CasinoApiProvider[] }>(url);
  const body = asRecord(response.data);
  return Array.isArray(body.providers) ? (body.providers as CasinoApiProvider[]) : [];
}

/** GET {casinoAPI}/client/casino_dropdown/games?provider_id= */
export async function fetchGamesByProvider(
  providerId: string | number
): Promise<CasinoApiGame[]> {
  const url = casinoUrl(`/client/casino_dropdown/games?provider_id=${providerId}`);
  const response = await GETREQUEST<{ games?: CasinoApiGame[] }>(url);
  const body = asRecord(response.data);
  return Array.isArray(body.games) ? (body.games as CasinoApiGame[]) : [];
}

/** PUT /admin/games/update-provider */
export async function updateCasinoProvider(
  data: Partial<CasinoApiProvider> & { id: string | number }
) {
  const url = adminUrl(`/admin/games/update-provider`);
  const response = await PUTREQUEST<ApiBody>(url, data);
  if (!response.ok)
    throw new Error(asRecord(response.data).message || "Failed to update provider");
  return response.data;
}

/** DELETE /api/admin/casino/providers/{id} */
export async function deleteCasinoProvider(id: string | number) {
  const response = await DELETEREQUEST<ApiBody>(`/api/admin/casino/providers/${id}`);
  if (!response.ok)
    throw new Error(asRecord(response.data).message || "Failed to delete provider");
  return response.data;
}

/** POST /api/admin/casino/toggle-provider-status */
export async function toggleCasinoProvider(data: {
  provider_id: string | number;
  status: 0 | 1;
}) {
  const response = await POSTREQUEST<ApiBody>(
    `/api/admin/casino/toggle-provider-status`,
    data
  );
  if (!response.ok)
    throw new Error(asRecord(response.data).message || "Failed to toggle provider");
  return response.data;
}

// ── Reporting APIs ─────────────────────────────────────────────────────────────

/**
 * GET {casinoAPI}/client/gaming_activity/by_game
 * Maps to old CasinoManagement.vue — GGR / turnover summarised by game
 */
export async function fetchGamingActivityByGame(
  filters: GamingActivityFilters = {}
): Promise<{ games: CasinoReportRow[]; totals: AnyRecord | null }> {
  const params: AnyRecord = { product_type: "casino", ...filters };
  const qs = buildQuery(params);
  const url = casinoUrl(`/client/gaming_activity/by_game?${qs}`);
  const response = await GETREQUEST<ApiBody>(url);
  const body = asRecord(response.data);
  return {
    games: Array.isArray(body.games) ? (body.games as CasinoReportRow[]) : [],
    totals: Object.keys(asRecord(body.totals)).length ? asRecord(body.totals) : null,
  };
}

/**
 * GET /api/admin/reporting/casino?from=&to=&page=&username=&category_slug=
 * Maps to old CasinoReporting.vue — per-player, per-game bet history
 */
export async function fetchCasinoBetsHistory(
  filters: CasinoReportFilters
): Promise<{ rows: CasinoReportRow[]; total: number; lastPage: number }> {
  const qs = buildQuery(filters as AnyRecord);
  const response = await GETREQUEST<ApiBody>(`/api/admin/reporting/casino?${qs}`);
  const body = asRecord(response.data);
  const meta = asRecord(body.meta);
  const rows = Array.isArray(body.data) ? (body.data as CasinoReportRow[]) : [];
  return {
    rows,
    total: Number(meta.total ?? rows.length),
    lastPage: Number(meta.last_page ?? 1),
  };
}
