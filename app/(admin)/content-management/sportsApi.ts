import { DELETEREQUEST, GETREQUEST, PUTREQUEST } from "@/utils/base_request";

type AnyRecord = Record<string, any>;

export type ManagedTournament = {
  id: string;
  tournamentID: string;
  tournamentName: string;
  allGames: number;
  oddsMargin: number;
  enableCashout: boolean;
  status: boolean;
  combinability: string;
  raw: AnyRecord;
};

export type ManagedCategory = {
  id: string;
  categoryID: string;
  categoryName: string;
  tournaments: ManagedTournament[];
  raw: AnyRecord;
};

export type ManagedSport = {
  id: string;
  sportID: string;
  sportName: string;
  categories: ManagedCategory[];
  raw: AnyRecord;
};

export type ManagedEvent = {
  id: string;
  matchID: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  highlighted: boolean;
  status: number;
  raw: AnyRecord;
};

export type ManagedMarketOutcome = {
  marketID: string;
  outcomeID: string;
  outcomeName: string;
  odds: string;
  status: number;
  specifier: string;
  raw: AnyRecord;
};

export type ManagedMarket = {
  marketID: string;
  marketName: string;
  priority: number;
  specifier: string;
  outcomes: ManagedMarketOutcome[];
  raw: AnyRecord;
};

export type ManagedFixture = {
  matchID: string;
  name: string;
  date: string;
  outcomes: ManagedMarketOutcome[];
  raw: AnyRecord;
};

export type ManagedOddsOverride = {
  matchID: string;
  matchName: string;
  homeTeam: string;
  awayTeam: string;
  sportName: string;
  tournamentName: string;
  matchDate: string;
  marketID: string;
  marketName: string;
  outcomeID: string;
  outcomeName: string;
  customOdds: string;
  specifier: string;
  active: boolean;
  raw: AnyRecord;
};

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function stringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function numberValue(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function booleanValue(value: unknown, fallback = false) {
  if (typeof value === "boolean") return value;
  if (value === 1 || value === "1" || value === "true") return true;
  if (value === 0 || value === "0" || value === "false") return false;
  return fallback;
}

function requestSucceeded(value: unknown) {
  const record = asRecord(value);
  return (
    record.success === true ||
    record.status === true ||
    record.status_code === 200 ||
    record.status_code === 201
  );
}

function tournamentFrom(value: unknown): ManagedTournament {
  const record = asRecord(value);

  return {
    id: stringValue(record.tournamentID ?? record.id),
    tournamentID: stringValue(record.tournamentID ?? record.id),
    tournamentName: stringValue(record.tournamentName ?? record.name),
    allGames: numberValue(record.allGames),
    oddsMargin: numberValue(record.oddsMargin ?? record.margin),
    enableCashout: booleanValue(record.enableCashout, true),
    status: booleanValue(record.status, true),
    combinability: stringValue(record.combinability, "single"),
    raw: record,
  };
}

function categoryFrom(value: unknown): ManagedCategory {
  const record = asRecord(value);

  return {
    id: stringValue(record.categoryID ?? record.id),
    categoryID: stringValue(record.categoryID ?? record.id),
    categoryName: stringValue(record.categoryName ?? record.name),
    tournaments: Array.isArray(record.tournaments)
      ? record.tournaments.map(tournamentFrom)
      : [],
    raw: record,
  };
}

function sportFrom(value: unknown): ManagedSport {
  const record = asRecord(value);

  return {
    id: stringValue(record.sportID ?? record.id),
    sportID: stringValue(record.sportID ?? record.id),
    sportName: stringValue(record.sportName ?? record.name),
    categories: Array.isArray(record.categories)
      ? record.categories.map(categoryFrom)
      : [],
    raw: record,
  };
}

function eventFrom(value: unknown): ManagedEvent {
  const record = asRecord(value);

  return {
    id: stringValue(record.matchID ?? record.id),
    matchID: stringValue(record.matchID ?? record.id),
    eventName: stringValue(record.eventName ?? record.name),
    eventDate: stringValue(record.eventDate),
    eventTime: stringValue(record.eventTime),
    highlighted: booleanValue(record.highlighted),
    status: numberValue(record.status, 0),
    raw: record,
  };
}

function marketOutcomeFrom(value: unknown): ManagedMarketOutcome {
  const record = asRecord(value);

  return {
    marketID: stringValue(record.marketID ?? record.market_id),
    outcomeID: stringValue(record.outcomeID ?? record.outcome_id ?? record.id),
    outcomeName: stringValue(record.outcomeName ?? record.name),
    odds: stringValue(record.odds),
    status: numberValue(record.status, 0),
    specifier: stringValue(record.specifier),
    raw: record,
  };
}

function marketFrom(value: unknown): ManagedMarket {
  const record = asRecord(value);

  return {
    marketID: stringValue(record.marketID ?? record.provider_id ?? record.id),
    marketName: stringValue(record.marketName ?? record.name),
    priority: numberValue(record.priority, 9999),
    specifier: stringValue(record.specifier),
    outcomes: Array.isArray(record.outcomes)
      ? record.outcomes.map(marketOutcomeFrom)
      : [],
    raw: record,
  };
}

function fixtureFrom(value: unknown): ManagedFixture {
  const record = asRecord(value);

  return {
    matchID: stringValue(record.matchID ?? record.match_id ?? record.id),
    name: stringValue(record.name ?? record.eventName),
    date: stringValue(record.date ?? record.eventDate),
    outcomes: Array.isArray(record.outcomes)
      ? record.outcomes.map(marketOutcomeFrom)
      : [],
    raw: record,
  };
}

function oddsOverrideFrom(value: unknown): ManagedOddsOverride {
  const record = asRecord(value);

  return {
    matchID: stringValue(record.matchID),
    matchName: stringValue(record.matchName),
    homeTeam: stringValue(record.homeTeam),
    awayTeam: stringValue(record.awayTeam),
    sportName: stringValue(record.sportName),
    tournamentName: stringValue(record.tournamentName),
    matchDate: stringValue(record.matchDate),
    marketID: stringValue(record.marketID),
    marketName: stringValue(record.marketName),
    outcomeID: stringValue(record.outcomeID),
    outcomeName: stringValue(record.outcomeName),
    customOdds: stringValue(record.customOdds),
    specifier: stringValue(record.specifier),
    active: booleanValue(record.active),
    raw: record,
  };
}

async function getJsonOrThrow(path: string) {
  const response = await GETREQUEST<unknown>(path);

  if (!response.ok) {
    throw new Error(response.error ?? "Request failed");
  }

  return asRecord(response.data);
}

export async function fetchManagedSports() {
  try {
    const body = await getJsonOrThrow("/admin/sports/all");
    return Array.isArray(body.sports) ? body.sports.map(sportFrom) : [];
  } catch {
    const body = await getJsonOrThrow("/sports/all");
    return Array.isArray(body.sports) ? body.sports.map(sportFrom) : [];
  }
}

export async function fetchManagedCategories(sportId: string) {
  const body = await getJsonOrThrow(`/admin/sports/${sportId}/categories`);
  return Array.isArray(body.categories) ? body.categories.map(categoryFrom) : [];
}

export async function fetchManagedTournaments(categoryId: string) {
  const body = await getJsonOrThrow(
    `/admin/sports/categories/${categoryId}/tournaments`
  );
  return Array.isArray(body.tournaments)
    ? body.tournaments.map(tournamentFrom)
    : [];
}

export async function fetchTournamentEvents(tournamentId: string) {
  const body = await getJsonOrThrow(`/admin/sports/tournaments/${tournamentId}/events`);
  return Array.isArray(body.events) ? body.events.map(eventFrom) : [];
}

export async function fetchManagedMarkets(sportId: string, groupId?: string | null) {
  const clientId = process.env.NEXT_PUBLIC_CLIENT_ID ?? "";
  const body = await getJsonOrThrow(
    `/admin/sports/${clientId}/markets/list?sport_id=${encodeURIComponent(
      sportId
    )}&group_id=${encodeURIComponent(groupId ?? "")}`
  );
  const rows = Array.isArray(body.data)
    ? body.data
    : Array.isArray(body.markets)
      ? body.markets
      : [];
  return rows.map(marketFrom);
}

export async function fetchManagedFixtures(
  tournamentId: string,
  sportId: string,
  markets = ""
) {
  const body = await getJsonOrThrow(
    `/sports/get-fixtures/${tournamentId}?sportID=${encodeURIComponent(
      sportId
    )}&source=admin&period=all&markets=${encodeURIComponent(markets)}`
  );
  return Array.isArray(body.fixtures) ? body.fixtures.map(fixtureFrom) : [];
}

export async function updateManagedEvent(payload: {
  matchID: string;
  value: boolean;
  type: 0 | 1;
}) {
  const response = await PUTREQUEST<unknown>(
    "/admin/sports/fixtures/status/update",
    payload
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to update event");
  }

  return asRecord(response.data);
}

export async function updateManagedOdds(payload: {
  marketID: string;
  matchID: string;
  oddID: string;
  odds: string;
  specifier: string;
}) {
  const response = await PUTREQUEST<unknown>("/admin/sports/odds/update", payload);

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to update odds");
  }

  return asRecord(response.data);
}

export async function updateTournamentOddsMargin(
  tournamentId: string,
  payload: {
    margin: number;
    combinability: string;
    status: boolean;
    enableCashout: boolean;
  }
) {
  const response = await PUTREQUEST<unknown>(
    `/admin/sports/tournaments/${tournamentId}/margins`,
    payload
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to update tournament settings");
  }

  return asRecord(response.data);
}

export async function fetchManagedOddsOverrides(params: {
  limit: number;
  offset: number;
  matchID?: string;
  active?: boolean;
}) {
  const query = new URLSearchParams();
  query.set("limit", String(params.limit));
  query.set("offset", String(params.offset));
  if (params.matchID) query.set("matchID", params.matchID);
  if (typeof params.active === "boolean") {
    query.set("active", String(params.active));
  }

  const body = await getJsonOrThrow(`/admin/sports/odds/overrides?${query.toString()}`);
  const rows = Array.isArray(body.overrides) ? body.overrides.map(oddsOverrideFrom) : [];

  return {
    overrides: rows,
    total: numberValue(body.total, rows.length),
  };
}

export async function deleteManagedOddsOverride(payload: {
  matchID: string;
  marketID: string;
  outcomeID: string;
  specifier: string;
}) {
  const response = await DELETEREQUEST<unknown>("/admin/sports/odds/overrides", payload);

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? "Unable to delete custom odds override");
  }

  return asRecord(response.data);
}
