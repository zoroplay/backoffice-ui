"use client";

import { GETREQUEST, POSTREQUEST, PUTREQUEST, DELETEREQUEST } from "@/utils/base_request";
import { uploadFileToFirebase } from "@/utils/firebaseUpload";

type AnyRecord = Record<string, unknown>;

export type MessageSegment = {
  id: string;
  name: string;
};

export type CmsMessage = {
  id: string;
  title: string;
  segmentId: string;
  segment: string;
  imageUrl: string;
  content: string;
  clientId: string;
};

export type SmsSetting = {
  id: string;
  displayName: string;
  gatewayName: string;
  senderId: string;
  username: string;
  apiKey: string;
  password: string;
  status: boolean;
};

export type SmsSettingPayload = {
  clientId: number;
  displayName: string;
  gatewayName: string;
  senderID: string;
  username: string;
  apiKey: string;
  password: string;
  enable: boolean;
  settingsID?: string;
};

type SaveMessageInput = {
  id?: string;
  title: string;
  segmentId: string;
  segment: string;
  content: string;
  imageUrl: string;
};

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" ? (value as AnyRecord) : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toBoolean(value: unknown) {
  return value === true || value === 1 || value === "1";
}

function unwrapPayload(value: unknown) {
  const body = asRecord(value);
  return body.data !== undefined ? body.data : value;
}

function ensureSuccess(response: {
  ok: boolean;
  error?: string;
  data: unknown;
}, fallback: string) {
  const body = asRecord(response.data);
  if (!response.ok || body.success === false) {
    throw new Error(
      response.error ||
        asString(body.message || body.error || body.status_description, fallback)
    );
  }

  return body;
}

function clientIdNumber() {
  return Number(process.env.NEXT_PUBLIC_CLIENT_ID ?? process.env.clientId ?? 0) || 4;
}

function clientIdString() {
  return String(process.env.NEXT_PUBLIC_CLIENT_ID ?? process.env.clientId ?? clientIdNumber());
}

function normalizeList(value: unknown) {
  const payload = unwrapPayload(value);
  if (Array.isArray(payload)) return payload;

  const record = asRecord(payload);
  if (Array.isArray(record.data)) return record.data;
  if (record && typeof record === "object") return Object.values(record);

  return [];
}

function mapSegment(value: unknown): MessageSegment {
  const row = asRecord(value);
  return {
    id: asString(row.id ?? row.segmentId ?? row.value),
    name: asString(row.name ?? row.segmentName ?? row.title),
  };
}

function mapMessage(value: unknown): CmsMessage {
  const row = asRecord(value);
  return {
    id: asString(row.id ?? row.messageId),
    title: asString(row.title),
    segmentId: asString(row.segment_id ?? row.segmentId ?? row.segmentID),
    segment: asString(row.segment ?? row.segmentName),
    imageUrl: asString(row.image_url ?? row.imageUrl),
    content: asString(row.content),
    clientId: asString(row.clientId ?? row.clientID),
  };
}

function mapSmsSetting(value: unknown): SmsSetting {
  const row = asRecord(value);
  return {
    id: asString(row.id ?? row.settingsID),
    displayName: asString(row.displayName ?? row.display_name),
    gatewayName: asString(row.gatewayName ?? row.gateway_name),
    senderId: asString(row.senderID ?? row.sender_id),
    username: asString(row.username),
    apiKey: asString(row.apiKey ?? row.api_key),
    password: asString(row.password),
    status: toBoolean(row.status),
  };
}

export async function fetchMessageSegments() {
  const response = await GETREQUEST<unknown>(
    `/admin/player-management/segments?clientId=${clientIdNumber()}`
  );
  ensureSuccess(response, "Unable to load message segments");
  return normalizeList(response.data).map(mapSegment);
}

export async function fetchMessages() {
  const response = await GETREQUEST<unknown>(
    `/admin/messages?clientId=${clientIdString()}`
  );
  ensureSuccess(response, "Unable to load messages");
  return normalizeList(response.data).map(mapMessage);
}

export async function fetchMessage(id: string) {
  const response = await GETREQUEST<unknown>(`/admin/message/${encodeURIComponent(id)}`);
  ensureSuccess(response, "Unable to load message");
  return mapMessage(unwrapPayload(response.data));
}

export async function uploadMessageImage(file: File) {
  return uploadFileToFirebase(file, `Messaging/${clientIdString()}`);
}

export async function saveMessage(input: SaveMessageInput) {
  const payload = {
    title: input.title,
    segmentId: Number(input.segmentId),
    segment_id: Number(input.segmentId),
    segment: input.segment,
    content: input.content,
    imageUrl: input.imageUrl,
    image_url: input.imageUrl,
    clientId: clientIdNumber(),
  };

  const response = input.id
    ? await PUTREQUEST<unknown>("/admin/message", { id: input.id, ...payload })
    : await POSTREQUEST<unknown>("/admin/create-message", payload);

  return ensureSuccess(
    response,
    input.id ? "Unable to update message" : "Unable to create message"
  );
}

export async function deleteMessage(id: string) {
  const response = await DELETEREQUEST<unknown>(
    `/admin/message/${encodeURIComponent(id)}?clientId=${clientIdNumber()}`
  );
  const body = ensureSuccess(response, "Unable to delete message");
  if (
    body.success !== true &&
    body.status !== 200 &&
    body.statusCode !== 200
  ) {
    throw new Error(asString(body.message, "Delete failed"));
  }
  return body;
}

export async function fetchSmsSettings() {
  const response = await GETREQUEST<unknown>(
    `/admin/sms/settings?client_id=${clientIdNumber()}`
  );
  ensureSuccess(response, "Unable to load SMS settings");
  return normalizeList(response.data).map(mapSmsSetting);
}

export async function saveSmsSetting(payload: SmsSettingPayload) {
  const response = await POSTREQUEST<unknown>("/admin/sms/settings", payload);
  return ensureSuccess(response, "Unable to save SMS settings");
}

export async function deleteSmsSetting(id: string) {
  const response = await DELETEREQUEST<unknown>(
    `/admin/sms/settings/${encodeURIComponent(id)}`
  );
  return ensureSuccess(response, "Unable to delete SMS settings");
}
