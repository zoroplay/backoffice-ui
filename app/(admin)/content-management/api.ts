"use client";

import {
  GETREQUEST,
  POSTREQUEST,
  type ApiResponse,
} from "@/utils/base_request";

type AnyRecord = Record<string, unknown>;

export type WeeklyCouponTournament = {
  id: string;
  name: string;
};

export type WeeklyCouponEvent = {
  id: string;
  eventId: string;
  name: string;
  eventDate: string;
  eventTime: string;
  markets: AnyRecord[];
  raw: AnyRecord;
};

export type WeeklyCouponRow = {
  tournamentId: string;
  tournament: WeeklyCouponTournament | null;
  eventId: string;
  event: WeeklyCouponEvent | null;
  odd1: string;
  oddX: string;
  odd2: string;
  eventDate: string;
  eventTime: string;
};

export type SoccerSpecialMarket = {
  id: string;
  specialId: string;
  name: string;
  odds: string;
};

export type SoccerSpecial = {
  id: string;
  categoryId: string;
  eventId: string;
  name: string;
  description: string;
  status: string;
  startDate: string;
  markets: SoccerSpecialMarket[];
};

export type SoccerSpecialCategory = {
  id: string;
  name: string;
  specials: SoccerSpecial[];
};

export type SoccerSpecialForm = {
  category_id: string;
  start_date: string;
  title: string;
  description: string;
  status: string;
  id: string;
  markets: Array<{
    id?: string;
    name: string;
    odds: string;
  }>;
};

export type SoccerSpecialCategoryForm = {
  category_name: string;
  id: string;
  sport: string;
};

export type SoccerSpecialSettlement = Array<{
  odd_name: string;
  odds: string;
  odd_id: string;
  market_id: string;
  result: "1" | "2" | "3";
}>;

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" ? (value as AnyRecord) : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function nestedValue(record: AnyRecord, keys: string[], fallback: unknown = ""): unknown {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) {
      return record[key];
    }
  }

  return fallback;
}

function unwrapBody(response: ApiResponse<unknown>) {
  return asRecord(response.data);
}

function unwrapArray(body: AnyRecord) {
  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(body.tournaments)) return body.tournaments;
  if (Array.isArray(body.categories)) return body.categories;
  return Array.isArray(body) ? body : [];
}

function ensureSuccess(response: ApiResponse<unknown>, fallback: string) {
  const body = unwrapBody(response);
  if (!response.ok || body.success === false) {
    throw new Error(
      response.error ||
        asString(body.message || body.error || body.status_description, fallback)
    );
  }

  return body;
}

function mapTournament(value: unknown): WeeklyCouponTournament {
  const row = asRecord(value);
  return {
    id: asString(nestedValue(row, ["id", "tournament_id", "provider_id"])),
    name: asString(nestedValue(row, ["name", "tournament_name", "label"])),
  };
}

function mapWeeklyCouponEvent(value: unknown): WeeklyCouponEvent {
  const row = asRecord(value);
  return {
    id: asString(nestedValue(row, ["id", "event_id"])),
    eventId: asString(nestedValue(row, ["event_id", "id"])),
    name: asString(nestedValue(row, ["event_name", "name"])),
    eventDate: asString(nestedValue(row, ["event_date", "start_date", "date"])),
    eventTime: asString(nestedValue(row, ["event_time", "start_time", "time"])),
    markets: asArray(row.markets).map(asRecord),
    raw: row,
  };
}

function readOdd(markets: AnyRecord[], marketId: number, oddName: string) {
  const market = markets.find(
    (item) => Number(nestedValue(item, ["market_id", "id"], 0)) === marketId
  );
  const odd = asArray(asRecord(market).odds).find(
    (item) => asString(asRecord(item).name) === oddName
  );

  return asString(asRecord(odd).odds, "-");
}

function blankWeeklyCouponRow(): WeeklyCouponRow {
  return {
    tournamentId: "",
    tournament: null,
    eventId: "",
    event: null,
    odd1: "",
    oddX: "",
    odd2: "",
    eventDate: "",
    eventTime: "",
  };
}

function mapWeeklyCouponRow(value: unknown): WeeklyCouponRow {
  const row = asRecord(value);
  const tournamentRecord =
    asRecord(nestedValue(row, ["tournament"], {}));
  const eventRecord = asRecord(nestedValue(row, ["event"], {}));
  const mappedEvent =
    Object.keys(eventRecord).length > 0
      ? mapWeeklyCouponEvent(eventRecord)
      : asString(nestedValue(row, ["event_id"])) || asString(nestedValue(row, ["id"]))
        ? {
            id: asString(nestedValue(row, ["id", "event_id"])),
            eventId: asString(nestedValue(row, ["event_id", "id"])),
            name: asString(nestedValue(row, ["event_name", "name"])),
            eventDate: asString(nestedValue(row, ["event_date"])),
            eventTime: asString(nestedValue(row, ["event_time"])),
            markets: [],
            raw: row,
          }
        : null;

  return {
    tournamentId: asString(
      nestedValue(tournamentRecord, ["id", "tournament_id"], nestedValue(row, ["tournament_id"], ""))
    ),
    tournament:
      Object.keys(tournamentRecord).length > 0
        ? mapTournament(tournamentRecord)
        : null,
    eventId: asString(nestedValue(row, ["event_id"], mappedEvent?.eventId ?? "")),
    event: mappedEvent,
    odd1: asString(nestedValue(row, ["odd_1"], "-")),
    oddX: asString(nestedValue(row, ["odd_2"], "-")),
    odd2: asString(nestedValue(row, ["odd_3"], "-")),
    eventDate: asString(nestedValue(row, ["event_date"], mappedEvent?.eventDate ?? "")),
    eventTime: asString(nestedValue(row, ["event_time"], mappedEvent?.eventTime ?? "")),
  };
}

export async function fetchWeeklyCouponBootstrap() {
  const response = await GETREQUEST<unknown>("/admin/content-management/weekly-coupon/get-tournaments");
  const body = ensureSuccess(response, "Unable to load weekly coupon data");
  const tournaments = asArray(body.tournaments).map(mapTournament);
  const coupons = asArray(body.coupons).map(mapWeeklyCouponRow);
  const rows = [...coupons];

  while (rows.length < 49) {
    rows.push(blankWeeklyCouponRow());
  }

  return {
    tournaments,
    rows: rows.slice(0, 49),
  };
}

export async function fetchWeeklyCouponEvents(tournamentId: string) {
  const response = await GETREQUEST<unknown>(
    `/admin/content-management/weekly-coupon/get-events/${encodeURIComponent(tournamentId)}`
  );
  const body = ensureSuccess(response, "Unable to load weekly coupon events");
  const rows = Array.isArray(response.data) ? response.data : Array.isArray(body.data) ? body.data : [];
  return rows.map(mapWeeklyCouponEvent);
}

function serializeWeeklyCouponRow(row: WeeklyCouponRow) {
  return {
    tournament: row.tournament,
    event: row.event?.raw ?? row.event,
    event_id: row.eventId,
    odd_1: row.odd1,
    odd_2: row.oddX,
    odd_3: row.odd2,
    event_date: row.eventDate,
    event_time: row.eventTime,
  };
}

export async function saveWeeklyCoupon(rows: WeeklyCouponRow[]) {
  const response = await POSTREQUEST<unknown>(
    "/admin/content-management/weekly-coupon/save-coupon",
    rows.map(serializeWeeklyCouponRow)
  );
  return ensureSuccess(response, "Unable to save weekly coupon");
}

function mapSoccerSpecialMarket(value: unknown): SoccerSpecialMarket {
  const row = asRecord(value);
  return {
    id: asString(nestedValue(row, ["id", "odd_id"])),
    specialId: asString(nestedValue(row, ["soccer_special_id", "market_id"])),
    name: asString(nestedValue(row, ["name", "odd_name"])),
    odds: asString(nestedValue(row, ["odds"])),
  };
}

function mapSoccerSpecial(value: unknown): SoccerSpecial {
  const row = asRecord(value);
  return {
    id: asString(nestedValue(row, ["id"])),
    categoryId: asString(nestedValue(row, ["soccer_special_category_id", "category_id"])),
    eventId: asString(nestedValue(row, ["event_id"])),
    name: asString(nestedValue(row, ["name", "title"])),
    description: asString(nestedValue(row, ["description"])),
    status: asString(nestedValue(row, ["status"], "1")),
    startDate: asString(nestedValue(row, ["start_date"])),
    markets: asArray(row.markets).map(mapSoccerSpecialMarket),
  };
}

function mapSoccerSpecialCategory(value: unknown): SoccerSpecialCategory {
  const row = asRecord(value);
  return {
    id: asString(nestedValue(row, ["id"])),
    name: asString(nestedValue(row, ["name", "category_name"])),
    specials: asArray(row.specials).map(mapSoccerSpecial),
  };
}

export async function fetchSoccerSpecialCategories() {
  const response = await GETREQUEST<unknown>("/admin/content-management/specials/get-categories");
  if (!response.ok) {
    throw new Error(response.error || "Unable to load soccer special categories");
  }

  const data = Array.isArray(response.data)
    ? response.data
    : unwrapArray(unwrapBody(response));

  return data.map(mapSoccerSpecialCategory);
}

export async function saveSoccerSpecialCategory(payload: SoccerSpecialCategoryForm) {
  const response = await POSTREQUEST<unknown>(
    "/api/admin/content-management/specials/save-category",
    payload
  );
  return ensureSuccess(response, "Unable to save soccer special category");
}

export async function deleteSoccerSpecialCategory(id: string) {
  const response = await GETREQUEST<unknown>(
    `/api/admin/content-management/specials/category/${encodeURIComponent(id)}/delete`
  );
  return ensureSuccess(response, "Unable to delete soccer special category");
}

export async function saveSoccerSpecial(payload: SoccerSpecialForm) {
  const response = await POSTREQUEST<unknown>("/api/admin/content-management/specials", payload);
  return ensureSuccess(response, "Unable to save soccer special");
}

export async function deleteSoccerSpecial(id: string) {
  const response = await GETREQUEST<unknown>(
    `/api/admin/content-management/specials/${encodeURIComponent(id)}/delete`
  );
  return ensureSuccess(response, "Unable to delete soccer special");
}

export async function settleSoccerSpecial(eventId: string, payload: SoccerSpecialSettlement) {
  const response = await POSTREQUEST<unknown>(
    `/api/admin/content-management/specials/${encodeURIComponent(eventId)}/settle`,
    payload
  );
  return ensureSuccess(response, "Unable to settle soccer special");
}

export function buildSettlementPayload(special: SoccerSpecial): SoccerSpecialSettlement {
  return special.markets.map((market) => ({
    odd_name: market.name,
    odds: market.odds,
    odd_id: market.id,
    market_id: market.specialId || special.id,
    result: "2",
  }));
}

export function populateWeeklyCouponRow(
  row: WeeklyCouponRow,
  tournament: WeeklyCouponTournament | null,
  event: WeeklyCouponEvent | null
): WeeklyCouponRow {
  if (!event) {
    return {
      ...row,
      tournamentId: tournament?.id ?? row.tournamentId,
      tournament,
      eventId: "",
      event: null,
      odd1: "",
      oddX: "",
      odd2: "",
      eventDate: "",
      eventTime: "",
    };
  }

  return {
    ...row,
    tournamentId: tournament?.id ?? row.tournamentId,
    tournament,
    eventId: event.eventId,
    event,
    odd1: readOdd(event.markets, 1, "1"),
    oddX: readOdd(event.markets, 1, "X"),
    odd2: readOdd(event.markets, 1, "2"),
    eventDate: event.eventDate,
    eventTime: event.eventTime,
  };
}
