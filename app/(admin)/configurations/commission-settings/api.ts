import {
  DELETEREQUEST,
  GETREQUEST,
  PATCHREQUEST,
  POSTREQUEST,
} from "@/utils/base_request";

type AnyRecord = Record<string, any>;

export type CommissionProfileSummary = {
  id: string;
  name: string;
  raw: AnyRecord;
};

export type CommissionProfileDetail = {
  id: string;
  name: string;
  description: string;
  providerGroup: string;
  period: string;
  paymentDay: string;
  commissionType: string;
  calculationType: string;
  percentage: string;
  maxAmount: string;
  isDefault: boolean;
  turnovers: AnyRecord[];
  bonus: AnyRecord | null;
  providerFeeCasino: string;
  livebetTypes: string;
  betTypes: AnyRecord[];
  raw: AnyRecord;
};

function clientId() {
  return encodeURIComponent(process.env.NEXT_PUBLIC_CLIENT_ID ?? "");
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

function requestError(response: { ok: boolean; error?: string; data: unknown }, fallback: string) {
  const body = asRecord(response.data);
  return response.error || body.message || fallback;
}

function normalizeRuleRows(value: unknown) {
  return Array.isArray(value) ? value.map((item) => asRecord(item)) : [];
}

function normalizeProfileSummary(value: unknown): CommissionProfileSummary {
  const record = asRecord(value);

  return {
    id: stringValue(record.id),
    name: stringValue(record.name),
    raw: record,
  };
}

function normalizeProfileDetail(value: unknown): CommissionProfileDetail {
  const record = asRecord(value);
  const deposit = asRecord(record.deposit);
  const payout = asRecord(record.payout);

  return {
    id: stringValue(record.id),
    name: stringValue(record.name),
    description: stringValue(record.description),
    providerGroup: stringValue(record.providerGroup ?? record.provider_group),
    period: stringValue(record.period),
    paymentDay: stringValue(record.paymentDay ?? record.payment_day),
    commissionType: stringValue(record.commissionType ?? record.commission_type),
    calculationType: stringValue(record.calculationType ?? record.calculation_type, "flat"),
    percentage: stringValue(record.percentage ?? deposit.percentage ?? payout.percentage),
    maxAmount: stringValue(record.maxAmount ?? deposit.maxAmount ?? payout.maxAmount),
    isDefault: boolValue(record.isDefault ?? record.is_default),
    turnovers: normalizeRuleRows(record.turnovers),
    bonus: record.bonus ? asRecord(record.bonus) : null,
    providerFeeCasino: stringValue(record.provider_fee_casino),
    livebetTypes: stringValue(record.livebetTypes ?? record.livebet_types),
    betTypes: normalizeRuleRows(record.betTypes ?? record.bet_types),
    raw: record,
  };
}

export async function fetchCommissionProfiles() {
  const response = await GETREQUEST<any>(`/commission/${clientId()}/profile`);
  if (!response.ok) {
    throw new Error(requestError(response, "Unable to fetch commission profiles"));
  }

  const body = asRecord(response.data);
  const rows = Array.isArray(body.data) ? body.data : [];
  return rows.map(normalizeProfileSummary);
}

export async function fetchCommissionProfileById(id: string) {
  const response = await GETREQUEST<any>(`/commission/${clientId()}/profile/${encodeURIComponent(id)}`);
  if (!response.ok) {
    throw new Error(requestError(response, "Unable to fetch commission profile"));
  }

  const body = asRecord(response.data);
  const profile = body.data ?? body;
  return normalizeProfileDetail(profile);
}

export async function createCommissionProfile(payload: AnyRecord) {
  const response = await POSTREQUEST<any>(`/commission/${clientId()}/profile`, payload);
  const body = asRecord(response.data);

  if (!response.ok || body.success === false) {
    throw new Error(requestError(response, "Unable to create commission profile"));
  }

  return body;
}

export async function updateCommissionProfile(payload: AnyRecord) {
  const response = await PATCHREQUEST<any>(`/commission/${clientId()}/profile`, payload);
  const body = asRecord(response.data);

  if (!response.ok || body.success === false) {
    throw new Error(requestError(response, "Unable to update commission profile"));
  }

  return body;
}

export async function deleteCommissionProfile(id: string) {
  const response = await DELETEREQUEST<any>(
    `/commission/${clientId()}/profile/${encodeURIComponent(id)}`
  );
  const body = asRecord(response.data);

  if (!response.ok || (body.success === false && body.status !== true)) {
    throw new Error(requestError(response, "Unable to delete commission profile"));
  }

  return body;
}
