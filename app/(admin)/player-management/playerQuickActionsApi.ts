"use client";

import { GETREQUEST, POSTREQUEST, PUTREQUEST } from "@/utils/base_request";
import {
  asRecord,
  clientId,
  toNumber,
} from "@/app/(admin)/tickets/components/ticketApiHelpers";

export type PlayerQuickActionTarget = {
  id: string;
  username: string;
  verified: boolean;
  statusCode: number;
};

export type PlayerEditForm = {
  country: string;
  state: string;
  language: string;
  currency: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  address: string;
  phoneNumber: string;
  username: string;
  email: string;
};

export type PlayerBonusOption = {
  id: string;
  name: string;
  amount: number;
};

function responseFailed(value: unknown) {
  const body = asRecord(value);
  return body.success === false || body.status === false;
}

function responseMessage(value: unknown, fallback: string) {
  const body = asRecord(value);
  return (
    body.message ||
    body.error ||
    asRecord(body.data).message ||
    asRecord(body.data).error ||
    fallback
  );
}

function requestSucceeded(value: unknown) {
  const body = asRecord(value);
  const status = Number(body.status ?? body.code ?? 0);

  if (body.success === true) return true;
  if (status >= 200 && status < 300) return true;
  return false;
}

export async function submitPlayerFundsTransfer(
  player: PlayerQuickActionTarget,
  action: "deposit" | "withdraw",
  amount: string,
  description: string
) {
  const response = await POSTREQUEST<unknown>("/admin/wallet/funds-transfer", {
    amount,
    description:
      description.trim() || (action === "deposit" ? "Manual deposit" : "Manual withdrawal"),
    action,
    userId: player.id,
    clientId: clientId(),
    username: player.username,
    source: "admin",
    wallet: "main",
    subject: "Wallet Adjustment",
    channel: "admin",
  });

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Transaction failed"));
  }

  return response.data;
}

export async function fetchPlayerBonusOptions() {
  const response = await GETREQUEST<unknown>(
    `/admin/bonus/list?clientId=${encodeURIComponent(clientId())}`
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to fetch bonuses"));
  }

  const body = asRecord(response.data);
  const source = Array.isArray(body.bonus)
    ? body.bonus
    : Array.isArray(asRecord(body.data).bonus)
      ? asRecord(body.data).bonus
      : Array.isArray(body.data)
        ? body.data
        : [];

  return source.map((item: unknown) => {
    const row = asRecord(item);
    return {
      id: String(row.id ?? row.bonusId ?? ""),
      name: String(row.name ?? row.bonusType ?? row.title ?? row.id ?? "Bonus"),
      amount: toNumber(row.bonusAmount ?? row.amount ?? row.bonus_amount),
    } satisfies PlayerBonusOption;
  });
}

export async function awardPlayerBonus(
  player: PlayerQuickActionTarget,
  bonus: PlayerBonusOption
) {
  const response = await POSTREQUEST<unknown>(
    `/admin/bonus/award?client_id=${encodeURIComponent(clientId())}`,
    {
      clientId: clientId(),
      bonusId: bonus.id,
      userId: player.id,
      username: player.username,
      amount: bonus.amount,
      bonusValue: bonus.amount,
      status: 1,
    }
  );

  if (!response.ok || !requestSucceeded(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to grant bonus"));
  }

  return response.data;
}

function normalizeEditForm(data: unknown) {
  const payload = asRecord(data);
  const user = asRecord(payload.user ?? payload);

  return {
    country: String(payload.country ?? user.country ?? ""),
    state: String(payload.state ?? user.state ?? ""),
    language: String(user.language ?? "EN"),
    currency: String(user.currency ?? "NGN"),
    firstName: String(user.firstName ?? ""),
    lastName: String(user.lastName ?? ""),
    dateOfBirth: String(user.dateOfBirth ?? user.date_of_birth ?? ""),
    address: String(user.address ?? ""),
    phoneNumber: String(user.phoneNumber ?? user.phone_number ?? user.phone ?? ""),
    username: String(user.username ?? ""),
    email: String(user.email ?? ""),
  } satisfies PlayerEditForm;
}

export async function fetchPlayerEditForm(playerId: string) {
  const response = await GETREQUEST<unknown>(
    `/admin/players/${encodeURIComponent(playerId)}/details?clientId=${encodeURIComponent(clientId())}`
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to fetch player"));
  }

  const body = asRecord(response.data);
  return normalizeEditForm(body.data ?? body);
}

export async function updatePlayerEditForm(playerId: string, form: PlayerEditForm) {
  const response = await PUTREQUEST<unknown>(
    `/admin/players/${encodeURIComponent(playerId)}/update-details`,
    form
  );

  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to update player"));
  }

  return response.data;
}
