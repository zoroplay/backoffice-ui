import { DELETEREQUEST, GETREQUEST, POSTREQUEST } from "@/utils/base_request";

type AnyRecord = Record<string, unknown>;

export type SportOption = {
  sport_id?: string | number;
  sportId?: string | number;
  id?: string | number;
  sport_name?: string;
  sportName?: string;
  name?: string;
};

export type TournamentOption = {
  tournament_id?: string | number;
  tournamentID?: string | number;
  id?: string | number;
  name?: string;
  tournament_name?: string;
  tournamentName?: string;
};

export type TopTournament = {
  id?: string | number;
  tournament_name?: string;
  tournamentName?: string;
  name?: string;
  source?: string;
  priority?: string | number;
};

type CreateTopBetPayload = {
  sport_id: string | number;
  tournament_id: string | number;
  source: string;
  priority: number;
};

function clientId() {
  return String(process.env.NEXT_PUBLIC_CLIENT_ID ?? "");
}

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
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

function fixtureBase() {
  return envBase(
    "NEXT_PUBLIC_FIXTURE_API",
    "NEXT_PUBLIC_FIXTURE_API_URL",
    "NEXT_PUBLIC_BETTING_API",
    "NEXT_PUBLIC_BETTING_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );
}

function fixtureUrl(path: string) {
  const base = fixtureBase();
  if (!base) {
    throw new Error("Fixture API is not configured");
  }

  return `${base}/${path.replace(/^\/+/, "")}`;
}

function listFrom<T>(value: unknown) {
  if (Array.isArray(value)) return value as T[];

  const record = asRecord(value);
  if (Array.isArray(record.data)) return record.data as T[];
  if (Array.isArray(asRecord(record.data).data)) return asRecord(record.data).data as T[];

  return [] as T[];
}

function requestSucceeded(value: unknown) {
  const record = asRecord(value);
  return (
    record.success === true ||
    record.status === true ||
    record.ok === true ||
    record.status_code === 200 ||
    record.status_code === 201
  );
}

function responseMessage(value: unknown, fallback: string) {
  const record = asRecord(value);
  return String(record.message || record.description || record.error || fallback);
}

export async function fetchTopBets() {
  const response = await GETREQUEST<unknown>(
    `/admin/sports/${encodeURIComponent(clientId())}/top-bets`
  );
  if (!response.ok) {
    throw new Error(response.error ?? "Unable to load top bets");
  }

  return listFrom<TopTournament>(response.data);
}

export async function fetchTopBetSports() {
  const response = await GETREQUEST<unknown>(fixtureUrl("/sports"));
  if (!response.ok) {
    throw new Error(response.error ?? "Unable to load sports");
  }

  return listFrom<SportOption>(response.data);
}

export async function fetchTopBetTournaments(sportId: string) {
  const response = await GETREQUEST<unknown>(
    fixtureUrl(`/tournaments/${encodeURIComponent(sportId)}`)
  );
  if (!response.ok) {
    throw new Error(response.error ?? "Unable to load tournaments");
  }

  return listFrom<TournamentOption>(response.data);
}

export async function createTopBet(payload: CreateTopBetPayload) {
  const response = await POSTREQUEST<unknown>(
    `/admin/sports/${encodeURIComponent(clientId())}/top-bets`,
    payload
  );
  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to save top bet"));
  }

  return response.data;
}

export async function removeTopBet(id: string) {
  const response = await DELETEREQUEST<unknown>(
    `/admin/sports/${encodeURIComponent(clientId())}/top-bets/delete/${encodeURIComponent(id)}`
  );
  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to remove top bet"));
  }

  return response.data;
}
