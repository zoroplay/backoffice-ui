import { providers } from "./data";
import {
  PowerBonusAssignmentForm,
  PowerBonusConfigForm,
  PowerBonusPayoutForm,
  PowerBonusQueryForm,
  SelectOption,
} from "./types";

export const sectionHeaderClassName =
  "flex items-center gap-2 bg-brand-500 p-4 text-white font-semibold rounded-t-2xl";

export const providerOptions: SelectOption[] = providers.map((provider) => ({
  value: provider,
  label: provider,
}));

export const INITIAL_CONFIG_FORM: PowerBonusConfigForm = {
  provider: "",
  targetStake: 0,
  startDate: "",
  endDate: "",
  isActive: true,
};

export const INITIAL_ASSIGN_FORM: PowerBonusAssignmentForm = {
  agentId: "",
  powerBonusId: "",
  provider: "",
};

export const INITIAL_QUERY_FORM: PowerBonusQueryForm = {
  provider: "",
  from: "",
  to: "",
  agentId: "",
};

export const INITIAL_PAYOUT_FORM: PowerBonusPayoutForm = {
  provider: "",
  from: "",
  to: "",
};
