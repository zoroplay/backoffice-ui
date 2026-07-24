"use client";

import {
  DELETEREQUEST,
  GETREQUEST,
  POSTREQUEST,
  PUTREQUEST,
  type ApiResponse,
} from "@/utils/base_request";

type AnyRecord = Record<string, unknown>;

export type SmsGateway = {
  id: string;
  displayName: string;
  gatewayName: string;
  senderId: string;
  apiKey: string;
  username: string;
  password: string;
  status: boolean;
};

export type SmsGatewayPayload = {
  display_name: string;
  gateway_name: string;
  sender_id: string;
  api_key: string;
  username: string;
  password: string;
  status: 0 | 1;
  id?: string;
};

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" ? (value as AnyRecord) : {};
}

function asArray(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toBoolean(value: unknown) {
  return value === true || value === 1 || value === "1";
}

function unwrapBody(response: ApiResponse<unknown>) {
  return asRecord(response.data);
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

function mapGateway(value: unknown): SmsGateway {
  const row = asRecord(value);
  return {
    id: asString(row.id),
    displayName: asString(row.display_name ?? row.displayName),
    gatewayName: asString(row.gateway_name ?? row.gatewayName),
    senderId: asString(row.sender_id ?? row.senderID ?? row.senderId),
    apiKey: asString(row.api_key ?? row.apiKey),
    username: asString(row.username),
    password: asString(row.password),
    status: toBoolean(row.status),
  };
}

export async function fetchSmsGateways() {
  const response = await GETREQUEST<unknown>("/admin/settings/sms-gateways");
  const body = ensureSuccess(response, "Unable to load SMS gateways");
  return asArray(body.data).map(mapGateway);
}

export async function createSmsGateway(payload: SmsGatewayPayload) {
  const response = await POSTREQUEST<unknown>("/admin/settings/sms-gateways", payload);
  return ensureSuccess(response, "Unable to save SMS gateway");
}

export async function updateSmsGateway(id: string, payload: SmsGatewayPayload) {
  const response = await PUTREQUEST<unknown>(
    `/admin/settings/sms-gateway/${encodeURIComponent(id)}`,
    payload
  );
  return ensureSuccess(response, "Unable to update SMS gateway");
}

export async function deleteSmsGateway(id: string) {
  const response = await DELETEREQUEST<unknown>(
    `/api/admin/settings/sms-gateway/${encodeURIComponent(id)}`
  );
  return ensureSuccess(response, "Unable to delete SMS gateway");
}
