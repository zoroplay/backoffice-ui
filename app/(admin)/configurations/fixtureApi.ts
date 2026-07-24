"use client";

import {
  DELETEREQUEST,
  GETREQUEST,
  PATCHREQUEST,
  POSTREQUEST,
  PUTREQUEST,
} from "@/utils/base_request";

type AnyRecord = Record<string, any>;

export type FixtureSport = {
  id: string;
  name: string;
  raw: AnyRecord;
};

export type FixturePriorityItem = {
  id: string;
  name: string;
  priority: number;
  boostedPriority: number;
  highlightPriority: number;
  raw: AnyRecord;
};

export type FixtureMarketOutcome = {
  id: string;
  name: string;
};

export type FixtureMarket = {
  id: string;
  sportId: string;
  name: string;
  specifier: string;
  priority: number;
  outcomes: FixtureMarketOutcome[];
  raw: AnyRecord;
};

export type FixtureMarketGroup = {
  id: string;
  sportId: string;
  name: string;
  groupName: string;
  priority: number;
  status: number;
  marketIds: string[];
  raw: AnyRecord;
};

export type HighlightMarket = {
  id: string;
  marketId: string;
  marketName: string;
  specifier: string;
  priority: number;
  outcomes: FixtureMarketOutcome[];
  raw: AnyRecord;
};

export type DerivedMarketSetting = {
  key: string;
  sportId: string;
  tournamentId: string;
  derivedMarketId: string;
  marketName: string;
  raw: AnyRecord;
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

function fixtureBase() {
  return envBase(
    "NEXT_PUBLIC_FIXTURE_API",
    "NEXT_PUBLIC_FIXTURE_API_URL",
    "NEXT_PUBLIC_BETTING_API",
    "NEXT_PUBLIC_BETTING_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );
}

function newApiBase() {
  return envBase(
    "NEXT_PUBLIC_NEW_API",
    "NEXT_PUBLIC_NEW_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );
}

function externalUrl(base: string, path: string) {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function fixtureUrl(path: string) {
  const base = fixtureBase();

  if (!base) {
    throw new Error("Fixture API is not configured");
  }

  return externalUrl(base, path);
}

function newApiUrl(path: string) {
  const base = newApiBase();

  if (!base) {
    throw new Error("New API base URL is not configured");
  }

  return externalUrl(base, path);
}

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
  if (value === null || value === undefined || value === "") return fallback;
  const parsed =
    typeof value === "string"
      ? Number(value.replace(/[^0-9.-]+/g, ""))
      : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function listFrom(value: unknown): AnyRecord[] {
  if (Array.isArray(value)) return value as AnyRecord[];

  const record = asRecord(value);
  if (Array.isArray(record.data)) return record.data as AnyRecord[];
  if (Array.isArray(record.data?.data)) return record.data.data as AnyRecord[];
  if (Array.isArray(record.sports)) return record.sports as AnyRecord[];
  if (Array.isArray(record.categories)) return record.categories as AnyRecord[];
  if (Array.isArray(record.tournaments)) return record.tournaments as AnyRecord[];
  if (Array.isArray(record.events)) return record.events as AnyRecord[];
  if (Array.isArray(record.fixtures)) return record.fixtures as AnyRecord[];
  return [];
}

function requestError(
  response: { ok: boolean; error?: string; data: unknown },
  fallback: string
) {
  const body = asRecord(response.data);
  return (
    response.error ||
    body.message ||
    body.error ||
    body.status_description ||
    fallback
  );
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

function dateValue() {
  return new Date().toISOString().slice(0, 10);
}

function fixtureSportFrom(value: unknown): FixtureSport {
  const record = asRecord(value);

  return {
    id: stringValue(record.sport_id ?? record.sportID ?? record.id),
    name: stringValue(
      record.sport_name ?? record.sportName ?? record.name ?? record.id
    ),
    raw: record,
  };
}

function priorityItemName(record: AnyRecord) {
  const home = stringValue(record.homeTeam ?? record.home_team ?? record.home);
  const away = stringValue(record.awayTeam ?? record.away_team ?? record.away);

  if (home || away) {
    return `${home} vs ${away}`.trim();
  }

  const category = stringValue(
    record.category_name ?? record.categoryName ?? record.country_name
  );
  const tournament = stringValue(
    record.tournament_name ?? record.tournamentName ?? record.name
  );

  if (category && tournament) {
    return `${category} - ${tournament}`;
  }

  return stringValue(
    record.name ??
      record.title ??
      record.categoryName ??
      record.category_name ??
      record.country_name ??
      record.eventName ??
      record.event_name,
    `Item ${stringValue(record.id)}`
  );
}

function priorityItemFrom(value: unknown, type: "category" | "tournament" | "fixture") {
  const record = asRecord(value);

  const id =
    type === "category"
      ? stringValue(record.categoryID ?? record.category_id ?? record.provider_id ?? record.id)
      : type === "tournament"
        ? stringValue(record.tournamentID ?? record.tournament_id ?? record.provider_id ?? record.id)
        : stringValue(
            record.fixtureID ??
              record.fixture_id ??
              record.matchID ??
              record.match_id ??
              record.gameID ??
              record.eventID ??
              record.id
          );

  return {
    id,
    name: priorityItemName(record),
    priority: numberValue(
      record.priority ??
        record.category_priority ??
        record.tournament_priority ??
        record.fixture_priority ??
        record.order
    ),
    boostedPriority: numberValue(
      record.boosted_priority ?? record.boostedPriority
    ),
    highlightPriority: numberValue(
      record.highlights_priority ??
        record.highlight_priority ??
        record.highlightPriority
    ),
    raw: record,
  } satisfies FixturePriorityItem;
}

function marketOutcomeFrom(value: unknown): FixtureMarketOutcome {
  const record = asRecord(value);
  return {
    id: stringValue(record.outcome_id ?? record.outcomeID ?? record.id),
    name: stringValue(record.outcome_name ?? record.outcomeName ?? record.name),
  };
}

function marketFrom(value: unknown): FixtureMarket {
  const record = asRecord(value);
  return {
    id: stringValue(record.market_id ?? record.marketID ?? record.id),
    sportId: stringValue(record.sport_id ?? record.sportID),
    name: stringValue(record.market_name ?? record.marketName ?? record.name),
    specifier: stringValue(record.specifier),
    priority: numberValue(record.priority),
    outcomes: Array.isArray(record.outcomes)
      ? record.outcomes.map(marketOutcomeFrom)
      : [],
    raw: record,
  };
}

function marketGroupFrom(value: unknown): FixtureMarketGroup {
  const record = asRecord(value);
  const markets = Array.isArray(record.markets) ? record.markets.map(asRecord) : [];

  return {
    id: stringValue(record.marketGroupID ?? record.id),
    sportId: stringValue(record.sportID ?? record.sport_id),
    name: stringValue(record.name ?? record.groupName),
    groupName: stringValue(record.groupName ?? record.name),
    priority: numberValue(record.priority),
    status: numberValue(record.status, 1),
    marketIds: Array.isArray(record.marketIDs)
      ? record.marketIDs.map((item) => stringValue(item))
      : markets.map((market) =>
          stringValue(market.market_id ?? market.marketID ?? market.id)
        ),
    raw: record,
  };
}

function highlightMarketFrom(value: unknown): HighlightMarket {
  const record = asRecord(value);

  return {
    id: stringValue(record.id ?? record.highlight_id ?? record.highlightID),
    marketId: stringValue(record.market_id ?? record.marketID ?? record.id),
    marketName: stringValue(
      record.market_name ?? record.marketName ?? record.name
    ),
    specifier: stringValue(record.specifier),
    priority: numberValue(record.priority, 1),
    outcomes: Array.isArray(record.outcomes)
      ? record.outcomes.map(marketOutcomeFrom)
      : [],
    raw: record,
  };
}

function derivedMarketSettingFrom(value: unknown, index: number) {
  const record = asRecord(value);

  return {
    key: `${stringValue(record.sport_id)}-${stringValue(record.tournament_id)}-${stringValue(record.derived_market_id)}-${index}`,
    sportId: stringValue(record.sport_id),
    tournamentId: stringValue(record.tournament_id),
    derivedMarketId: stringValue(record.derived_market_id),
    marketName: stringValue(
      record.market_name,
      `Derived Market ${stringValue(record.derived_market_id)}`
    ),
    raw: record,
  } satisfies DerivedMarketSetting;
}

export async function fetchFixtureSports() {
  const response = await GETREQUEST<any>(fixtureUrl("/sports"));

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load sports"));
  }

  return listFrom(response.data).map(fixtureSportFrom);
}

export async function fetchPriorityCategories(sportId: string, start = dateValue()) {
  const response = await GETREQUEST<any>(
    fixtureUrl(`/categories/${encodeURIComponent(sportId)}?start=${encodeURIComponent(start)}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load categories"));
  }

  return listFrom(response.data).map((item) => priorityItemFrom(item, "category"));
}

export async function fetchPriorityTournaments(
  sportId: string,
  start = dateValue(),
  end?: string
) {
  const params = new URLSearchParams({ start });
  if (end) params.set("end", end);

  const response = await GETREQUEST<any>(
    fixtureUrl(`/tournaments/${encodeURIComponent(sportId)}?${params.toString()}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load tournaments"));
  }

  return listFrom(response.data).map((item) => priorityItemFrom(item, "tournament"));
}

export async function fetchPriorityFixtures(
  sportId: string,
  tournamentId: string,
  start = dateValue()
) {
  const params = new URLSearchParams({
    page: "1",
    per_page: "500",
    tournament_id: tournamentId,
    match_id: "0",
    country_code: "all",
    match_live_status: "0",
    today: "0",
    upcoming: "0",
    boosted: "0",
    start,
  });

  const response = await GETREQUEST<any>(
    fixtureUrl(`/fixtures/${encodeURIComponent(sportId)}?${params.toString()}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load fixtures"));
  }

  return listFrom(response.data).map((item) => priorityItemFrom(item, "fixture"));
}

export async function saveCategoryPriority(
  sportId: string,
  categoryId: string,
  priority: number
) {
  const response = await PUTREQUEST<any>(
    fixtureUrl(
      `/category/${encodeURIComponent(sportId)}/${encodeURIComponent(categoryId)}/priority`
    ),
    { priority }
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save category priority"));
  }
}

export async function saveTournamentPriority(
  sportId: string,
  tournamentId: string,
  priority: number
) {
  const response = await PUTREQUEST<any>(
    fixtureUrl(
      `/tournament/${encodeURIComponent(sportId)}/${encodeURIComponent(tournamentId)}/priority`
    ),
    { priority }
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save tournament priority"));
  }
}

export async function saveFixturePriority(
  fixtureId: string,
  value: { priority?: number | null; boostedPriority?: number | null; highlightPriority?: number | null }
) {
  const requests: Promise<unknown>[] = [];

  if (value.priority !== undefined && value.priority !== null) {
    requests.push(
      PUTREQUEST<any>(
        fixtureUrl(`/match/${encodeURIComponent(fixtureId)}/priority/upcoming`),
        { priority: value.priority }
      ).then((response) => {
        if (!response.ok || !requestSucceeded(response.data)) {
          throw new Error(requestError(response, "Unable to save fixture priority"));
        }
      })
    );
  }

  if (value.boostedPriority !== undefined && value.boostedPriority !== null) {
    requests.push(
      PUTREQUEST<any>(
        fixtureUrl(`/match/${encodeURIComponent(fixtureId)}/priority/boosted`),
        { priority: value.boostedPriority }
      ).then((response) => {
        if (!response.ok || !requestSucceeded(response.data)) {
          throw new Error(requestError(response, "Unable to save boosted priority"));
        }
      })
    );
  }

  if (value.highlightPriority !== undefined && value.highlightPriority !== null) {
    requests.push(
      PUTREQUEST<any>(
        fixtureUrl(`/match/${encodeURIComponent(fixtureId)}/priority/highlight`),
        { priority: value.highlightPriority }
      ).then((response) => {
        if (!response.ok || !requestSucceeded(response.data)) {
          throw new Error(requestError(response, "Unable to save highlight priority"));
        }
      })
    );
  }

  await Promise.all(requests);
}

export async function deleteFixtureBoostedPriority(fixtureId: string) {
  const response = await DELETEREQUEST<any>(
    fixtureUrl(`/match/${encodeURIComponent(fixtureId)}/priority/boosted`)
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(
      requestError(response, "Unable to remove boosted priority")
    );
  }
}

export async function fetchFixtureMarkets(sportId?: string) {
  const query = sportId
    ? `?sport_id=${encodeURIComponent(sportId)}`
    : "";
  const response = await GETREQUEST<any>(fixtureUrl(`/markets${query}`));

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load markets"));
  }

  return listFrom(response.data).map(marketFrom);
}

export async function fetchFixtureMarketGroups(sportId: string) {
  const response = await GETREQUEST<any>(
    fixtureUrl(`/markets/groups?sport_id=${encodeURIComponent(sportId)}`)
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load market groups"));
  }

  return listFrom(response.data).map(marketGroupFrom);
}

export async function createFixtureMarketGroup(value: {
  sportId: string;
  name: string;
  priority: number;
  marketIds: string[];
}) {
  const response = await POSTREQUEST<any>(fixtureUrl("/markets/groups"), {
    sportID: value.sportId,
    name: value.name,
    priority: value.priority,
    marketIDs: value.marketIds,
  });

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save market group"));
  }
}

export async function updateFixtureMarketGroup(value: {
  id: string;
  sportId: string;
  name: string;
  priority: number;
  marketIds: string[];
}) {
  const response = await PATCHREQUEST<any>(
    fixtureUrl(`/markets/groups/${encodeURIComponent(value.id)}`),
    {
      id: value.id,
      sportID: value.sportId,
      name: value.name,
      priority: value.priority,
      marketIDs: value.marketIds,
    }
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to update market group"));
  }
}

export async function deleteFixtureMarketGroup(id: string) {
  const response = await DELETEREQUEST<any>(
    newApiUrl(`/admin/sports/market/group/${encodeURIComponent(id)}/delete`)
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to delete market group"));
  }
}

export async function updateFixtureMarketGroupStatus(value: {
  id: string;
  sportId: string;
  groupName: string;
  status: number;
}) {
  const response = await PUTREQUEST<any>(
    newApiUrl("/admin/sports/markets/groups/update"),
    {
      sportID: value.sportId,
      clientID: clientId(),
      groupName: value.groupName,
      id: value.id,
      status: value.status,
    }
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(
      requestError(response, "Unable to update market group status")
    );
  }
}

export async function fetchHighlightMarkets(sportId: string) {
  const response = await GETREQUEST<any>(
    fixtureUrl(`/highlights/market/${encodeURIComponent(sportId)}`)
  );

  if (!response.ok) {
    throw new Error(
      requestError(response, "Unable to load highlight markets")
    );
  }

  return listFrom(response.data).map(highlightMarketFrom);
}

export async function saveHighlightMarkets(
  sportId: string,
  rows: Array<{
    marketId: string;
    priority: number;
    specifier: string;
    outcomes: FixtureMarketOutcome[];
  }>
) {
  const response = await POSTREQUEST<any>(
    fixtureUrl(`/highlights/market/${encodeURIComponent(sportId)}`),
    rows.map((row) => ({
      market_id: Number(row.marketId),
      priority: row.priority,
      specifier: row.specifier,
      outcomes: row.outcomes.map((outcome) => ({
        outcome_id: String(outcome.id),
        outcome_name: outcome.name,
      })),
    }))
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save highlight markets"));
  }
}

export async function deleteHighlightMarket(id: string) {
  const response = await DELETEREQUEST<any>(
    fixtureUrl(`/highlights/market/${encodeURIComponent(id)}`)
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(
      requestError(response, "Unable to delete highlight market")
    );
  }
}

export async function fetchDerivedMarketSettings() {
  const response = await GETREQUEST<any>(fixtureUrl("/derived_markets"));

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load derived markets"));
  }

  return listFrom(response.data).map(derivedMarketSettingFrom);
}

export async function saveDerivedMarketSettings(
  rows: Array<{
    derivedMarketId: string;
    sportId: string;
    tournamentId: string;
  }>
) {
  const response = await POSTREQUEST<any>(
    fixtureUrl("/derived_markets"),
    rows.map((row) => ({
      derived_market_id: Number(row.derivedMarketId),
      sport_id: Number(row.sportId),
      tournament_id: Number(row.tournamentId),
    }))
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save derived markets"));
  }
}
