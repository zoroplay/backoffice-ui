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

export type TipsterSettingRow = {
  id: string;
  min_amount: string;
  max_amount: string;
  rebet_count: string;
};

function tipsterSettingFrom(value: unknown, index: number): TipsterSettingRow {
  const record = asRecord(value);
  return {
    id: stringValue(record.id, `tipster-${index + 1}`),
    min_amount: stringValue(record.min_amount, "0"),
    max_amount: stringValue(record.max_amount, "0"),
    rebet_count: stringValue(record.rebet_count, "0"),
  };
}

export function blankTipsterSettingRow(index = Date.now()) {
  return {
    id: `tipster-${index}`,
    min_amount: "0",
    max_amount: "0",
    rebet_count: "0",
  };
}

export async function fetchTipsterSettings() {
  const response = await GETREQUEST<any>("/admin/settings/tipsters");

  if (!response.ok) {
    throw new Error(requestError(response, "Unable to load tipster settings"));
  }

  return listFrom(response.data).map(tipsterSettingFrom);
}

export async function saveTipsterSettings(rows: TipsterSettingRow[]) {
  const response = await POSTREQUEST<any>("/admin/settings/tipsters", {
    items: rows.map((row) => ({
      min_amount: row.min_amount,
      max_amount: row.max_amount,
      rebet_count: row.rebet_count,
    })),
  });

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(requestError(response, "Unable to save tipster settings"));
  }

  return asRecord(response.data);
}

export type ExposureMonitorSettings = {
  monitor_type: string;
  amount_range: string;
  notification_email: string;
  completion_percent: string;
  page_size: string;
  refresh_time: string;
};

export const defaultExposureMonitorSettings: ExposureMonitorSettings = {
  monitor_type: "",
  amount_range: "",
  notification_email: "",
  completion_percent: "",
  page_size: "50",
  refresh_time: "30000",
};

export async function fetchExposureMonitorSettings() {
  const response = await GETREQUEST<any>(
    "/admin/settings?category=exposure-monitor"
  );

  if (!response.ok) {
    throw new Error(
      requestError(response, "Unable to load exposure monitor settings")
    );
  }

  return listFrom(response.data).reduce<ExposureMonitorSettings>((result, entry) => {
    const option = stringValue(entry.option);
    const value = stringValue(entry.value);

    if (option in result) {
      result[option as keyof ExposureMonitorSettings] = value;
    }

    return result;
  }, { ...defaultExposureMonitorSettings });
}

export async function saveExposureMonitorSettings(
  value: ExposureMonitorSettings
) {
  const response = await POSTREQUEST<any>("/admin/settings/exposure-monitor", {
    monitor_type: value.monitor_type,
    amount_range: value.amount_range,
    notification_email: value.notification_email,
    completion_percent: value.completion_percent,
    page_size: value.page_size,
    refresh_time: value.refresh_time,
  });

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(
      requestError(response, "Unable to save exposure monitor settings")
    );
  }

  return asRecord(response.data);
}

function newApiPath(path: string) {
  const base = externalBase(
    "NEXT_PUBLIC_NEW_API",
    "NEXT_PUBLIC_NEW_API_URL",
    "NEXT_PUBLIC_BASE_URL"
  );

  return base ? externalUrl(base, path) : path;
}

type PaginatedMeta = {
  page: number;
  perPage: number;
  total: number;
  lastPage: number;
};

export type TrustThresholdSetting = {
  userId: string;
  username: string;
  clientId: string;
  trustBalance: number;
  liabilityThreshold: number;
  amountUsed: number;
  amountOwed: number;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type TrustActivityLog = {
  id: string;
  clientId: string;
  agentId: string;
  username: string;
  activity: string;
  actionBy: string;
  amount: number;
  liabilityThreshold: number;
  description: string;
  createdAt: string;
};

export type TrustAgentOption = {
  id: string;
  username: string;
  label: string;
};

export type TrustSettlementUser = {
  id: string;
  username: string;
};

export type TrustSettlementResult = {
  message: string;
  availableBalance: number;
  trustBalance: number;
  liabilityThreshold: number;
  amountUsed: number;
  amountOwed: number;
};

function numberValue(value: unknown, fallback = 0) {
  const normalized =
    typeof value === "string"
      ? Number(value.replace(/[^0-9.-]+/g, ""))
      : Number(value);
  return Number.isFinite(normalized) ? normalized : fallback;
}

function responseList(value: unknown) {
  const record = asRecord(value);
  const data = record.data ?? value;

  if (Array.isArray(data)) return data.map(asRecord);
  if (Array.isArray(asRecord(data).data)) return asRecord(data).data.map(asRecord);
  if (Array.isArray(asRecord(data).items)) return asRecord(data).items.map(asRecord);
  return [];
}

function responseMeta(value: unknown, fallbackPage = 1, fallbackPerPage = 20): PaginatedMeta {
  const record = asRecord(value);
  const data = asRecord(record.data);
  const meta = asRecord(data.meta ?? record.meta);

  return {
    page: numberValue(record.page ?? record.current_page ?? meta.current_page, fallbackPage),
    perPage: numberValue(
      record.perPage ?? record.per_page ?? meta.per_page,
      fallbackPerPage
    ),
    total: numberValue(record.total ?? meta.total, 0),
    lastPage: numberValue(
      record.lastPage ?? record.last_page ?? meta.lastPage ?? meta.last_page,
      1
    ),
  };
}

function trustThresholdSettingFrom(value: unknown): TrustThresholdSetting {
  const record = asRecord(value);
  return {
    userId: stringValue(record.userId ?? record.user_id ?? record.id),
    username: stringValue(record.username ?? record.userName),
    clientId: stringValue(record.clientId ?? record.client_id, clientId()),
    trustBalance: numberValue(record.trustBalance ?? record.trust_balance),
    liabilityThreshold: numberValue(
      record.liabilityThreshold ?? record.liability_threshold
    ),
    amountUsed: numberValue(record.amountUsed ?? record.amount_used),
    amountOwed: numberValue(record.amountOwed ?? record.amount_owed),
    status: stringValue(record.status),
    createdAt: stringValue(record.createdAt ?? record.created_at),
    updatedAt: stringValue(record.updatedAt ?? record.updated_at),
  };
}

function trustActivityLogFrom(value: unknown): TrustActivityLog {
  const record = asRecord(value);
  return {
    id: stringValue(
      record.id ??
        `${record.agentId ?? record.agent_id ?? ""}-${record.createdAt ?? record.created_at ?? ""}-${record.activity ?? ""}`
    ),
    clientId: stringValue(record.clientId ?? record.client_id, clientId()),
    agentId: stringValue(record.agentId ?? record.agent_id),
    username: stringValue(record.username ?? record.userName),
    activity: stringValue(record.activity),
    actionBy: stringValue(record.actionBy ?? record.action_by),
    amount: numberValue(record.amount),
    liabilityThreshold: numberValue(
      record.liabilityThreshold ?? record.liability_threshold
    ),
    description: stringValue(record.description),
    createdAt: stringValue(record.createdAt ?? record.created_at),
  };
}

function trustAgentOptionFrom(value: unknown): TrustAgentOption {
  const record = asRecord(value);
  const id = stringValue(record.id);
  const username = stringValue(record.username);
  const name = stringValue(record.name);
  const label = username && name
    ? `${username} - ${name} (#${id})`
    : username
      ? `${username} (#${id})`
      : name
        ? `${name} (#${id})`
        : `Agent #${id}`;

  return { id, username, label };
}

function trustSettlementUserFrom(value: unknown): TrustSettlementUser {
  const record = asRecord(value);
  return {
    id: stringValue(record.value ?? record.id ?? record.userId),
    username: stringValue(
      record.username ?? record.display ?? record.label ?? record.name
    ),
  };
}

function requestCompleted(response: { ok: boolean; data: unknown }) {
  const record = asRecord(response.data);
  const status = numberValue(record.status ?? record.status_code);
  return response.ok && record.success !== false && record.status !== false && status !== 0 ? status < 400 : response.ok && record.success !== false;
}

export async function fetchTrustThresholdSettings() {
  const response = await GETREQUEST<any>(
    newApiPath(`/admin/wallet/trust-settings/${encodeURIComponent(clientId())}`)
  );

  if (!response.ok) {
    throw new Error(
      requestError(response, "Unable to load trust threshold settings")
    );
  }

  return responseList(response.data).map(trustThresholdSettingFrom);
}

export async function fetchTrustActivityLogs(page = 1, perPage = 20) {
  const response = await GETREQUEST<any>(
    newApiPath(
      `/admin/wallet/trust-activity-logs/${encodeURIComponent(
        clientId()
      )}?page=${page}&perPage=${perPage}`
    )
  );

  if (!response.ok) {
    throw new Error(
      requestError(response, "Unable to load trust activity logs")
    );
  }

  const meta = responseMeta(response.data, page, perPage);
  return {
    rows: responseList(response.data).map(trustActivityLogFrom),
    ...meta,
  };
}

export async function fetchTrustThresholdAgents() {
  const payload = {
    search: "",
    agent_type: "",
    state_id: "",
  };

  const firstResponse = await POSTREQUEST<any>(
    newApiPath("/admin/retail/agents?page=1&search="),
    payload
  );

  if (!firstResponse.ok) {
    throw new Error(
      requestError(firstResponse, "Unable to load trust threshold agents")
    );
  }

  const meta = responseMeta(firstResponse.data, 1, 20);
  const rows = responseList(firstResponse.data);

  for (let page = 2; page <= meta.lastPage; page += 1) {
    const response = await POSTREQUEST<any>(
      newApiPath(`/admin/retail/agents?page=${page}&search=`),
      payload
    );

    if (!response.ok) {
      throw new Error(
        requestError(response, "Unable to load trust threshold agents")
      );
    }

    rows.push(...responseList(response.data));
  }

  const unique = new Map<string, TrustAgentOption>();
  rows.forEach((row: AnyRecord) => {
    const option = trustAgentOptionFrom(row);
    if (option.id) unique.set(option.id, option);
  });

  return Array.from(unique.values());
}

export async function searchTrustSettlementUsers(query: string) {
  const response = await GETREQUEST<any>(
    newApiPath(
      `/admin/players/get-select-dropdown?username=${encodeURIComponent(
        query
      )}&clientId=${encodeURIComponent(clientId())}`
    )
  );

  if (!response.ok) {
    throw new Error(
      requestError(response, "Unable to search settlement users")
    );
  }

  return responseList(response.data).map(trustSettlementUserFrom);
}

export async function saveTrustThreshold(value: {
  userId: string;
  username: string;
  liabilityThreshold: string | number;
}) {
  const response = await POSTREQUEST<any>(
    newApiPath(
      `/admin/wallet/set-threshold/${encodeURIComponent(clientId())}`
    ),
    {
      userId: Number(value.userId),
      username: value.username,
      liabilityThreshold: Number(value.liabilityThreshold),
    }
  );

  if (!requestCompleted(response)) {
    throw new Error(requestError(response, "Unable to set threshold"));
  }

  return asRecord(response.data);
}

export async function saveTrustManualSettlement(value: {
  userId: string;
  username: string;
  amount: string | number;
}) {
  const response = await POSTREQUEST<any>(
    newApiPath("/admin/wallet/threshold-manual-settlement"),
    {
      amount: Number(value.amount),
      clientId: Number(clientId()),
      userId: Number(value.userId),
      username: value.username,
    }
  );

  if (!requestCompleted(response)) {
    throw new Error(requestError(response, "Unable to settle trust balance"));
  }

  const data = asRecord(asRecord(response.data).data);
  return {
    message: stringValue(
      asRecord(response.data).message,
      "Trust settlement successful."
    ),
    availableBalance: numberValue(data.availableBalance),
    trustBalance: numberValue(data.trustBalance),
    liabilityThreshold: numberValue(data.liabilityThreshold),
    amountUsed: numberValue(data.amountUsed),
    amountOwed: numberValue(data.amountOwed),
  } satisfies TrustSettlementResult;
}
