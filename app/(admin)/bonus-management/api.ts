import {
  DELETEREQUEST,
  GETREQUEST,
  PATCHREQUEST,
  POSTREQUEST,
  PUTREQUEST,
} from "@/utils/base_request";
import { clientId, toNumber } from "@/app/(admin)/tickets/components/ticketApiHelpers";

type AnyRecord = Record<string, any>;

export type BonusRecord = {
  id: string;
  name: string;
  bonusAmount: number;
  creditType: string;
  product: string;
  bonusType: string;
  minimumEntryAmount: number;
  minimumSelection: number;
  minimumOddsPerEvent: number;
  minimumTotalOdds: number;
  applicableBetType: string;
  maximumWinning: number;
  status: number;
  startDate: string;
  endDate: string;
  rolloverCount: number;
  maxAmount: number;
};

export type BonusFormValue = {
  id?: string;
  clientId: string;
  name: string;
  product: string;
  bonusType: string;
  creditType: string;
  bonusAmount: string;
  maxAmount: string;
  applicableBetType: string;
  minimumOddsPerEvent: string;
  minimumTotalOdds: string;
  maximumWinning: string;
  minimumSelection: string;
  minimumEntryAmount: string;
  rolloverCount: string;
  startDate: string;
  endDate: string;
};

export type CampaignRecord = {
  id: string;
  name: string;
  bonusCode: string;
  bonusId: string;
  bonusName: string;
  startDate: string;
  endDate: string;
  affiliateIds: string;
  trackierCampaignId: string;
};

export type CampaignFormValue = {
  id?: string;
  clientId: string;
  name: string;
  bonusCode: string;
  bonusId: string;
  startDate: string;
  endDate: string;
  affiliateIds: string;
  trackierCampaignId: string;
};

export type PlayerBonusReportFilter = {
  from: string;
  to: string;
  bonusType: string;
  bonusTransactionType?: string;
  referralSource?: string;
  playerAgentType?: string;
};

export type PlayerBonusReportRecord = {
  id: string;
  username: string;
  userId: string;
  bonusType: string;
  amount: number;
  created: string;
  wageringRequirement: number;
  wageringRequirementRemaining: number;
  wageringRequirementAchieved: number;
  bonusTransactionType: string;
  referralSource: string;
  playerAgentType: string;
};

export type PowerBonusConfigValue = {
  provider: string;
  targetStake: number;
  activePeriodStart: string;
  activePeriodEnd: string;
  isActive: boolean;
  tiers: Array<{
    minSelections: number;
    maxSelections: number;
    rateLowMargin: number;
    rateHighMargin: number;
  }>;
};

export type CutXBonusRecord = {
  id: string;
  noLostGames: number;
  minNoEvents: number;
  minTotalOdds: number;
  minStake: number;
  maxPayable: number;
  bonusType: string;
  percentage: number;
};

export type CutXBonusFormValue = {
  id?: string;
  no_lost_games: string;
  min_no_events: string;
  min_total_odds: string;
  min_stake: string;
  max_payable: string;
  bonus_type: string;
  percentage: string;
};

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as AnyRecord)
    : {};
}

function responseFailed(value: unknown) {
  const body = asRecord(value);
  return body.success === false || body.status === false;
}

function responseMessage(value: unknown, fallback: string) {
  const body = asRecord(value);
  return body.description || body.message || body.error || fallback;
}

function normalizeFilterValue(value: string) {
  return value.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function bonusListFrom(value: unknown) {
  const body = asRecord(value);
  if (Array.isArray(body.bonus)) return body.bonus;
  if (Array.isArray(asRecord(body.data).bonus)) return asRecord(body.data).bonus;
  if (Array.isArray(body.data)) return body.data;
  return [];
}

function campaignListFrom(value: unknown) {
  const body = asRecord(value);
  if (Array.isArray(body.bonus)) return body.bonus;
  if (Array.isArray(body.data)) return body.data;
  return [];
}

function cutXListFrom(value: unknown) {
  const body = asRecord(value);
  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(body.results)) return body.results;
  if (Array.isArray(body.bonus)) return body.bonus;
  if (Array.isArray(value)) return value;
  return [];
}

function mapBonus(value: unknown): BonusRecord {
  const row = asRecord(value);
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    bonusAmount: toNumber(row.bonusAmount),
    creditType: String(row.creditType ?? "flat"),
    product: String(row.product ?? ""),
    bonusType: String(row.bonusType ?? ""),
    minimumEntryAmount: toNumber(row.minimumEntryAmount),
    minimumSelection: toNumber(row.minimumSelection),
    minimumOddsPerEvent: toNumber(row.minimumOddsPerEvent),
    minimumTotalOdds: toNumber(row.minimumTotalOdds),
    applicableBetType: String(row.applicableBetType ?? ""),
    maximumWinning: toNumber(row.maximumWinning),
    status: toNumber(row.status),
    startDate: String(row.startDate ?? ""),
    endDate: String(row.endDate ?? ""),
    rolloverCount: toNumber(row.rolloverCount),
    maxAmount: toNumber(row.maxAmount),
  };
}

function mapCampaign(value: unknown): CampaignRecord {
  const row = asRecord(value);
  const bonus = asRecord(row.bonus);
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    bonusCode: String(row.bonusCode ?? ""),
    bonusId: String(row.bonusId ?? bonus.id ?? ""),
    bonusName: String(bonus.name ?? bonus.bonusType ?? ""),
    startDate: String(row.startDate ?? ""),
    endDate: String(row.endDate ?? row.expiryDate ?? ""),
    affiliateIds: String(row.affiliateIds ?? ""),
    trackierCampaignId: String(row.trackierCampaignId ?? ""),
  };
}

function mapPlayerBonusReport(value: unknown, index: number): PlayerBonusReportRecord {
  const row = asRecord(value);
  return {
    id: String(row.id ?? row.userId ?? row.username ?? `player-bonus-${index}`),
    username: String(row.username ?? row.userName ?? "-"),
    userId: String(row.userId ?? row.playerId ?? row.id ?? ""),
    bonusType: String(row.bonusType ?? row.type ?? "-"),
    amount: toNumber(row.amount ?? row.totalWon ?? row.amountAwarded),
    created: String(row.created ?? row.date ?? row.createdAt ?? ""),
    wageringRequirement: toNumber(row.wageringRequirement),
    wageringRequirementRemaining: toNumber(row.wageringRequirementRemaining),
    wageringRequirementAchieved: toNumber(row.wageringRequirementAchieved),
    bonusTransactionType: String(
      row.bonusTransactionType ?? row.transactionType ?? row.bonus_transaction_type ?? ""
    ),
    referralSource: String(row.referralSource ?? row.referral_source ?? ""),
    playerAgentType: String(row.playerAgentType ?? row.player_agent_type ?? ""),
  };
}

function mapCutXBonus(value: unknown): CutXBonusRecord {
  const row = asRecord(value);
  return {
    id: String(row.id ?? ""),
    noLostGames: toNumber(row.no_lost_games),
    minNoEvents: toNumber(row.min_no_events),
    minTotalOdds: toNumber(row.min_total_odds),
    minStake: toNumber(row.min_stake),
    maxPayable: toNumber(row.max_payable),
    bonusType: String(row.bonus_type ?? ""),
    percentage: toNumber(row.percentage),
  };
}

export function defaultBonusForm(): BonusFormValue {
  return {
    clientId: clientId(),
    name: "",
    product: "sport",
    bonusType: "first_deposit",
    creditType: "flat",
    bonusAmount: "",
    maxAmount: "",
    applicableBetType: "single",
    minimumOddsPerEvent: "",
    minimumTotalOdds: "",
    maximumWinning: "",
    minimumSelection: "",
    minimumEntryAmount: "",
    rolloverCount: "1",
    startDate: "",
    endDate: "",
  };
}

export function defaultCampaignForm(): CampaignFormValue {
  return {
    clientId: clientId(),
    name: "",
    bonusCode: "",
    bonusId: "",
    startDate: "",
    endDate: "",
    affiliateIds: "",
    trackierCampaignId: "",
  };
}

export function defaultCutXBonusForm(): CutXBonusFormValue {
  return {
    no_lost_games: "",
    min_no_events: "",
    min_total_odds: "",
    min_stake: "",
    max_payable: "",
    bonus_type: "",
    percentage: "",
  };
}

export function normalizeBonusForm(record?: Partial<BonusRecord> | null): BonusFormValue {
  const base = defaultBonusForm();
  if (!record) return base;

  return {
    id: record.id,
    clientId: clientId(),
    name: record.name ?? "",
    product: record.product ?? base.product,
    bonusType: record.bonusType ?? base.bonusType,
    creditType: record.creditType ?? base.creditType,
    bonusAmount: record.bonusAmount === undefined ? "" : String(record.bonusAmount),
    maxAmount: record.maxAmount === undefined ? "" : String(record.maxAmount),
    applicableBetType: record.applicableBetType ?? base.applicableBetType,
    minimumOddsPerEvent:
      record.minimumOddsPerEvent === undefined ? "" : String(record.minimumOddsPerEvent),
    minimumTotalOdds:
      record.minimumTotalOdds === undefined ? "" : String(record.minimumTotalOdds),
    maximumWinning: record.maximumWinning === undefined ? "" : String(record.maximumWinning),
    minimumSelection: record.minimumSelection === undefined ? "" : String(record.minimumSelection),
    minimumEntryAmount:
      record.minimumEntryAmount === undefined ? "" : String(record.minimumEntryAmount),
    rolloverCount: record.rolloverCount === undefined ? "1" : String(record.rolloverCount),
    startDate: record.startDate ?? "",
    endDate: record.endDate ?? "",
  };
}

export function normalizeCampaignForm(record?: Partial<CampaignRecord> | null): CampaignFormValue {
  const base = defaultCampaignForm();
  if (!record) return base;

  return {
    id: record.id,
    clientId: clientId(),
    name: record.name ?? "",
    bonusCode: record.bonusCode ?? "",
    bonusId: record.bonusId ?? "",
    startDate: record.startDate ?? "",
    endDate: record.endDate ?? "",
    affiliateIds: record.affiliateIds ?? "",
    trackierCampaignId: record.trackierCampaignId ?? "",
  };
}

export function normalizeCutXBonusForm(record?: Partial<CutXBonusRecord> | null): CutXBonusFormValue {
  const base = defaultCutXBonusForm();
  if (!record) return base;

  return {
    id: record.id,
    no_lost_games: record.noLostGames === undefined ? "" : String(record.noLostGames),
    min_no_events: record.minNoEvents === undefined ? "" : String(record.minNoEvents),
    min_total_odds: record.minTotalOdds === undefined ? "" : String(record.minTotalOdds),
    min_stake: record.minStake === undefined ? "" : String(record.minStake),
    max_payable: record.maxPayable === undefined ? "" : String(record.maxPayable),
    bonus_type: record.bonusType ?? base.bonus_type,
    percentage: record.percentage === undefined ? "" : String(record.percentage),
  };
}

export async function fetchBonuses() {
  const response = await GETREQUEST<unknown>(`/admin/bonus/list?clientId=${encodeURIComponent(clientId())}`);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load bonuses"));
  }
  return bonusListFrom(response.data).map(mapBonus);
}

export async function fetchCutXBonuses() {
  const response = await GETREQUEST<unknown>("/api/admin/settings/cut-x-bonuses");
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load Cut X bonuses"));
  }
  return cutXListFrom(response.data).map(mapCutXBonus);
}

export async function saveCutXBonus(value: CutXBonusFormValue) {
  const payload =
    value.bonus_type === "percentage-on-winnings"
      ? value
      : { ...value, percentage: "" };

  const response = await POSTREQUEST<unknown>("/api/admin/settings/save-cut-x-bonus", payload);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to save Cut X bonus"));
  }
  return response.data;
}

export async function deleteCutXBonus(id: string) {
  const response = await DELETEREQUEST<unknown>(
    `/api/admin/settings/delete-cut-x-bonus/${encodeURIComponent(id)}`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to delete Cut X bonus"));
  }
  return response.data;
}

export async function updateBonusStatus(id: string, status: number) {
  const response = await GETREQUEST<unknown>(
    `/admin/bonus/status/update?status=${status}&id=${encodeURIComponent(id)}`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to update bonus status"));
  }
  return response.data;
}

export async function deleteBonus(id: string) {
  const response = await DELETEREQUEST<unknown>(
    `/admin/bonus/delete-bonus/${encodeURIComponent(id)}?client_id=${encodeURIComponent(clientId())}`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to delete bonus"));
  }
  return response.data;
}

export async function createBonus(value: BonusFormValue) {
  const response = await POSTREQUEST<unknown>("/admin/bonus/create", value);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to create bonus"));
  }
  return response.data;
}

export async function updateBonus(value: BonusFormValue) {
  const response = await PUTREQUEST<unknown>("/admin/bonus/update", value);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to update bonus"));
  }
  return response.data;
}

export async function fetchCampaigns() {
  const response = await GETREQUEST<unknown>(
    `/admin/bonus/campaign/${encodeURIComponent(clientId())}/list`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load campaigns"));
  }
  return campaignListFrom(response.data).map(mapCampaign);
}

export async function createCampaign(value: CampaignFormValue) {
  const response = await POSTREQUEST<unknown>("/admin/bonus/create-campaign", value);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to create campaign"));
  }
  return response.data;
}

export async function updateCampaign(value: CampaignFormValue) {
  const response = await PUTREQUEST<unknown>("/admin/bonus/update-campaign", value);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to update campaign"));
  }
  return response.data;
}

export async function deleteCampaign(id: string) {
  const response = await DELETEREQUEST<unknown>(
    `/admin/bonus/delete-campaign/${encodeURIComponent(id)}?client_id=${encodeURIComponent(clientId())}`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to delete campaign"));
  }
  return response.data;
}

export async function fetchPlayerBonusReport(filter: PlayerBonusReportFilter) {
  const query = new URLSearchParams({
    clientId: clientId(),
    from: filter.from,
    to: filter.to,
    bonusType: filter.bonusType,
  });

  const response = await GETREQUEST<unknown>(`/admin/bonus/player-bonus?${query.toString()}`);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to load player bonus report")
    );
  }

  const rows = Array.isArray(response.data) ? response.data : asRecord(response.data).data;
  const mapped = (Array.isArray(rows) ? rows : []).map(mapPlayerBonusReport);

  return mapped.filter((row) => {
    const rowTransactionType = normalizeFilterValue(row.bonusTransactionType);
    const rowReferralSource = normalizeFilterValue(row.referralSource);
    const rowPlayerAgentType = normalizeFilterValue(row.playerAgentType);
    const filterTransactionType = normalizeFilterValue(filter.bonusTransactionType ?? "");
    const filterReferralSource = normalizeFilterValue(filter.referralSource ?? "");
    const filterPlayerAgentType = normalizeFilterValue(filter.playerAgentType ?? "");
    const transactionMatches =
      !filterTransactionType ||
      filterTransactionType === "all" ||
      rowTransactionType === filterTransactionType;
    const referralMatches =
      !filterReferralSource ||
      filterReferralSource === "all" ||
      rowReferralSource === filterReferralSource;
    const agentTypeMatches =
      !filterPlayerAgentType ||
      filterPlayerAgentType === "all" ||
      rowPlayerAgentType === filterPlayerAgentType ||
      (filterPlayerAgentType === "not_under_agent" && rowPlayerAgentType === "not_under");

    return transactionMatches && referralMatches && agentTypeMatches;
  });
}

export async function fetchPowerBonusConfigurations() {
  const response = await GETREQUEST<unknown>(
    `/commission/${encodeURIComponent(clientId())}/power-bonus/configurations`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to load power bonus configurations")
    );
  }
  return response.data;
}

export async function createPowerBonusConfiguration(value: PowerBonusConfigValue) {
  const response = await POSTREQUEST<unknown>(
    `/commission/${encodeURIComponent(clientId())}/power-bonus/create-configuration`,
    value
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to create power bonus configuration")
    );
  }
  return response.data;
}

export async function updatePowerBonusConfiguration(id: number | string, value: PowerBonusConfigValue) {
  const response = await PATCHREQUEST<unknown>(
    `/commission/${encodeURIComponent(clientId())}/power-bonus/update-configuration/${encodeURIComponent(String(id))}`,
    value
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(
      response.error ?? responseMessage(response.data, "Unable to update power bonus configuration")
    );
  }
  return response.data;
}

export async function fetchRetailAgents(page: number, payload: Record<string, unknown>) {
  const response = await POSTREQUEST<unknown>(`/admin/retail/agents?page=${page}&search=`, payload);
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load retail agents"));
  }
  return response.data;
}

export async function assignAgentToPowerBonus(value: {
  agentId: number;
  powerBonusId: number;
  provider: string;
}) {
  const response = await POSTREQUEST<unknown>(
    `/commission/${encodeURIComponent(clientId())}/power-bonus/assign-agent`,
    value
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to assign agent"));
  }
  return response.data;
}

export async function fetchAgentPowerBonusAssignments(agentId: number | string) {
  const response = await GETREQUEST<unknown>(
    `/commission/${encodeURIComponent(clientId())}/power-bonus/agent/${encodeURIComponent(String(agentId))}/assignments`
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load assignments"));
  }
  return response.data;
}

export async function calculatePowerBonusForAgent(value: {
  provider: string;
  from: string;
  to: string;
}) {
  const response = await POSTREQUEST<unknown>(
    `/commission/${encodeURIComponent(clientId())}/power-bonus/calculate-for-agent`,
    value
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to calculate power bonus"));
  }
  return response.data;
}

export async function fetchPowerBonusDashboard(value: {
  provider: string;
  from: string;
  to: string;
}) {
  const response = await POSTREQUEST<unknown>(
    `/commission/${encodeURIComponent(clientId())}/power-bonus/dashboard`,
    value
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to load power bonus dashboard"));
  }
  return response.data;
}

export async function payPowerBonus(value: {
  provider: string;
  from: string;
  to: string;
  agents: unknown[];
}) {
  const response = await POSTREQUEST<unknown>(
    `/commission/${encodeURIComponent(clientId())}/power-bonus/pay`,
    value
  );
  if (!response.ok || responseFailed(response.data)) {
    throw new Error(response.error ?? responseMessage(response.data, "Unable to pay power bonus"));
  }
  return response.data;
}
