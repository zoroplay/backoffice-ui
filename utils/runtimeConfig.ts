const STAGING_API_BASE_URL = "https://stag.sportsbookengine.com/api/v2";
const STAGING_BETTING_API_URL = "https://bet.staging.sportsbookengine.com/v1";
const STAGING_FIXTURE_API_URL = "https://fixture.sportsbookengine.com";
const STAGING_CASINO_API_URL = "https://clientapi.sportsbookengine.com";
const STAGING_CLIENT_ID = "4";
const STAGING_SITE_KEY = "SBE";

function firstDefined(...values: Array<string | undefined>) {
  return values.find((value) => typeof value === "string" && value.trim().length > 0) ?? "";
}

export function appMode() {
  return firstDefined(process.env.NEXT_PUBLIC_APP_MODE) || "client";
}

export function isGlobalMode() {
  return appMode() === "global";
}

export function apiBaseUrl() {
  return firstDefined(
    process.env.NEXT_PUBLIC_BASE_URL,
    process.env.NEXT_PUBLIC_NEW_API,
    process.env.newAPI,
    STAGING_API_BASE_URL
  );
}

export function bettingApiUrl() {
  return firstDefined(
    process.env.NEXT_PUBLIC_BETTING_API,
    process.env.NEXT_PUBLIC_BETTING_API_URL,
    STAGING_BETTING_API_URL
  );
}

export function fixtureApiUrl() {
  return firstDefined(
    process.env.NEXT_PUBLIC_FIXTURE_API,
    process.env.NEXT_PUBLIC_FIXTURE_API_URL,
    STAGING_FIXTURE_API_URL
  );
}

export function casinoApiUrl() {
  return firstDefined(
    process.env.NEXT_PUBLIC_CASINO_API,
    process.env.NEXT_PUBLIC_CASINO_API_URL,
    STAGING_CASINO_API_URL
  );
}

export function clientId() {
  if (isGlobalMode()) return "";
  return firstDefined(
    process.env.NEXT_PUBLIC_CLIENT_ID,
    process.env.clientId,
    STAGING_CLIENT_ID
  );
}

export function siteKey() {
  if (isGlobalMode()) return "";
  return firstDefined(
    process.env.NEXT_PUBLIC_SITE_KEY,
    process.env.siteKey,
    STAGING_SITE_KEY
  ); 
}

export function clientCode() {
  if (isGlobalMode()) return "";
  return firstDefined(process.env.NEXT_PUBLIC_CLIENT_CODE);
}

