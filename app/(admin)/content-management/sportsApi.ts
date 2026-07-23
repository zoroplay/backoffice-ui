import { GETREQUEST, PUTREQUEST } from "@/utils/base_request";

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
