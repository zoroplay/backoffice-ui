"use client";

import {
  asRecord,
  toNumber,
  type AnyRecord,
} from "@/app/(admin)/tickets/components/ticketApiHelpers";
import {
  fetchMarketSettingsSports,
  type SettingsSport,
} from "@/app/(admin)/content-management/markets-manager/api";
import { POSTREQUEST } from "@/utils/base_request";

export type RiskReportMode = "liability" | "profitability";

export type RiskFilters = {
  from: string;
  to: string;
  type: "" | "pre" | "live";
  sport: string;
  market: string;
};

export type RiskReportRow = {
  id: string;
  sport: string;
  tournament: string;
  event: string;
  date: string;
  marketName: string;
  oddName: string;
  price: number;
  betCount: number;
  stake: number;
  winnings: number;
  marketStatus: number;
  fixtureId: string;
  marketId: string;
  raw: AnyRecord;
};

function messageFrom(value: unknown, fallback: string) {
  const body = asRecord(value);
  return String(body.message || body.error || body.description || fallback);
}

function riskDateTime(date: Date, endOfDay = false) {
  const value = new Date(date);
  value.setHours(endOfDay ? 23 : 0, endOfDay ? 59 : 0, 0, 0);
  const yyyy = value.getFullYear();
  const mm = String(value.getMonth() + 1).padStart(2, "0");
  const dd = String(value.getDate()).padStart(2, "0");
  const hh = String(value.getHours()).padStart(2, "0");
  const mi = String(value.getMinutes()).padStart(2, "0");
  const ss = String(value.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}

export function defaultRiskFilters(): RiskFilters {
  const today = new Date();
  return {
    from: riskDateTime(today, false),
    to: riskDateTime(today, true),
    type: "",
    sport: "",
    market: "",
  };
}

function requestPath(mode: RiskReportMode) {
  return mode === "liability"
    ? "/api/sports/bets/liability"
    : "/api/sports/bets/profitability";
}

function rowsFrom(body: unknown) {
  const record = asRecord(body);
  if (Array.isArray(record.data)) return record.data.map(asRecord);
  if (Array.isArray(body)) return body.map(asRecord);
  return [];
}

function mapRiskRow(record: AnyRecord): RiskReportRow {
  return {
    id: String(
      record.id ??
        `${record.fixture_id ?? "fixture"}-${record.market_id ?? "market"}-${
          record.odd_id ?? record.odd_name ?? record.market_name ?? record.event ?? Math.random()
        }`
    ),
    sport: String(record.sport ?? ""),
    tournament: String(record.tournament ?? ""),
    event: String(record.event ?? ""),
    date: String(record.date ?? ""),
    marketName: String(record.market_name ?? record.market ?? ""),
    oddName: String(record.odd_name ?? record.selection ?? ""),
    price: toNumber(record.price),
    betCount: toNumber(record.bet_count ?? record.betCount),
    stake: toNumber(record.stake),
    winnings: toNumber(record.winnings ?? record.potentialWinnings),
    marketStatus: toNumber(record.market_status, 0),
    fixtureId: String(record.fixture_id ?? ""),
    marketId: String(record.market_id ?? ""),
    raw: record,
  };
}

export async function fetchRiskSports() {
  return fetchMarketSettingsSports();
}

export async function fetchRiskReport(mode: RiskReportMode, filters: RiskFilters) {
  const response = await POSTREQUEST<unknown>(requestPath(mode), filters);

  if (!response.ok) {
    throw new Error(response.error || messageFrom(response.data, `Unable to fetch ${mode} report`));
  }

  return rowsFrom(response.data).map(mapRiskRow);
}

export async function disableRiskMarket(fixtureId: string, marketId: string) {
  const response = await POSTREQUEST<unknown>(
    "/api/admin/content-management/fixture/markets/disable",
    {
      fixture_id: fixtureId,
      market_id: marketId,
    }
  );

  if (!response.ok || asRecord(response.data).success === false) {
    throw new Error(response.error || messageFrom(response.data, "Unable to disable market"));
  }

  return messageFrom(response.data, "Market has been disabled");
}

export type { SettingsSport };
