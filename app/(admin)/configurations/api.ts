"use client";

import {
  DELETEREQUEST,
  GETREQUEST,
  PATCHREQUEST,
  POSTREQUEST,
} from "@/utils/base_request";

type AnyRecord = Record<string, any>;

function clientId() {
  return String(process.env.NEXT_PUBLIC_CLIENT_ID ?? "");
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

function boolValue(value: unknown) {
  return value === true || value === 1 || value === "1";
}

function listFrom(value: unknown): AnyRecord[] {
  if (Array.isArray(value)) return value as AnyRecord[];

  const record = asRecord(value);
  if (Array.isArray(record.data)) return record.data as AnyRecord[];
  if (Array.isArray(record.data?.data)) return record.data.data as AnyRecord[];
  if (Array.isArray(record.providers)) return record.providers as AnyRecord[];
  return [];
}

function valuesFrom(value: unknown): AnyRecord[] {
  if (Array.isArray(value)) return value as AnyRecord[];

  const record = asRecord(value);
  if (Array.isArray(record.data)) return record.data as AnyRecord[];
  if (Array.isArray(record.data?.data)) return record.data.data as AnyRecord[];

  const source = record.data ?? record;
  if (Array.isArray(source)) return source as AnyRecord[];

  return Object.values(asRecord(source)).map((entry) => asRecord(entry));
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

function externalBase(...keys: string[]) {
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

async function requestExternalJson<T>(path: string): Promise<T> {
  const base = externalBase(
    "NEXT_PUBLIC_CASINO_API",
    "NEXT_PUBLIC_CASINO_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );

  if (!base) {
    throw new Error("Casino API base URL is not configured");
  }

  const response = await fetch(externalUrl(base, path));
  const body = (await response.json().catch(() => null)) as T | null;

  if (!response.ok) {
    const message =
      asRecord(body).message ||
      asRecord(body).error ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return body as T;
}

export type PaymentMethodRecord = {
  id: string;
  title: string;
  provider: string;
  publicKey: string;
  secretKey: string;
  liveKey: string;
  merchantId: string;
  baseUrl: string;
  status: boolean;
  forDisbursement: boolean;
  raw: AnyRecord;
};

export type PaymentMethodPayload = {
  id?: string;
  title: string;
  provider: string;
  publicKey: string;
  secretKey: string;
  liveKey: string;
  merchantId: string;
  baseUrl: string;
  forDisbursement: boolean;
  status?: boolean;
};

function paymentMethodFrom(value: unknown): PaymentMethodRecord {
  const record = asRecord(value);

  return {
    id: stringValue(record.id),
    title: stringValue(record.title ?? record.name),
    provider: stringValue(record.provider),
    publicKey: stringValue(record.publicKey ?? record.public_key),
    secretKey: stringValue(record.secretKey ?? record.secret_key),
    liveKey: stringValue(record.liveKey ?? record.live_key),
    merchantId: stringValue(record.merchantId ?? record.merchant_id),
    baseUrl: stringValue(record.baseUrl ?? record.base_url),
    status: boolValue(record.status),
    forDisbursement: boolValue(
      record.forDisbursement ?? record.for_disbursement
    ),
    raw: record,
  };
}

export async function fetchPaymentMethods() {
  const response = await GETREQUEST<any>(
    `/admin/wallet/payment-methods/${encodeURIComponent(clientId())}`
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load payment methods"));
  }

  return listFrom(response.data).map(paymentMethodFrom);
}

export async function createPaymentMethod(payload: PaymentMethodPayload) {
  const response = await POSTREQUEST<any>("/admin/wallet/payment-methods", {
    clientId: clientId(),
    title: payload.title,
    provider: payload.provider,
    publicKey: payload.publicKey,
    liveKey: payload.liveKey,
    secretKey: payload.secretKey,
    merchantId: payload.merchantId,
    baseUrl: payload.baseUrl,
    forDisbursement: payload.forDisbursement ? 1 : 0,
  });

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save payment method"));
  }

  return asRecord(response.data);
}

export async function updatePaymentMethod(payload: PaymentMethodPayload) {
  const response = await PATCHREQUEST<any>(
    "/admin/wallet/update/payment-method",
    {
      id: payload.id,
      clientId: clientId(),
      title: payload.title,
      status: payload.status ? 1 : 0,
      provider: payload.provider,
      secretKey: payload.secretKey,
      publicKey: payload.publicKey,
      liveKey: payload.liveKey,
      merchantId: payload.merchantId,
      baseUrl: payload.baseUrl,
      forDisbursement: payload.forDisbursement ? 1 : 0,
    }
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to update payment method"));
  }

  return asRecord(response.data);
}

export async function deletePaymentMethod(id: string) {
  const response = await DELETEREQUEST<any>(
    `/admin/wallet/payment-method/${encodeURIComponent(clientId())}?id=${encodeURIComponent(id)}`
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to delete payment method"));
  }

  return asRecord(response.data);
}

export type GameProvider = {
  id: string;
  slug: string;
  name: string;
  raw: AnyRecord;
};

export type GameKeyRow = {
  id: string;
  provider: string;
  option: string;
  value: string;
  raw: AnyRecord;
};

function gameProviderFrom(value: unknown): GameProvider {
  const record = asRecord(value);
  return {
    id: stringValue(record.id),
    slug: stringValue(record.slug),
    name: stringValue(record.name ?? record.title ?? record.slug),
    raw: record,
  };
}

function gameKeyFrom(value: unknown): GameKeyRow {
  const record = asRecord(value);
  return {
    id: stringValue(record.id),
    provider: stringValue(record.provider),
    option: stringValue(record.option),
    value: stringValue(record.value),
    raw: record,
  };
}

export async function fetchCasinoProviders() {
  const body = await requestExternalJson<any>("/client/casino_dropdown/providers");
  return listFrom(body).map(gameProviderFrom);
}

export async function fetchGameKeys() {
  const response = await GETREQUEST<any>(
    `/admin/games/game-keys?clientId=${encodeURIComponent(clientId())}`
  );

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load game keys"));
  }

  return valuesFrom(response.data).map(gameKeyFrom);
}

export async function saveGameKeys(rows: GameKeyRow[]) {
  const response = await POSTREQUEST<any>("/admin/games/add-game-key", {
    clientId: clientId(),
    keys: rows.map((row) => ({
      id: row.id || undefined,
      provider: row.provider,
      option: row.option,
      value: row.value,
    })),
  });

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save game keys"));
  }

  return asRecord(response.data);
}

export async function deleteGameKey(id: string) {
  const response = await DELETEREQUEST<any>(
    `/admin/games/delete-game-key?id=${encodeURIComponent(id)}`
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to delete game key"));
  }

  return asRecord(response.data);
}

export type CommissionBonusGroupRow = {
  group: string;
  min_sel: string;
  max_sel: string;
  rate_is_less: string;
  rate_is_more: string;
  rate: string;
  target_stake: string;
  target_coupon: string;
};

function commissionBonusGroupFrom(
  value: unknown,
  index: number
): CommissionBonusGroupRow {
  const record = asRecord(value);
  return {
    group: String.fromCharCode(65 + index),
    min_sel: stringValue(record.min_sel),
    max_sel: stringValue(record.max_sel),
    rate_is_less: stringValue(record.rate_is_less),
    rate_is_more: stringValue(record.rate_is_more),
    rate: stringValue(record.rate),
    target_stake: stringValue(record.target_stake),
    target_coupon: stringValue(record.target_coupon),
  };
}

export function blankCommissionBonusGroup(group: string): CommissionBonusGroupRow {
  return {
    group,
    min_sel: "",
    max_sel: "",
    rate_is_less: "",
    rate_is_more: "",
    rate: "",
    target_stake: "",
    target_coupon: "",
  };
}

export function minimumCommissionBonusGroups() {
  return ["A", "B", "C", "D"].map(blankCommissionBonusGroup);
}

export async function fetchCommissionBonusGroups() {
  const response = await GETREQUEST<any>("/commissions/bonus-groups");

  if (!response.ok) {
    throw new Error(
      requestError(response, "Unable to load commission bonus groups")
    );
  }

  const rows = listFrom(response.data).map(commissionBonusGroupFrom);
  return rows.length ? rows : minimumCommissionBonusGroups();
}

export async function saveCommissionBonusGroups(
  rows: CommissionBonusGroupRow[]
) {
  const response = await POSTREQUEST<any>("/commissions/bonus-groups", rows);

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(
      requestError(response, "Unable to save commission bonus groups")
    );
  }

  return asRecord(response.data);
}
