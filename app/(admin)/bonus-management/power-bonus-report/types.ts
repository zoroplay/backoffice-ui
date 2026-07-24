import { AgentAssignment, DashboardRow, PowerBonusConfig } from "./data";

export type SelectOption = {
  value: string;
  label: string;
};

export type AgentOption = SelectOption;

export type PowerBonusConfigForm = {
  provider: string;
  targetStake: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

export type BonusTierForm = {
  id: string;
  minSelections: number;
  maxSelections: number;
  rateLowMargin: number;
  rateHighMargin: number;
};

export type PowerBonusAssignmentForm = {
  agentId: string;
  powerBonusId: string;
  provider: string;
};

export type PowerBonusQueryForm = {
  provider: string;
  from: string;
  to: string;
  agentId: string;
};

export type PowerBonusPayoutForm = {
  provider: string;
  from: string;
  to: string;
};

export type PowerBonusActionLoading = {
  isFetchingConfigs: boolean;
  isCreatingConfig: boolean;
  isUpdatingConfig: boolean;
  isDeletingConfig: boolean;
  isAssigningAgent: boolean;
  isLoadingAssignments: boolean;
  isRunningCalculation: boolean;
  isLoadingDashboard: boolean;
  isPayingBonus: boolean;
};

export type PowerBonusState = {
  configs: PowerBonusConfig[];
  assignments: AgentAssignment[];
  dashboardData: DashboardRow[];
  loading: PowerBonusActionLoading;
};

export type PowerBonusQueryPayload = {
  provider: string;
  from: string;
  to: string;
  agentId?: string;
};
