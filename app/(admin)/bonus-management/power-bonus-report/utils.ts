import { CreatePowerBonusConfigurationPayload } from "@/lib/api/modules/bonus.service";
import { PowerBonusConfig } from "./data";
import { AgentOption, BonusTierForm, PowerBonusConfigForm, PowerBonusQueryForm } from "./types";

export const safeNumber = (value: string, fallback: number = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const safeInt = (value: string, fallback: number = 0): number => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const formatDateTime = (value: string): string => {
  const isoDateTimeMatch = value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})/);
  if (isoDateTimeMatch) {
    return `${isoDateTimeMatch[1]} ${isoDateTimeMatch[2]}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

export const toDateInputValue = (value: string): string => {
  if (!value) return "";
  const isoDateMatch = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDateMatch?.[1]) return isoDateMatch[1];

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value.slice(0, 10);
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const hasValues = (values: Array<string | number | null | undefined>): boolean =>
  values.every((value) => String(value ?? "").trim().length > 0);

export const hasProviderAndDateRange = (form: Pick<PowerBonusQueryForm, "provider" | "from" | "to">): boolean =>
  hasValues([form.provider, form.from, form.to]);

export const formatAgentOption = (item: unknown): AgentOption | null => {
  const row = (item ?? {}) as Record<string, unknown>;
  const id = String(row.id ?? row.username ?? "").trim();
  if (!id) return null;

  const username = String(row.username ?? "").trim();
  const fullName = String(row.name ?? `${row.firstName ?? ""} ${row.lastName ?? ""}`.trim()).trim();

  const label = fullName
    ? `${fullName} (${username || id})`
    : username && username !== id
      ? `${username} (${id})`
      : id;

  return { value: id, label };
};

export const toCreateConfigPayload = (
  form: PowerBonusConfigForm,
  tiers: BonusTierForm[]
): CreatePowerBonusConfigurationPayload => ({
  ...form,
  tiers: tiers.map((tier) => ({
    minSelections: tier.minSelections,
    maxSelections: tier.maxSelections,
    rateLowMargin: tier.rateLowMargin,
    rateHighMargin: tier.rateHighMargin,
  })),
});

type ApiPowerBonusTier = {
  id?: string | number;
  minSelections?: number;
  maxSelections?: number;
  rateLowMargin?: number;
  rateHighMargin?: number;
};

type ApiPowerBonusConfig = {
  id?: string | number;
  provider?: string;
  targetStake?: number;
  startDate?: string;
  endDate?: string;
  activePeriodStart?: string;
  activePeriodEnd?: string;
  isActive?: boolean;
  tiers?: ApiPowerBonusTier[];
  createdAt?: string;
};

type ApiArrayEnvelope<T> = {
  data?: T[];
};

export const extractArrayData = <T>(input: unknown): T[] => {
  if (Array.isArray(input)) return input as T[];
  const envelope = input as ApiArrayEnvelope<T> | null | undefined;
  return Array.isArray(envelope?.data) ? envelope.data : [];
};

export const normalizePowerBonusConfigs = (input: unknown): PowerBonusConfig[] =>
  extractArrayData<ApiPowerBonusConfig>(input).map((config) => ({
    id: String(config.id ?? ""),
    provider: String(config.provider ?? ""),
    targetStake: Number(config.targetStake ?? 0),
    startDate: String(config.startDate ?? config.activePeriodStart ?? ""),
    endDate: String(config.endDate ?? config.activePeriodEnd ?? ""),
    isActive: Boolean(config.isActive),
    createdAt: String(config.createdAt ?? ""),
    tiers: Array.isArray(config.tiers)
      ? config.tiers.map((tier) => ({
          id: String(tier.id ?? ""),
          minSelections: Number(tier.minSelections ?? 0),
          maxSelections: Number(tier.maxSelections ?? 0),
          rateLowMargin: Number(tier.rateLowMargin ?? 0),
          rateHighMargin: Number(tier.rateHighMargin ?? 0),
        }))
      : [],
  }));
